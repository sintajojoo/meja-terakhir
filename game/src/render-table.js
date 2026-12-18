// render-table.js — the whole stall table as DOM: title ribbon, opponent
// bar with hearts and score, both face-up hands, the trick in the middle
// flanked by the trump panel, and the big result banner. Re-rendered from
// match state after every move; CSS does the sliding and popping.
import { suitById } from './deck.js';
import { cardHTML, heartsHTML, escapeHTML } from './render-cards.js';

function scoreBlock(label, score, hearts, roundsWon, shield) {
  return `
  <div class="score-block">
    <div class="score-label">${label}</div>
    <div class="score-num">${score}</div>
    <div class="score-hearts">${heartsHTML(hearts)}${shield ? '<span class="shield-tag">⛨ PENJAGA</span>' : ''}</div>
    <div class="score-rounds">ROUNDS ${'●'.repeat(roundsWon)}${'○'.repeat(Math.max(0, 3 - roundsWon))}</div>
  </div>`;
}

function handRow(cards, { size, trumpSuit, legalIds = null, selectedId = null, previews = {}, playable = false }) {
  if (!cards.length) return `<div class="hand-empty">— hand empty —</div>`;
  return cards.map((card, i) => {
    const illegal = legalIds && !legalIds.has(card.id);
    const preview = previews[card.id];
    return `
    <div class="hand-slot ${illegal ? 'slot-illegal' : ''} ${selectedId === card.id ? 'slot-selected' : ''}"
         ${playable ? `data-play="${card.id}" role="button" tabindex="0" aria-label="play ${card.rank} of ${card.suit}"` : ''}>
      ${cardHTML(card, { trumpSuit, size })}
      ${playable ? `<div class="slot-key">${i + 1}</div>` : ''}
      ${preview === 'win' ? '<div class="slot-preview preview-win">WIN ✓</div>' : ''}
      ${preview === 'lose' ? '<div class="slot-preview preview-lose">LOSE ✗</div>' : ''}
      ${illegal ? '<div class="slot-preview preview-illegal">FOLLOW SUIT</div>' : ''}
    </div>`;
  }).join('');
}

function trickSlot(card, label, trumpSuit, winner) {
  if (!card) return `<div class="trick-slot trick-empty"><span>${label}</span></div>`;
  return `<div class="trick-slot ${winner ? 'trick-winner' : ''}">${cardHTML(card, { trumpSuit, size: 'trick' })}<div class="trick-label">${label}</div></div>`;
}

export function tableHTML(view) {
  const { state, opp, legalIds, selectedId, previews, muted, hint } = view;
  const trump = suitById(state.trumpSuit);
  const yourTurn = state.phase === 'playing' && state.turn === 'you';
  const ledCard = state.trick.ledBy ? state.trick[state.trick.ledBy] : null;
  const winner = state.phase === 'trick-result' ? state.lastTrick?.winner : null;
  return `
  <div class="table">
    <header class="ribbon">
      <div class="ribbon-title">MEJA TERAKHIR</div>
      <div class="ribbon-sub">THE LAST TABLE · trick-taking duel</div>
      <div class="ribbon-round">ROUND ${Math.max(1, state.round)} · FIRST TO 3 ROUNDS OR 0 HEARTS</div>
      <button class="mute-button" data-action="mute" aria-label="toggle sound">${muted ? '✕ SOUND' : '♪ SOUND'}</button>
    </header>

    <section class="player-bar bar-opp">
      <div class="avatar" style="background:${opp.color}">${opp.face}</div>
      <div class="player-id">
        <div class="player-name">${escapeHTML(opp.name)} <span class="player-role">— ${escapeHTML(opp.role)}</span></div>
        <div class="banter">${escapeHTML(state.banter || opp.banter.lead)}</div>
      </div>
      <div class="hand-label">OPPONENT HAND · FACE-UP</div>
      ${scoreBlock('SCORE', state.roundScore.opp, state.hearts.opp, state.roundsWon.opp, state.shield.opp)}
    </section>
    <section class="hand hand-opp">${handRow(state.oppHand, { size: 'opp', trumpSuit: state.trumpSuit })}</section>

    <section class="centre">
      <div class="trump-panel" style="--suit:${trump.color};--suit-accent:${trump.accent}">
        <div class="trump-label">TRUMP</div>
        <div class="trump-symbol">${trump.symbol}</div>
        <div class="trump-name">${trump.name}</div>
        <div class="trump-gloss">${trump.gloss} beats the led suit</div>
      </div>
      <div class="trick-area">
        ${trickSlot(state.trick.opp, escapeHTML(opp.name), state.trumpSuit, winner === 'opp')}
        <div class="versus">VS</div>
        ${trickSlot(state.trick.you, 'YOU', state.trumpSuit, winner === 'you')}
      </div>
      <div class="info-panel">
        <div class="info-head">${ledCard ? `LED: ${ledCard.rank}${suitById(ledCard.suit).symbol} ${suitById(ledCard.suit).name}` : 'NO CARD LED YET'}</div>
        <div class="info-line">Tricks won <b>${state.tricksWon.you} – ${state.tricksWon.opp}</b></div>
        <div class="info-line">Cards in hand <b>${state.yourHand.length}</b></div>
        <div class="info-line info-powers">A steals ♥ · K ×2<br>Q shields · J swaps</div>
      </div>
      ${state.banner ? `<div class="banner banner-${state.banner.tone} ${state.banner.top ? 'banner-top' : ''}"><div class="banner-text">${escapeHTML(state.banner.text)}</div>${state.banner.sub ? `<div class="banner-sub">${escapeHTML(state.banner.sub)}</div>` : ''}</div>` : ''}
    </section>

    <section class="player-bar bar-you">
      <div class="player-id">
        <div class="player-name">YOU <span class="player-role">— challenger</span></div>
        <div class="hint ${yourTurn ? 'hint-live' : ''}">${escapeHTML(hint)}</div>
      </div>
      <div class="hand-label">YOUR HAND · CLICK TO PLAY</div>
      ${scoreBlock('SCORE', state.roundScore.you, state.hearts.you, state.roundsWon.you, state.shield.you)}
    </section>
    <section class="hand hand-you">${handRow(state.yourHand, { size: 'you', trumpSuit: state.trumpSuit, legalIds, selectedId, previews, playable: yourTurn })}</section>
    <footer class="footer">Keys 1–7 select · ENTER play · R rematch · M mute · follow suit if you can</footer>
  </div>`;
}
