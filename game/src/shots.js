// shots.js — deterministic screenshot staging (?shot=cover|title|victory|loss).
// Each shot builds a real match state through the same state constructors
// the game uses, then deals specific cards so the frame is stable: the
// cover is the climax decision — BANDAR led in trump, RAJA MEJA in hand.
import { makeCard, sortHand, seededRandom } from './deck.js';
import { createMatch, startRound } from './match-state.js';

function hand(...specs) {
  return sortHand(specs.map(([rank, suit]) => makeCard(suit, rank)));
}

function baseMatch(opponentIndex, seed) {
  const state = createMatch(opponentIndex, seed);
  startRound(state, seededRandom(seed));
  state.banner = null;
  return state;
}

export function buildShot(name, seed) {
  if (name === 'title') {
    const state = baseMatch(2, seed);
    state.phase = 'title';
    return { state, beaten: 2 };
  }
  if (name === 'victory') {
    const state = baseMatch(1, seed);
    Object.assign(state, {
      phase: 'victory', round: 4, trumpSuit: 'gula',
      yourHand: [], oppHand: [],
      roundScore: { you: 71, opp: 44 }, tricksWon: { you: 5, opp: 2 },
      hearts: { you: 3, opp: 0 }, roundsWon: { you: 3, opp: 1 },
      stats: { tricks: 26, doubles: 5, heartsStolen: 2, swaps: 3 },
      banter: '“Recounting… recounting…”',
    });
    return { state, beaten: 2 };
  }
  if (name === 'loss') {
    const state = baseMatch(2, seed);
    Object.assign(state, {
      phase: 'loss', round: 5, trumpSuit: 'kopi',
      yourHand: [], oppHand: [],
      roundScore: { you: 38, opp: 66 }, tricksWon: { you: 2, opp: 5 },
      hearts: { you: 0, opp: 2 }, roundsWon: { you: 1, opp: 3 },
      stats: { tricks: 33, doubles: 6, heartsStolen: 1, swaps: 2 },
      banter: '“The house always collects.”',
    });
    return { state, beaten: 2 };
  }
  // cover: round 3 against PAK BANDAR, trump GULA. He has just led the
  // BANDAR (K of trump — double points); your RAJA MEJA answers it and
  // steals a heart. Both hands face-up, score and hearts on the bars.
  const state = baseMatch(2, seed);
  Object.assign(state, {
    phase: 'playing', round: 3, trumpSuit: 'gula',
    leader: 'opp', turn: 'you',
    yourHand: hand(['7', 'kopi'], ['Q', 'kopi'], ['A', 'gula'], ['8', 'gula'], ['J', 'susu'], ['10', 'jahe']),
    oppHand: hand(['9', 'kopi'], ['K', 'kopi'], ['7', 'susu'], ['10', 'susu'], ['8', 'jahe'], ['Q', 'jahe']),
    trick: { you: null, opp: makeCard('gula', 'K'), ledBy: 'opp' },
    roundScore: { you: 42, opp: 38 }, tricksWon: { you: 2, opp: 2 },
    hearts: { you: 4, opp: 3 }, roundsWon: { you: 1, opp: 1 },
    shield: { you: false, opp: false },
    banner: { text: 'BANDAR LED — DOUBLE!', tone: 'info', top: true },
    banter: '“Double or nothing, friend.”',
    stats: { tricks: 16, doubles: 3, heartsStolen: 1, swaps: 1 },
  });
  return { state, beaten: 2, selectedId: 'A-gula' };
}
