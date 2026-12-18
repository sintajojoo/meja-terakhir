// deck.js — the 32-card warung deck: ranks 7..A in four coffee-stall suits.
// KOPI (spades), GULA (hearts), SUSU (diamonds), JAHE (clubs). Both hands are
// dealt face-up, so every card carries a giant rank and a plain-language name.

export const SUITS = [
  { id: 'kopi', symbol: '♠', name: 'KOPI', gloss: 'coffee', color: '#22303c', accent: '#3d5a73' },
  { id: 'gula', symbol: '♥', name: 'GULA', gloss: 'sugar', color: '#b51f2d', accent: '#e0455a' },
  { id: 'susu', symbol: '♦', name: 'SUSU', gloss: 'milk', color: '#c2570a', accent: '#f08a24' },
  { id: 'jahe', symbol: '♣', name: 'JAHE', gloss: 'ginger', color: '#14663c', accent: '#27a35c' },
];

export const RANKS = ['7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

// Trick points a card contributes when its trick is won. The Ace is worth 15
// so a RAJA MEJA trick always swings the round score.
export const RANK_POINTS = { '7': 7, '8': 8, '9': 9, '10': 10, J: 11, Q: 12, K: 13, A: 15 };

// Face cards are the stall's characters; their power is printed on the card.
export const FACE_POWERS = {
  A: { title: 'RAJA MEJA', gloss: 'KING OF THE TABLE', effect: 'TRUMP ACE STEALS A HEART' },
  K: { title: 'BANDAR', gloss: 'THE BANKER', effect: 'THIS TRICK SCORES DOUBLE' },
  Q: { title: 'PENJAGA', gloss: 'THE GUARD', effect: 'SHIELDS YOUR HEART' },
  J: { title: 'PENCURI', gloss: 'THE THIEF', effect: 'WIN: SWAP LOWEST CARDS' },
};

export function suitById(id) {
  return SUITS.find((s) => s.id === id);
}

export function makeCard(suitId, rank) {
  return { suit: suitId, rank, points: RANK_POINTS[rank], id: `${rank}-${suitId}` };
}

export function buildDeck() {
  const deck = [];
  for (const suit of SUITS) for (const rank of RANKS) deck.push(makeCard(suit.id, rank));
  return deck;
}

// Small deterministic PRNG (mulberry32) so ?seed= deals are reproducible
// and screenshot staging is stable run after run.
export function seededRandom(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffledDeck(rng) {
  const deck = buildDeck();
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

const SUIT_ORDER = { kopi: 0, gula: 1, susu: 2, jahe: 3 };

// Hands are always shown sorted by suit, then rank — readable at a glance.
export function sortHand(hand) {
  return [...hand].sort((a, b) =>
    SUIT_ORDER[a.suit] - SUIT_ORDER[b.suit] || RANKS.indexOf(a.rank) - RANKS.indexOf(b.rank));
}

export function lowestCard(hand) {
  return [...hand].sort((a, b) => a.points - b.points)[0] ?? null;
}

export function highestCard(hand) {
  return [...hand].sort((a, b) => b.points - a.points)[0] ?? null;
}
