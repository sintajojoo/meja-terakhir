// match-state.js — one match against one ladder opponent: rounds of 7
// tricks, 5 hearts each, first to empty the rival's hearts or win 3 rounds.
// All transitions are plain functions over a state object the renderer reads.
import { SUITS, shuffledDeck, sortHand, lowestCard } from './deck.js';
import { isLegalPlay, trickWinner, trickPoints, trickPowers } from './trick-rules.js';

export const HAND_SIZE = 7;
export const START_HEARTS = 5;
export const ROUNDS_TO_WIN = 3;

export function createMatch(opponentIndex, seed) {
  return {
    opponentIndex,
    seed,
    phase: 'title', // title | playing | trick-result | round-result | victory | loss
    round: 0,
    trumpSuit: 'gula',
    leader: 'you',
    turn: 'you',
    yourHand: [],
    oppHand: [],
    trick: { you: null, opp: null, ledBy: null },
    roundScore: { you: 0, opp: 0 },
    tricksWon: { you: 0, opp: 0 },
    hearts: { you: START_HEARTS, opp: START_HEARTS },
    roundsWon: { you: 0, opp: 0 },
    shield: { you: false, opp: false }, // PENJAGA played this round
    banner: null, // { text, tone } big centre announcement
    banter: '',
    lastTrick: null,
    log: [],
    stats: { tricks: 0, doubles: 0, heartsStolen: 0, swaps: 0 },
  };
}

export function startRound(state, rng) {
  const deck = shuffledDeck(rng);
  state.yourHand = sortHand(deck.slice(0, HAND_SIZE));
  state.oppHand = sortHand(deck.slice(HAND_SIZE, HAND_SIZE * 2));
  // The next card off the deck names the trump suit, like a cut card.
  state.trumpSuit = deck[HAND_SIZE * 2].suit;
  state.round += 1;
  state.roundScore = { you: 0, opp: 0 };
  state.tricksWon = { you: 0, opp: 0 };
  state.shield = { you: false, opp: false };
  state.trick = { you: null, opp: null, ledBy: null };
  state.leader = state.round % 2 === 1 ? 'you' : 'opp';
  state.turn = state.leader;
  state.phase = 'playing';
  const trump = SUITS.find((s) => s.id === state.trumpSuit);
  state.banner = { text: `ROUND ${state.round} — TRUMP ${trump.symbol} ${trump.name}`, tone: 'info' };
  return state;
}

function removeFromHand(hand, card) {
  const i = hand.findIndex((c) => c.id === card.id);
  if (i >= 0) hand.splice(i, 1);
}

// Play `card` for `who` ('you' | 'opp'). Returns an event describing what
// happened so the controller can animate/sound it; throws on illegal plays.
export function playCard(state, who, card) {
  const hand = who === 'you' ? state.yourHand : state.oppHand;
  const ledCard = state.trick.ledBy ? state.trick[state.trick.ledBy] : null;
  if (state.turn !== who) throw new Error(`not ${who}'s turn`);
  if (!hand.some((c) => c.id === card.id)) throw new Error('card not in hand');
  if (!isLegalPlay(hand, card, ledCard)) throw new Error('must follow suit');

  removeFromHand(hand, card);
  if (!state.trick.ledBy) state.trick.ledBy = who;
  state.trick[who] = card;
  if (card.rank === 'Q') state.shield[who] = true; // PENJAGA stands guard

  if (!state.trick.you || !state.trick.opp) {
    state.turn = who === 'you' ? 'opp' : 'you';
    return { type: 'led', who, card };
  }
  return resolveTrick(state);
}

function resolveTrick(state) {
  const { ledBy } = state.trick;
  const ledCard = state.trick[ledBy];
  const replyCard = state.trick[ledBy === 'you' ? 'opp' : 'you'];
  const winner = trickWinner(ledCard, replyCard, state.trumpSuit, ledBy);
  const { points, doubled } = trickPoints(ledCard, replyCard);
  const powers = trickPowers(ledCard, replyCard, state.trumpSuit, winner, ledBy);
  const loser = winner === 'you' ? 'opp' : 'you';

  state.roundScore[winner] += points;
  state.tricksWon[winner] += 1;
  state.stats.tricks += 1;
  if (doubled) state.stats.doubles += 1;

  const notes = [];
  if (doubled) notes.push('BANDAR DOUBLE!');
  if (powers.includes('raja-steals-heart')) {
    state.hearts[loser] = Math.max(0, state.hearts[loser] - 1);
    state.hearts[winner] = Math.min(START_HEARTS, state.hearts[winner] + 1);
    state.stats.heartsStolen += 1;
    notes.push('RAJA MEJA STEALS A HEART!');
  }
  if (powers.includes('pencuri-swaps-lowest') && state.yourHand.length && state.oppHand.length) {
    const mine = lowestCard(state.yourHand);
    const theirs = lowestCard(state.oppHand);
    removeFromHand(state.yourHand, mine);
    removeFromHand(state.oppHand, theirs);
    state.yourHand = sortHand([...state.yourHand, theirs]);
    state.oppHand = sortHand([...state.oppHand, mine]);
    state.stats.swaps += 1;
    notes.push('PENCURI SWAPS LOWEST CARDS!');
  }

  state.lastTrick = { winner, points, doubled, notes };
  state.banner = {
    text: winner === 'you' ? `TRICK YOURS  +${points}` : `TRICK THEIRS  +${points}`,
    tone: winner === 'you' ? 'good' : 'bad',
    sub: notes.join('  '),
  };
  state.phase = 'trick-result';
  state.leader = winner;
  state.turn = winner;
  return { type: 'trick', winner, points, doubled, notes };
}

// After the trick banner: clear the centre, or close the round / match.
export function advanceAfterTrick(state) {
  state.trick = { you: null, opp: null, ledBy: null };
  state.banner = null;
  if (state.hearts.you <= 0 || state.hearts.opp <= 0) return finishMatch(state);
  if (state.yourHand.length > 0) {
    state.phase = 'playing';
    return { type: 'next-trick' };
  }
  return finishRound(state);
}

function finishRound(state) {
  const { you, opp } = state.roundScore;
  let text;
  if (you === opp) {
    text = `ROUND TIED ${you}–${opp} — NOBODY BLEEDS`;
  } else {
    const winner = you > opp ? 'you' : 'opp';
    const loser = winner === 'you' ? 'opp' : 'you';
    state.roundsWon[winner] += 1;
    if (state.shield[loser]) {
      text = `${winner === 'you' ? 'YOU WIN' : 'THEY WIN'} THE ROUND ${Math.max(you, opp)}–${Math.min(you, opp)} — PENJAGA SHIELDS THE HEART!`;
    } else {
      state.hearts[loser] = Math.max(0, state.hearts[loser] - 1);
      text = `${winner === 'you' ? 'YOU WIN' : 'THEY WIN'} THE ROUND ${Math.max(you, opp)}–${Math.min(you, opp)} — A HEART IS LOST`;
    }
  }
  state.banner = { text, tone: you >= opp ? 'good' : 'bad' };
  if (state.hearts.you <= 0 || state.hearts.opp <= 0
      || state.roundsWon.you >= ROUNDS_TO_WIN || state.roundsWon.opp >= ROUNDS_TO_WIN) {
    return finishMatch(state);
  }
  state.phase = 'round-result';
  return { type: 'round', text };
}

function finishMatch(state) {
  const youWin = state.hearts.opp <= 0 || state.roundsWon.you >= ROUNDS_TO_WIN;
  state.phase = youWin ? 'victory' : 'loss';
  return { type: 'match', winner: youWin ? 'you' : 'opp' };
}
