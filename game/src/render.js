// Rendering: builds the table as DOM so cards stay crisp and legible at any
// size — cost gem, name, suit art, keyword ribbon and attack/health orbs on
// every card; hero portraits with life totals and energy gems; the Warden's
// hand as card backs; title, victory and defeat overlays.

import { SUITS, BOONS, cardById } from './cards.js';
import { wardenIntent } from './opponent.js';

const LANE_NAMES = ['West Lane', 'Crown Lane', 'East Lane'];

export function cardHtml(card, opts = {}) {
  const suit = SUITS[card.suit];
  const stats = card.kind === 'creature'
    ? `<div class="stats"><div class="stat atk" title="Attack">${opts.atk ?? card.atk}</div>
         <span class="kw">${card.kw}</span>
         <div class="stat hp${opts.hurt ? ' hurt' : ''}" title="Health">${opts.hp ?? card.hp}</div></div>`
    : `<div class="stats"><span class="kw">SPELL</span><span style="font-size:22px">${suit.glyph}</span></div>`;
  return `<div class="card ${card.suit}${card.kind === 'spell' ? ' spell' : ''}${opts.cls ? ' ' + opts.cls : ''}"
      ${opts.attrs || ''} title="${card.name} — ${card.text}">
    <div class="cost"><span>${card.cost}</span></div>
    <div class="cname">${card.name}</div>
    <div class="art">${card.glyph}</div>
    <div class="suitline">${suit.glyph} ${suit.label}</div>
    <div class="ctext">${card.text}</div>
    ${stats}
    ${opts.keyHint ? `<span class="keyhint">${opts.keyHint}</span>` : ''}
  </div>`;
}

function creatureHtml(creature, side, lane) {
  if (!creature) return `<div class="slot empty" data-lane="${lane}" data-side="${side}">✦</div>`;
  const card = cardById(creature.cardId);
  return `<div class="slot" data-lane="${lane}" data-side="${side}">` +
    cardHtml(card, {
      atk: creature.atk, hp: creature.hp,
      hurt: creature.hp < creature.maxHp,
      attrs: `data-uid="${creature.uid}"`,
    }) + '</div>';
}

function energyGems(p) {
  let gems = '';
  for (let i = 0; i < Math.max(p.maxEnergy, p.energy); i++) {
    gems += `<span class="gem${i < p.energy ? ' on' : ''}"></span>`;
  }
  return `<div class="energy" title="Energy">${gems}<span>${p.energy}/${p.maxEnergy}</span></div>`;
}

function heroBar(state, side) {
  const p = state[side];
  const isFoe = side === 'foe';
  const backs = isFoe
    ? `<div class="deckcount">🂠 × ${p.hand.length} in hand · ${p.deck.length} in deck</div>`
    : `<div class="deckcount">${p.deck.length} cards in deck · Round ${state.round}</div>`;
  const right = isFoe
    ? `<div class="intent">${wardenIntent(state)}</div>`
    : `<div style="margin-left:auto">${energyGems(p)}</div>`;
  return `<div class="herobar${isFoe ? '' : ' bottom'}">
    <div class="portrait ${isFoe ? 'warden' : 'you'}" id="portrait-${side}">${isFoe ? '♜' : '♞'}</div>
    <div>
      <div class="heroname">${isFoe ? 'The Ash Warden' : 'You, the Ember Knight'}</div>
      <div class="herosub">${isFoe ? 'Keeper of the Ashen Crown' : 'Challenger for the crown'} · ${backs}</div>
    </div>
    <div class="life"><span class="heart">♥</span>${p.life}
      <span class="lifebar"><i style="width:${Math.max(0, p.life / p.maxLife * 100)}%"></i></span>
    </div>
    ${right}
  </div>`;
}

export function tableHtml(state, ui) {
  const lanes = [0, 1, 2].map(lane => {
    const targetable = ui.selected !== null && !state.you.board[lane] &&
      cardById(state.you.hand[ui.selected])?.kind === 'creature';
    return `<div class="lane${targetable ? ' targetable' : ''}" data-lane="${lane}">
      <span class="lanename">${LANE_NAMES[lane]}</span>
      ${creatureHtml(state.foe.board[lane], 'foe', lane)}
      ${creatureHtml(state.you.board[lane], 'you', lane)}
    </div>`;
  }).join('');
  const hand = state.you.hand.map((id, i) => {
    const card = cardById(id);
    const cls = [i === ui.selected ? 'selected' : '', card.cost > state.you.energy ? 'unaffordable' : '']
      .filter(Boolean).join(' ');
    return cardHtml(card, { cls, keyHint: String(i + 1), attrs: `data-hand="${i}"` });
  }).join('');
  return `
    ${heroBar(state, 'foe')}
    <div id="lanes">${lanes}</div>
    ${heroBar(state, 'you')}
    <div id="handrow">
      <div id="hand">${hand || '<div class="hint">Your hand is empty — end the turn to draw.</div>'}</div>
      <div class="sidepanel">
        <div id="log">${state.log.join('<br>')}</div>
        <button id="endturn" ${ui.busy || state.winner ? 'disabled' : ''}>⚔ End Turn — Attack!</button>
        <div class="hint">Click a card, then a glowing lane.<br>Keys 1–8 pick · Q/W/E lanes · Space ends turn</div>
      </div>
    </div>`;
}

export function titleHtml() {
  const boons = BOONS.map(b => `
    <div class="boon" data-boon="${b.id}" role="button" tabindex="0">
      <div class="bicon">${b.icon}</div><h3>${b.name}</h3><p>${b.text}</p>
    </div>`).join('');
  return `<div class="overlay" id="title-screen">
    <div class="crown">♛</div>
    <h1 class="title">ASHEN CROWN</h1>
    <p class="subtitle">A card duel for the Ember Court. Field creatures across three lanes,
      read the Ash Warden's intent, and burn its 20 life to ash before it burns yours.</p>
    <div class="rules">
      <div class="rule"><b>◆ PLAY</b>Spend ◆ energy on creatures and spells. Click a card, then a lane. Energy grows every round.</div>
      <div class="rule"><b>⚔ ATTACK</b>End your turn and every creature strikes across its lane — or the enemy hero if the lane is open.</div>
      <div class="rule"><b>♜ OUTREAD</b>Guard, Swift, Drain, Surge and Ward combine; the Warden announces its intent, so counter it.</div>
    </div>
    <div class="picklabel">Choose your boon to begin</div>
    <div class="boons">${boons}</div>
  </div>`;
}

export function verdictHtml(state) {
  const won = state.winner === 'you';
  return `<div class="overlay" id="verdict-screen">
    <div class="crown">${won ? '♛' : '♜'}</div>
    <h1 class="verdict ${won ? 'win' : 'loss'}">${won ? 'VICTORY!' : 'DEFEAT'}</h1>
    <p class="subtitle">${won
      ? 'The Ash Warden crumbles, and the Ashen Crown is yours. The Ember Court bows.'
      : 'Your banner falls to ash. The Warden keeps the crown — this time.'}</p>
    <div class="finalscore">♥ You ${Math.max(0, state.you.life)} &nbsp;·&nbsp; ♥ Warden ${Math.max(0, state.foe.life)}
      &nbsp;·&nbsp; Round ${state.round}</div>
    <button class="bigbtn" id="again">↻ Duel Again</button>
  </div>`;
}
