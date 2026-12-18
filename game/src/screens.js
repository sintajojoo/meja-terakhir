// screens.js — title, victory and loss overlays. The title sells the ladder
// of five warung regulars; the end screens report the match in big numbers
// and offer the next opponent or a rematch.
import { OPPONENTS } from './ai-opponents.js';
import { heartsHTML, escapeHTML } from './render-cards.js';

export function titleScreenHTML(beaten) {
  const ladder = OPPONENTS.map((opp, i) => `
    <div class="ladder-row ${i < beaten ? 'ladder-beaten' : ''} ${i === beaten ? 'ladder-next' : ''}">
      <span class="ladder-face" style="background:${opp.color}">${opp.face}</span>
      <span class="ladder-name">${i + 1}. ${opp.name}</span>
      <span class="ladder-role">${opp.role}</span>
      <span class="ladder-mark">${i < beaten ? 'BEATEN ✓' : i === beaten ? '▶ NEXT' : '· · ·'}</span>
    </div>`).join('');
  return `
  <div class="screen screen-title">
    <div class="title-kicker">WARUNG KOPI · MIDNIGHT · ONE TABLE LEFT</div>
    <h1 class="title-name">MEJA<br>TERAKHIR</h1>
    <div class="title-sub">THE LAST TABLE — a trick-taking duel, both hands face-up</div>
    <div class="title-cols">
      <div class="title-ladder"><div class="panel-head">THE LADDER — 5 REGULARS</div>${ladder}</div>
      <div class="title-rules">
        <div class="panel-head">HOW IT PLAYS</div>
        <p><b>7 cards each.</b> One suit is <b>TRUMP</b> every round. Follow suit if you can — trump beats the led suit.</p>
        <p>Win tricks to bank points. Lower round score <b>loses a heart</b> ♥. Empty their hearts or win <b>3 rounds</b>.</p>
        <p class="rule-powers"><b>A</b> RAJA MEJA steals a heart · <b>K</b> BANDAR doubles the trick<br>
        <b>Q</b> PENJAGA shields your heart · <b>J</b> PENCURI swaps lowest cards</p>
        <p class="rule-keys">CLICK a card · keys <b>1–7</b> + <b>ENTER</b> · <b>R</b> rematch · <b>M</b> mute</p>
      </div>
    </div>
    <button class="big-button" data-action="play">▶ &nbsp;SIT AT THE TABLE</button>
  </div>`;
}

function statsHTML(state) {
  return `
  <div class="end-stats">
    <div class="end-stat"><span class="end-stat-num">${state.roundsWon.you}–${state.roundsWon.opp}</span><span class="end-stat-label">ROUNDS</span></div>
    <div class="end-stat"><span class="end-stat-num">${state.stats.tricks}</span><span class="end-stat-label">TRICKS PLAYED</span></div>
    <div class="end-stat"><span class="end-stat-num">${state.stats.doubles}</span><span class="end-stat-label">BANDAR DOUBLES</span></div>
    <div class="end-stat"><span class="end-stat-num">${state.stats.heartsStolen}</span><span class="end-stat-label">HEARTS STOLEN</span></div>
    <div class="end-stat"><span class="end-stat-hearts">${heartsHTML(state.hearts.you)}</span><span class="end-stat-label">YOUR HEARTS LEFT</span></div>
  </div>`;
}

export function victoryScreenHTML(state, beaten) {
  const opp = OPPONENTS[state.opponentIndex];
  const champion = beaten >= OPPONENTS.length;
  const ladder = OPPONENTS.map((o, i) =>
    `<span class="ladder-dot ${i < beaten ? 'ladder-dot-beaten' : ''}" title="${escapeHTML(o.name)}">${i < beaten ? '✓' : i + 1}</span>`).join('');
  return `
  <div class="screen screen-victory">
    <div class="trophy"><div class="trophy-cup">★</div><div class="trophy-stem"></div><div class="trophy-base"></div></div>
    <h1 class="end-title end-title-win">${champion ? 'RAJA MEJA!' : 'YOU WIN THE TABLE'}</h1>
    <div class="end-sub">${escapeHTML(opp.name)} pushes back their chair. ${champion
      ? 'All five regulars beaten — the last table is yours.'
      : `The stall goes quiet. ${OPPONENTS[beaten]?.name ?? ''} is already shuffling.`}</div>
    ${statsHTML(state)}
    <div class="ladder-progress">${ladder}<span class="ladder-progress-label">LADDER ${Math.min(beaten, 5)}/5</span></div>
    <div class="end-buttons">
      ${champion ? '' : '<button class="big-button" data-action="next">▶ &nbsp;NEXT OPPONENT</button>'}
      <button class="big-button big-button-ghost" data-action="rematch">↻ &nbsp;REMATCH (R)</button>
    </div>
  </div>`;
}

export function lossScreenHTML(state) {
  const opp = OPPONENTS[state.opponentIndex];
  return `
  <div class="screen screen-loss">
    <div class="loss-moon">☾</div>
    <h1 class="end-title end-title-loss">THE TABLE WINS</h1>
    <div class="end-sub">${escapeHTML(opp.name)} collects the last heart. ${escapeHTML(opp.banter.win)}</div>
    ${statsHTML(state)}
    <div class="end-tip">TIP: both hands are face-up — count the trump suit before you spend your RAJA MEJA.</div>
    <div class="end-buttons">
      <button class="big-button" data-action="rematch">↻ &nbsp;TRY AGAIN (R)</button>
      <button class="big-button big-button-ghost" data-action="title">☰ &nbsp;THE LADDER</button>
    </div>
  </div>`;
}
