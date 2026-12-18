// ai-opponents.js — the five warung regulars on the ladder, and how each of
// them picks a card. Hands are face-up, so the AI plays the same open
// information game as the player; personalities differ in appetite:
// hoarding trump, chasing BANDAR doubles, guarding hearts with Queens.
import { lowestCard, highestCard } from './deck.js';
import { legalCards, beatsCard, trickPoints } from './trick-rules.js';

export const OPPONENTS = [
  {
    name: 'BANG UDIN', role: 'the sleepy driver', skill: 0.35, aggression: 0.3,
    trumpHoard: 0.2, color: '#7a5c2e', face: '◉‿◉',
    banter: { lead: '“One more coffee, then I win.”', win: '“Heh. The road teaches patience.”', lose: '“Eh? I was half asleep.”' },
  },
  {
    name: 'MBAK RARA', role: 'the card-counter', skill: 0.55, aggression: 0.5,
    trumpHoard: 0.6, color: '#8e2a5c', face: '◉.◉',
    banter: { lead: '“I counted your suits already.”', win: '“Arithmetic, darling.”', lose: '“Recounting… recounting…”' },
  },
  {
    name: 'PAK BANDAR', role: 'the banker himself', skill: 0.7, aggression: 0.85,
    trumpHoard: 0.4, color: '#14532d', face: '◉_◉',
    banter: { lead: '“Double or nothing, friend.”', win: '“The house always collects.”', lose: '“A loan, then. Interest applies.”' },
  },
  {
    name: 'NENEK SARI', role: 'sixty years at this table', skill: 0.85, aggression: 0.45,
    trumpHoard: 0.9, color: '#5b3a8e', face: '◡‿◡',
    banter: { lead: '“Sit, child. Watch and learn.”', win: '“Your grandfather lost the same way.”', lose: '“Ah. The young learn fast now.”' },
  },
  {
    name: 'RAJA MEJA', role: 'champion of the last table', skill: 1.0, aggression: 0.75,
    trumpHoard: 0.75, color: '#8a1c1c', face: '◉▽◉',
    banter: { lead: '“This table has one king.”', win: '“Kneel to the trump suit.”', lose: '“Impossible. Deal again!”' },
  },
];

function cheapestWinningCard(hand, ledCard, trumpSuit) {
  const winners = legalCards(hand, ledCard)
    .filter((c) => beatsCard(c, ledCard, trumpSuit))
    .sort((a, b) => a.points - b.points);
  return winners[0] ?? null;
}

function dumpCard(hand, ledCard, trumpSuit, opp) {
  // Throw the least useful legal card: lowest non-trump first, keep face
  // powers (Q shields, J steals, A threatens) unless nothing else is legal.
  const legal = legalCards(hand, ledCard);
  const ranked = [...legal].sort((a, b) => {
    const cost = (c) => c.points
      + (c.suit === trumpSuit ? 30 * opp.trumpHoard + 6 : 0)
      + (['Q', 'J', 'A'].includes(c.rank) ? 8 : 0);
    return cost(a) - cost(b);
  });
  return ranked[0];
}

function chooseLead(state, opp, rng) {
  const hand = state.oppHand;
  const trump = state.trumpSuit;
  // Cash a trump Ace early only when aggressive; otherwise probe with a
  // mid card from the longest non-trump suit to draw out answers.
  const trumpAce = hand.find((c) => c.rank === 'A' && c.suit === trump);
  if (trumpAce && rng() < opp.aggression * 0.7) return trumpAce;
  const bySuit = {};
  for (const c of hand) (bySuit[c.suit] ??= []).push(c);
  const suits = Object.entries(bySuit)
    .filter(([suit]) => suit !== trump)
    .sort((a, b) => b[1].length - a[1].length);
  if (suits.length && rng() < opp.skill + 0.25) {
    const pool = suits[0][1].sort((a, b) => a.points - b.points);
    // Aggressive regulars lead their King to force a double-points fight.
    const king = pool.find((c) => c.rank === 'K');
    if (king && rng() < opp.aggression) return king;
    return pool[Math.min(pool.length - 1, Math.floor(pool.length / 2))];
  }
  return rng() < 0.5 ? lowestCard(hand) : highestCard(hand);
}

function chooseReply(state, opp, rng) {
  const hand = state.oppHand;
  const led = state.trick.you;
  const trump = state.trumpSuit;
  const cheapest = cheapestWinningCard(hand, led, trump);
  const potIfWin = cheapest ? trickPoints(led, cheapest).points : 0;
  // Fight for rich tricks (BANDAR doubles, Aces), concede cheap ones to
  // keep trump and face powers for the tricks that decide the round.
  const appetite = 9 + opp.aggression * 14;
  const mustFight = state.oppHand.length <= 2;
  if (cheapest && (potIfWin >= appetite || mustFight || rng() > opp.skill)) {
    // A skilled regular never wastes the trump Ace on a small pot.
    if (cheapest.rank === 'A' && cheapest.suit === trump && potIfWin < 34 && !mustFight) {
      return dumpCard(hand, led, trump, opp);
    }
    return cheapest;
  }
  return dumpCard(hand, led, trump, opp);
}

// Returns the card the opponent plays. Low-skill regulars occasionally
// blunder (random legal card); the champion never does.
export function chooseAiCard(state, opp, rng) {
  const legal = legalCards(state.oppHand, state.trick.you ?? null);
  if (legal.length === 1) return legal[0];
  if (rng() > opp.skill + 0.18) return legal[Math.floor(rng() * legal.length)];
  return state.trick.you ? chooseReply(state, opp, rng) : chooseLead(state, opp, rng);
}
