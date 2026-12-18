// Ashen Crown entry point: screen flow (title → boon draft → duel → verdict),
// mouse and keyboard input, turn sequencing with animation events, and the
// deterministic ?shot= staging used to photograph the game's own screens.

import { cardById } from './cards.js';
import { newGame, playCard, endTurn, say } from './engine.js';
import { wardenTakeTurn } from './opponent.js';
import { tableHtml, titleHtml, verdictHtml } from './render.js';
import { startEmbers, floater, burst, sfx } from './effects.js';

const app = document.getElementById('app');
const status = document.getElementById('status');
startEmbers(document.getElementById('embers'));

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || (Date.now() % 100000));
let state = null;
let ui = { selected: null, busy: false };

function render() {
  if (!state) { app.innerHTML = titleHtml(); bindBoons(); return; }
  app.innerHTML = tableHtml(state, ui) + (state.winner ? verdictHtml(state) : '');
  bindTable();
  const again = document.getElementById('again');
  if (again) again.onclick = () => { state = null; ui = { selected: null, busy: false }; render(); };
  status.textContent = `Round ${state.round}. You ${state.you.life} life, Warden ${state.foe.life} life.`;
}

function bindBoons() {
  app.querySelectorAll('.boon').forEach(el => {
    el.onclick = () => startDuel(el.dataset.boon);
  });
}

function startDuel(boonId) {
  state = newGame(seed + Math.floor(Math.random() * 997), boonId);
  ui = { selected: null, busy: false };
  sfx.spell();
  render();
}

function bindTable() {
  app.querySelectorAll('[data-hand]').forEach(el => {
    el.onclick = () => pickCard(Number(el.dataset.hand));
  });
  app.querySelectorAll('.lane').forEach(el => {
    el.onclick = () => playIntoLane(Number(el.dataset.lane));
  });
  const end = document.getElementById('endturn');
  if (end) end.onclick = () => finishTurn();
}

function pickCard(index) {
  if (ui.busy || !state || state.winner) return;
  const card = cardById(state.you.hand[index]);
  if (!card || card.cost > state.you.energy) { sfx.hit(); return; }
  if (card.kind === 'spell') {
    ui.selected = null;
    playCard(state, 'you', index, 0);
    sfx.spell();
    drainEvents();
    render();
    return;
  }
  ui.selected = ui.selected === index ? null : index;
  render();
}

function playIntoLane(lane) {
  if (ui.busy || ui.selected === null || !state || state.winner) return;
  const err = playCard(state, 'you', ui.selected, lane);
  if (err) { say(state, err); render(); return; }
  ui.selected = null;
  sfx.play();
  drainEvents();
  render();
}

const wait = (ms) => new Promise(r => setTimeout(r, ms));

// Turn the engine's queued events into lunges, shakes, floaters and sounds.
function drainEvents() {
  const events = state.events.splice(0);
  for (const ev of events) {
    const cardEl = ev.uid ? app.querySelector(`[data-uid="${ev.uid}"]`) : null;
    if (ev.type === 'attack' && cardEl) {
      cardEl.classList.add(ev.side === 'you' ? 'lunge-up' : 'lunge-down');
      sfx.hit();
    } else if (ev.type === 'hurt' && cardEl) {
      cardEl.classList.add('shake');
      floater(cardEl, '-' + ev.amount);
      burst(cardEl);
    } else if (ev.type === 'die' && cardEl) {
      cardEl.classList.add('dying');
    } else if (ev.type === 'face') {
      floater(document.getElementById('portrait-' + ev.side), '-' + ev.amount + ' ♥', '#ff6b7a');
      sfx.face();
    } else if (ev.type === 'heal') {
      floater(document.getElementById('portrait-' + ev.side), '+' + ev.amount + ' ♥', '#8dff9a');
      sfx.heal();
    } else if (ev.type === 'spell') {
      sfx.spell();
    }
  }
}

async function finishTurn() {
  if (ui.busy || !state || state.winner) return;
  ui.busy = true; ui.selected = null;
  render();
  endTurn(state, 'you');           // your creatures attack
  drainEvents(); render();
  await wait(850);
  if (!state.winner) {
    const played = wardenTakeTurn(state);
    if (played.length) say(state, `The Warden plays <b>${played.join(', ')}</b>.`);
    drainEvents(); render();
    await wait(850);
    endTurn(state, 'foe');         // the Warden's creatures attack, dawn breaks
    drainEvents(); render();
    await wait(650);
  }
  ui.busy = false;
  if (state.winner) (state.winner === 'you' ? sfx.win : sfx.loss)();
  render();
}

document.addEventListener('keydown', (e) => {
  if (!state) {
    const boons = ['heart', 'spark', 'banner'];
    if (['1', '2', '3'].includes(e.key)) startDuel(boons[Number(e.key) - 1]);
    return;
  }
  if (e.key >= '1' && e.key <= '8') pickCard(Number(e.key) - 1);
  else if (e.key === 'q') playIntoLane(0);
  else if (e.key === 'w') playIntoLane(1);
  else if (e.key === 'e') playIntoLane(2);
  else if (e.key === ' ') { e.preventDefault(); finishTurn(); }
  else if (e.key === 'Escape') { ui.selected = null; render(); }
});

// ---- deterministic staging for screenshots (?shot=title|battle|victory|defeat)
// Real renders of the game's own code in a crafted mid-duel position.
function stageShot(kind) {
  if (kind === 'title') { state = null; render(); return; }
  state = newGame(20261218, 'banner');
  const put = (side, id, lane, atk, hp) => {
    const card = cardById(id);
    state[side].board[lane] = {
      uid: 9000 + lane * 10 + (side === 'foe' ? 5 : 0), cardId: id, name: card.name,
      suit: card.suit, atk: atk ?? card.atk, hp: hp ?? card.hp,
      maxHp: card.hp, kw: card.kw, glyph: card.glyph, warded: card.kw === 'Ward',
    };
  };
  put('foe', 'glacier-bear', 0); put('foe', 'rime-oracle', 1, 2, 2); put('foe', 'ash-hound', 2);
  put('you', 'ember-knight', 0, 3, 3); put('you', 'briar-stag', 1, 5, 3); put('you', 'dawn-acolyte', 2);
  state.you.hand = ['sun-lancer', 'spark-lash', 'frost-fox', 'second-dawn', 'pyre-giant'];
  state.foe.hand = ['cinder-imp', 'deep-freeze', 'root-warden', 'ember-surge'];
  state.you.life = 16; state.foe.life = 13;
  state.you.energy = 5; state.you.maxEnergy = 6;
  state.foe.energy = 6; state.foe.maxEnergy = 6;
  state.round = 6;
  state.log = [
    '<b>Briar Stag</b> surges to 5 attack.',
    'The Warden plays <b>Ash Hound</b>.',
    '<b>Ember Knight</b> guards the hero.',
    'You cast <b>Wild Growth</b>.',
  ];
  if (kind === 'victory') { state.winner = 'you'; state.phase = 'over'; state.foe.life = 0; state.you.life = 9; }
  if (kind === 'defeat') { state.winner = 'foe'; state.phase = 'over'; state.you.life = 0; state.foe.life = 7; }
  render();
}

const shot = params.get('shot');
if (shot) stageShot(shot); else render();
