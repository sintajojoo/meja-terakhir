// render-cards.js — one card, drawn big. Giant rank, suit symbol and warung
// name, points badge, and for face cards the character title + power in
// plain capitals, so a card reads from across the stall (or a thumbnail).
import { suitById, FACE_POWERS } from './deck.js';

export function cardHTML(card, { trumpSuit = null, size = 'hand' } = {}) {
  const suit = suitById(card.suit);
  const power = FACE_POWERS[card.rank];
  const isTrump = card.suit === trumpSuit;
  return `
  <div class="card card-${size} ${power ? 'card-face' : ''} ${isTrump ? 'card-trump' : ''}"
       style="--suit:${suit.color};--suit-accent:${suit.accent}" data-card="${card.id}">
    <div class="card-corner"><span class="card-corner-rank">${card.rank}</span><span class="card-corner-suit">${suit.symbol}</span></div>
    <div class="card-points">${card.points} PTS</div>
    <div class="card-rank">${card.rank}</div>
    <div class="card-suitline"><span class="card-suit">${suit.symbol}</span><span class="card-suitname">${suit.name}</span></div>
    ${power
      ? `<div class="card-power"><div class="card-power-title">${power.title}</div><div class="card-power-effect">${power.effect}</div></div>`
      : `<div class="card-flavour">${suit.gloss} · ${card.points} points</div>`}
    ${isTrump ? '<div class="card-trump-tag">TRUMP</div>' : ''}
  </div>`;
}

export function heartsHTML(count, max = 5) {
  let out = '';
  for (let i = 0; i < max; i++) out += `<span class="heart ${i < count ? 'heart-full' : 'heart-empty'}">♥</span>`;
  return out;
}

export function escapeHTML(text) {
  return String(text).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
}
