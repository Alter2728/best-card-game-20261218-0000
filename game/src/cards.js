// The Ashen Crown card pool: four suits told apart by colour AND shape,
// creatures with cost / attack / health and one keyword each, plus spells.
// Every name, glyph and line of flavour is original to this game.

export const SUITS = {
  ember: { glyph: '◆', label: 'Ember',  colour: '#ff6a3d' },
  frost: { glyph: '❄', label: 'Frost',  colour: '#4fd8ff' },
  thorn: { glyph: '✿', label: 'Thorn',  colour: '#7ee081' },
  dawn:  { glyph: '☀', label: 'Dawn',   colour: '#ffd34d' },
};

export const KEYWORDS = {
  Guard: 'Face damage is redirected to this creature.',
  Swift: 'Strikes the moment it is played.',
  Drain: 'Damage it deals heals your hero.',
  Surge: 'Gains +1 attack at each dawn.',
  Ward:  'The first spell that targets it fizzles.',
};

// kind: 'creature' (atk/hp, keyword) or 'spell' (effect id read by engine.js)
export const CARD_POOL = [
  { id:'cinder-imp',    name:'Cinder Imp',      suit:'ember', kind:'creature', cost:1, atk:2, hp:1, kw:'Swift', glyph:'♞', text:'It arrives already mid-swing.' },
  { id:'ash-hound',     name:'Ash Hound',       suit:'ember', kind:'creature', cost:2, atk:3, hp:2, kw:'Swift', glyph:'♜', text:'Tracks you by the smell of fear.' },
  { id:'ember-knight',  name:'Ember Knight',    suit:'ember', kind:'creature', cost:3, atk:3, hp:4, kw:'Guard', glyph:'♞', text:'Her shield is a door that only opens inward.' },
  { id:'pyre-giant',    name:'Pyre Giant',      suit:'ember', kind:'creature', cost:6, atk:7, hp:7, kw:'Surge', glyph:'♜', text:'Every dawn it remembers being taller.' },
  { id:'frost-fox',     name:'Frost Fox',       suit:'frost', kind:'creature', cost:1, atk:1, hp:2, kw:'Ward',  glyph:'♟', text:'Spells slide off its winter coat.' },
  { id:'glacier-bear',  name:'Glacier Bear',    suit:'frost', kind:'creature', cost:4, atk:4, hp:6, kw:'Guard', glyph:'♜', text:'A slow wall with opinions.' },
  { id:'rime-oracle',   name:'Rime Oracle',     suit:'frost', kind:'creature', cost:3, atk:2, hp:3, kw:'Drain', glyph:'♝', text:'She trades your warmth for answers.' },
  { id:'winter-queen',  name:'The Winter Queen',suit:'frost', kind:'creature', cost:7, atk:6, hp:8, kw:'Ward',  glyph:'♛', text:'The court kneels or freezes.' },
  { id:'thorn-sprite',  name:'Thorn Sprite',    suit:'thorn', kind:'creature', cost:1, atk:1, hp:1, kw:'Drain', glyph:'♟', text:'Sweet voice, barbed handshake.' },
  { id:'briar-stag',    name:'Briar Stag',      suit:'thorn', kind:'creature', cost:3, atk:4, hp:3, kw:'Surge', glyph:'♞', text:'Its antlers grow toward the fight.' },
  { id:'root-warden',   name:'Root Warden',     suit:'thorn', kind:'creature', cost:5, atk:3, hp:8, kw:'Guard', glyph:'♜', text:'Older than the crown, and unimpressed.' },
  { id:'dawn-acolyte',  name:'Dawn Acolyte',    suit:'dawn',  kind:'creature', cost:2, atk:2, hp:3, kw:'Drain', glyph:'♝', text:'First light, first aid.' },
  { id:'sun-lancer',    name:'Sun Lancer',      suit:'dawn',  kind:'creature', cost:4, atk:5, hp:4, kw:'Swift', glyph:'♞', text:'Charges at the speed of sunrise.' },
  { id:'crown-herald',  name:'Crown Herald',    suit:'dawn',  kind:'creature', cost:5, atk:5, hp:6, kw:'Surge', glyph:'♛', text:'Announces itself, then arrives.' },
  { id:'spark-lash',    name:'Spark Lash',      suit:'ember', kind:'spell', cost:2, effect:'damage3', glyph:'⚡', text:'Deal 3 damage to the strongest enemy creature.' },
  { id:'deep-freeze',   name:'Deep Freeze',     suit:'frost', kind:'spell', cost:2, effect:'freeze',  glyph:'❄', text:'Enemy creatures do not attack next turn.' },
  { id:'wild-growth',   name:'Wild Growth',     suit:'thorn', kind:'spell', cost:2, effect:'buffAll', glyph:'✿', text:'Your creatures gain +1/+1.' },
  { id:'second-dawn',   name:'Second Dawn',     suit:'dawn',  kind:'spell', cost:3, effect:'healDraw',glyph:'☀', text:'Heal 4 and draw 2 cards.' },
  { id:'ember-surge',   name:'Ember Surge',     suit:'ember', kind:'spell', cost:1, effect:'energy',  glyph:'◆', text:'Gain 2 energy this turn and draw a card.' },
];

export const BOONS = [
  { id:'heart',  icon:'♥', name:'Heart of Cinders', text:'Begin with 24 life instead of 20. Outlast the Warden.' },
  { id:'spark',  icon:'◆', name:'First Spark',       text:'Begin with 2 energy and an extra card. Strike first, strike hard.' },
  { id:'banner', icon:'⚑', name:'Banner of Thorns',  text:'Your creatures enter with +0/+1. A sturdier court.' },
];

// Two copies of the pool, shuffled with the caller's seeded rng.
export function buildDeck(rng) {
  const deck = [];
  for (const card of CARD_POOL) { deck.push(card.id); deck.push(card.id); }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function cardById(id) { return CARD_POOL.find(c => c.id === id); }
