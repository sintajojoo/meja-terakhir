// trick-rules.js — pure trick-taking rules, shared by the UI preview, the
// AI and the match state. No DOM, no state: card in, verdict out.
import { RANKS } from './deck.js';

export function rankStrength(card) {
  return RANKS.indexOf(card.rank);
}

// You must follow the led suit when you hold it. Trumping in is only legal
// once you are void in the led suit (or when you lead the trick yourself).
export function legalCards(hand, ledCard) {
  if (!ledCard) return [...hand];
  const followers = hand.filter((c) => c.suit === ledCard.suit);
  return followers.length > 0 ? followers : [...hand];
}

export function isLegalPlay(hand, card, ledCard) {
  return legalCards(hand, ledCard).some((c) => c.id === card.id);
}

// Does `challenger` beat `led` given this round's trump suit?
// Trump beats the led suit; within a suit the higher rank wins; an off-suit
// non-trump card can never take the trick.
export function beatsCard(challenger, led, trumpSuit) {
  if (challenger.suit === led.suit) return rankStrength(challenger) > rankStrength(led);
  return challenger.suit === trumpSuit && led.suit !== trumpSuit;
}

// 'you' | 'opp' for a completed trick. `ledBy` says who played `ledCard`.
export function trickWinner(ledCard, replyCard, trumpSuit, ledBy) {
  const replyWins = beatsCard(replyCard, ledCard, trumpSuit);
  if (ledBy === 'you') return replyWins ? 'opp' : 'you';
  return replyWins ? 'you' : 'opp';
}

// Hover preview: what happens if the player answers `ledCard` with `card`?
export function previewOutcome(card, ledCard, trumpSuit) {
  if (!ledCard) return 'lead';
  return beatsCard(card, ledCard, trumpSuit) ? 'win' : 'lose';
}

// Points the trick winner banks. A BANDAR (King) anywhere in the trick
// doubles the pot — the stall owner's cut works both ways.
export function trickPoints(ledCard, replyCard) {
  const base = ledCard.points + replyCard.points;
  const doubled = ledCard.rank === 'K' || replyCard.rank === 'K';
  return { points: doubled ? base * 2 : base, doubled };
}

// Which face-card powers fire for the trick winner / loser.
export function trickPowers(ledCard, replyCard, trumpSuit, winner, ledBy) {
  const winnerCard = winner === ledBy ? ledCard : replyCard;
  const powers = [];
  if (winnerCard.rank === 'A' && winnerCard.suit === trumpSuit) powers.push('raja-steals-heart');
  if (winnerCard.rank === 'J') powers.push('pencuri-swaps-lowest');
  return powers;
}
