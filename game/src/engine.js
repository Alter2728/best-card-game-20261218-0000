// Ashen Crown rules engine: pure state transitions, no DOM.
// Three lanes; each side fields at most one creature per lane. At the end of
// a side's turn its creatures attack across their lane (or the enemy hero),
// Guard creatures redirect face damage, and keywords resolve as printed.

import { buildDeck, cardById } from './cards.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

let uid = 1;
export function newGame(seed, boonId) {
  const rng = makeRng(seed);
  const mk = (name) => ({
    name, life: 20, maxLife: 20, energy: 1, maxEnergy: 1,
    deck: buildDeck(rng), hand: [], board: [null, null, null],
    frozen: false, fatigue: 0,
  });
  const state = {
    rng, round: 1, phase: 'play', winner: null, boon: boonId,
    you: mk('You'), foe: mk('The Ash Warden'),
    log: [], events: [],
  };
  if (boonId === 'heart') { state.you.life = 24; state.you.maxLife = 24; }
  if (boonId === 'spark') { state.you.energy = 2; state.you.maxEnergy = 2; }
  draw(state, 'you', boonId === 'spark' ? 5 : 4);
  draw(state, 'foe', 4);
  say(state, 'The duel for the <b>Ashen Crown</b> begins.');
  return state;
}

export function say(state, html) {
  state.log.unshift(html);
  state.log = state.log.slice(0, 5);
}

export function draw(state, side, n) {
  const p = state[side];
  for (let i = 0; i < n; i++) {
    if (p.deck.length === 0) {
      p.fatigue += 1;
      p.life -= p.fatigue;
      say(state, `${p.name} draws ash and takes <b>${p.fatigue}</b> fatigue.`);
      checkWinner(state);
    } else if (p.hand.length < 8) {
      p.hand.push(p.deck.pop());
    }
  }
}

function spawn(state, side, card, lane) {
  const bonusHp = side === 'you' && state.boon === 'banner' ? 1 : 0;
  const creature = {
    uid: uid++, cardId: card.id, name: card.name, suit: card.suit,
    atk: card.atk, hp: card.hp + bonusHp, maxHp: card.hp + bonusHp,
    kw: card.kw, glyph: card.glyph, warded: card.kw === 'Ward',
  };
  state[side].board[lane] = creature;
  return creature;
}

// Play hand[index] for `side`; creatures need a free `lane`, spells ignore it.
// Returns an error string, or null on success. Animation events are queued.
export function playCard(state, side, index, lane) {
  const p = state[side], foe = state[side === 'you' ? 'foe' : 'you'];
  const card = cardById(p.hand[index]);
  if (!card) return 'No such card.';
  if (card.cost > p.energy) return 'Not enough energy.';
  if (card.kind === 'creature' && p.board[lane]) return 'That lane is held.';
  p.energy -= card.cost;
  p.hand.splice(index, 1);
  if (card.kind === 'creature') {
    const c = spawn(state, side, card, lane);
    state.events.push({ type: 'play', side, lane, uid: c.uid });
    say(state, `${p.name} plays <b>${card.name}</b> (${card.atk}/${c.hp}).`);
    if (card.kw === 'Swift') strike(state, side, lane);
  } else {
    castSpell(state, side, card);
  }
  checkWinner(state);
  return null;
}

function castSpell(state, side, card) {
  const p = state[side], foeSide = side === 'you' ? 'foe' : 'you', foe = state[foeSide];
  state.events.push({ type: 'spell', side, name: card.name });
  say(state, `${p.name} casts <b>${card.name}</b>.`);
  if (card.effect === 'damage3') {
    const targets = foe.board.map((c, lane) => ({ c, lane })).filter(t => t.c);
    if (targets.length) {
      targets.sort((a, b) => (b.c.atk + b.c.hp) - (a.c.atk + a.c.hp));
      hurtCreature(state, foeSide, targets[0].lane, 3);
    } else { foe.life -= 3; state.events.push({ type: 'face', side: foeSide, amount: 3 }); }
  } else if (card.effect === 'freeze') {
    foe.frozen = true;
    say(state, `${foe.name}'s creatures are frozen solid.`);
  } else if (card.effect === 'buffAll') {
    for (const c of p.board) if (c) { c.atk += 1; c.hp += 1; c.maxHp += 1; }
  } else if (card.effect === 'healDraw') {
    p.life = Math.min(p.maxLife, p.life + 4);
    draw(state, side, 2);
  } else if (card.effect === 'energy') {
    p.energy += 2;
    draw(state, side, 1);
  }
}

export function hurtCreature(state, side, lane, amount) {
  const c = state[side].board[lane];
  if (!c) return;
  if (c.warded) {
    c.warded = false;
    say(state, `<b>${c.name}</b>'s Ward fizzles the blow.`);
    state.events.push({ type: 'ward', side, lane, uid: c.uid });
    return;
  }
  c.hp -= amount;
  state.events.push({ type: 'hurt', side, lane, uid: c.uid, amount });
  if (c.hp <= 0) {
    state[side].board[lane] = null;
    state.events.push({ type: 'die', side, lane, uid: c.uid, name: c.name });
    say(state, `<b>${c.name}</b> crumbles to ash.`);
  }
}

// One creature attacks across its lane; Guard redirects face damage.
export function strike(state, side, lane) {
  const foeSide = side === 'you' ? 'foe' : 'you';
  const attacker = state[side].board[lane];
  if (!attacker || state.winner) return;
  state.events.push({ type: 'attack', side, lane, uid: attacker.uid });
  const defender = state[foeSide].board[lane];
  let dealt = 0;
  if (defender) {
    dealt = attacker.atk;
    hurtCreature(state, foeSide, lane, attacker.atk);
    // The defender strikes back if it survived.
    if (state[foeSide].board[lane]) hurtCreature(state, side, lane, defender.atk);
  } else {
    const guardLane = state[foeSide].board.findIndex(c => c && c.kw === 'Guard');
    if (guardLane >= 0) {
      dealt = attacker.atk;
      say(state, `<b>${state[foeSide].board[guardLane].name}</b> guards the hero.`);
      hurtCreature(state, foeSide, guardLane, attacker.atk);
    } else {
      dealt = attacker.atk;
      state[foeSide].life -= attacker.atk;
      state.events.push({ type: 'face', side: foeSide, amount: attacker.atk });
      say(state, `<b>${attacker.name}</b> hits ${state[foeSide].name} for <b>${attacker.atk}</b>.`);
    }
  }
  if (attacker.kw === 'Drain' && dealt > 0) {
    const p = state[side];
    p.life = Math.min(p.maxLife, p.life + dealt);
    state.events.push({ type: 'heal', side, amount: dealt });
  }
  checkWinner(state);
}

// End `side`'s turn: its creatures attack (unless frozen), then dawn breaks
// for the other side — energy grows, Surge creatures swell, a card is drawn.
export function endTurn(state, side) {
  const p = state[side];
  if (p.frozen) {
    say(state, `${p.name}'s creatures thaw, too late to strike.`);
    p.frozen = false;
  } else {
    for (let lane = 0; lane < 3; lane++) {
      if (state.winner) break;
      if (p.board[lane]) strike(state, side, lane);
    }
  }
  if (state.winner) return;
  const nextSide = side === 'you' ? 'foe' : 'you';
  const next = state[nextSide];
  if (nextSide === 'you') state.round += 1;
  next.maxEnergy = Math.min(8, next.maxEnergy + 1);
  next.energy = next.maxEnergy;
  for (const c of next.board) if (c && c.kw === 'Surge') { c.atk += 1; say(state, `<b>${c.name}</b> surges to ${c.atk} attack.`); }
  draw(state, nextSide, 1);
}

export function checkWinner(state) {
  if (state.winner) return;
  if (state.foe.life <= 0) { state.winner = 'you'; state.phase = 'over'; }
  else if (state.you.life <= 0) { state.winner = 'foe'; state.phase = 'over'; }
}

export function boardPower(p) {
  return p.board.reduce((sum, c) => sum + (c ? c.atk + c.hp : 0), 0);
}
