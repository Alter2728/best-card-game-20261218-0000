// The Ash Warden: a readable, counterable opponent. Its intent is announced
// before it acts, and it follows plain habits a player can plan around —
// remove your biggest threat, hold the lane you threaten, then press the
// emptiest lane. No hidden information beyond its hand of card backs.

import { cardById } from './cards.js';
import { playCard, boardPower } from './engine.js';

export function wardenIntent(state) {
  const you = state.you, foe = state.foe;
  if (state.winner) return 'The court holds its breath.';
  const threat = Math.max(0, ...you.board.map(c => (c ? c.atk : 0)));
  const openLanes = foe.board.filter(c => !c).length;
  if (you.life <= 6) return '<b>Intent:</b> the Warden smells the kill and will press every lane.';
  if (threat >= 5) return '<b>Intent:</b> the Warden will spend its turn answering your strongest creature.';
  if (openLanes === 3) return '<b>Intent:</b> the Warden will claim lanes before striking.';
  if (boardPower(foe) > boardPower(you) + 4) return '<b>Intent:</b> ahead on the board, the Warden plays for the hero.';
  return '<b>Intent:</b> the Warden trades creatures and guards its life total.';
}

// Score a candidate play from the Warden's seat; higher is better for it.
function scorePlay(state, card, lane) {
  const you = state.you;
  if (card.kind === 'spell') {
    if (card.effect === 'damage3') return you.board.some(c => c && c.hp <= 3 && c.atk >= 3) ? 9 : 2;
    if (card.effect === 'freeze') return boardPower(you) >= 8 ? 8 : 1;
    if (card.effect === 'healDraw') return state.foe.life <= 10 ? 7 : 3;
    if (card.effect === 'buffAll') return state.foe.board.filter(Boolean).length * 3;
    return 4; // energy: always fine
  }
  let score = card.atk * 1.6 + card.hp + card.cost;
  const across = you.board[lane];
  if (across) {
    // Favour trades it wins, avoid feeding a bigger creature.
    if (card.atk >= across.hp && card.hp > across.atk) score += 6;
    else if (card.hp <= across.atk && card.atk < across.hp) score -= 5;
    if (card.kw === 'Guard') score += 2;
  } else {
    score += 3; // an open lane is face damage next turn
    if (card.kw === 'Swift') score += card.atk;
  }
  if (state.you.life <= 8 && card.kw === 'Swift') score += 5;
  return score;
}

// Play the Warden's whole hand greedily by score until nothing is affordable
// or worth playing. Returns the names played, for the log and animations.
export function wardenTakeTurn(state) {
  const played = [];
  for (let guard = 0; guard < 8 && !state.winner; guard++) {
    const foe = state.foe;
    let best = null;
    foe.hand.forEach((id, index) => {
      const card = cardById(id);
      if (card.cost > foe.energy) return;
      if (card.kind === 'creature') {
        for (let lane = 0; lane < 3; lane++) {
          if (foe.board[lane]) continue;
          const s = scorePlay(state, card, lane);
          if (!best || s > best.s) best = { s, index, lane, card };
        }
      } else {
        const s = scorePlay(state, card, 0);
        if (!best || s > best.s) best = { s, index, lane: 0, card };
      }
    });
    if (!best || best.s < 2) break;
    const err = playCard(state, 'foe', best.index, best.lane);
    if (err) break;
    played.push(best.card.name);
  }
  return played;
}
