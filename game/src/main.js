// main.js — controller: owns the match state, the turn timers, mouse and
// keyboard play, sound cues, ladder progress, and ?shot= staging. Rendering
// is delegated to render-table.js / screens.js; rules to match-state.js.
import { seededRandom, suitById } from './deck.js';
import { legalCards, previewOutcome } from './trick-rules.js';
import { OPPONENTS, chooseAiCard } from './ai-opponents.js';
import { createMatch, startRound, playCard, advanceAfterTrick } from './match-state.js';
import { tableHTML } from './render-table.js';
import { titleScreenHTML, victoryScreenHTML, lossScreenHTML } from './screens.js';
import { sfx, toggleMute, isMuted } from './audio.js';
import { attachKeyboard } from './input.js';
import { buildShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261218;
const shotName = params.get('shot');
const stage = document.getElementById('stage');

let beaten = loadBeaten();
let state;
let selectedId = null;
let rng = seededRandom(seed);
let timerToken = 0;

function loadBeaten() {
  try { return Math.min(OPPONENTS.length, Math.max(0, Number(localStorage.getItem('meja-terakhir-beaten')) || 0)); }
  catch { return 0; }
}
function saveBeaten() {
  try { localStorage.setItem('meja-terakhir-beaten', String(beaten)); } catch { /* private mode */ }
}

// Scale the fixed 1280x800 stage to fit the window, letterboxed.
function fitStage() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 800);
  stage.style.transform = `scale(${scale})`;
}
addEventListener('resize', fitStage);
fitStage();

function hintText() {
  if (state.phase === 'title') return 'Five regulars. One table. Sit down.';
  if (state.phase === 'victory') return 'The table is yours — for tonight.';
  if (state.phase === 'loss') return 'The stall lights buzz. Shuffle again?';
  if (state.phase === 'trick-result') return state.lastTrick?.winner === 'you' ? 'You lead the next trick.' : `${OPPONENTS[state.opponentIndex].name} leads next.`;
  if (state.phase === 'round-result') return 'Next round dealing…';
  if (state.turn === 'opp') return `${OPPONENTS[state.opponentIndex].name} is thinking…`;
  const led = state.trick.opp;
  if (led) {
    const suit = suitById(led.suit);
    return `Answer ${led.rank}${suit.symbol} ${suit.name} — follow suit! WIN/LOSE is on your cards.`;
  }
  return 'Your lead — click a card. Trump beats the led suit; K doubles the trick.';
}

function render() {
  const opp = OPPONENTS[state.opponentIndex];
  const yourTurn = state.phase === 'playing' && state.turn === 'you';
  const ledCard = state.trick.ledBy ? state.trick[state.trick.ledBy] : null;
  const legalIds = yourTurn ? new Set(legalCards(state.yourHand, ledCard).map((c) => c.id)) : null;
  const previews = {};
  if (yourTurn && ledCard) {
    for (const card of state.yourHand) {
      if (legalIds.has(card.id)) previews[card.id] = previewOutcome(card, ledCard, state.trumpSuit);
    }
  }
  let screen = '';
  if (state.phase === 'title') screen = titleScreenHTML(beaten);
  else if (state.phase === 'victory') screen = victoryScreenHTML(state, beaten);
  else if (state.phase === 'loss') screen = lossScreenHTML(state);
  stage.innerHTML = tableHTML({
    state, opp, legalIds, selectedId, previews,
    muted: isMuted(), hint: hintText(),
  }) + screen;
}

function later(ms, fn) {
  if (shotName) return; // screenshot staging stays frozen on its frame
  const token = timerToken;
  setTimeout(() => { if (token === timerToken) fn(); }, ms);
}

function clearBannerSoon(ms = 1500) {
  later(ms, () => { if (state.phase === 'playing') { state.banner = null; render(); } });
}

function startMatch(opponentIndex) {
  timerToken += 1;
  rng = seededRandom(seed + opponentIndex * 7919 + Math.floor(Math.random() * 100000));
  state = createMatch(opponentIndex, seed);
  selectedId = null;
  beginRound();
  sfx.deal();
}

function beginRound() {
  startRound(state, rng);
  state.banter = OPPONENTS[state.opponentIndex].banter.lead;
  render();
  clearBannerSoon(1600);
  if (state.turn === 'opp') later(1100, aiMove);
}

function afterPlay(event) {
  sfx.slap();
  render();
  if (event.type === 'led') {
    const card = event.card;
    if (card.rank === 'K') {
      state.banner = { text: 'BANDAR LED — DOUBLE!', tone: 'info', top: true };
      sfx.double();
      render();
      clearBannerSoon(1400);
    } else if (card.rank === 'A' && card.suit === state.trumpSuit) {
      // Warn before the heart is gone: a trump Ace that takes the trick
      // steals one, so the reply decision deserves the spotlight.
      state.banner = { text: 'RAJA MEJA LED — HEART AT STAKE!', tone: 'bad', top: true };
      sfx.heartLost();
      render();
      clearBannerSoon(1400);
    }
    if (state.turn === 'opp') later(800, aiMove);
    return;
  }
  // trick resolved
  if (event.doubled) sfx.double();
  if (event.winner === 'you') sfx.trickWin(); else sfx.trickLose();
  if (event.notes.some((n) => n.includes('STEALS'))) sfx.heartLost();
  state.banter = event.winner === 'opp'
    ? OPPONENTS[state.opponentIndex].banter.win
    : OPPONENTS[state.opponentIndex].banter.lose;
  render();
  later(1700, () => {
    const step = advanceAfterTrick(state);
    selectedId = null;
    if (step.type === 'match') return finishMatch(step.winner);
    render();
    if (step.type === 'round') {
      if (state.banner?.text.includes('HEART IS LOST')) sfx.heartLost();
      later(2400, beginRound);
    } else if (state.turn === 'opp') {
      later(700, aiMove);
    }
  });
}

function finishMatch(winner) {
  if (winner === 'you') {
    beaten = Math.max(beaten, state.opponentIndex + 1);
    saveBeaten();
    sfx.victory();
  } else {
    sfx.loss();
  }
  render();
}

function humanPlay(cardId) {
  if (state.phase !== 'playing' || state.turn !== 'you') return;
  const card = state.yourHand.find((c) => c.id === cardId);
  if (!card) return;
  let event;
  try {
    event = playCard(state, 'you', card);
  } catch {
    sfx.select(); // illegal: must follow suit — the dimmed cards say why
    return;
  }
  selectedId = null;
  afterPlay(event);
}

function aiMove() {
  if (state.phase !== 'playing' || state.turn !== 'opp') return;
  const card = chooseAiCard(state, OPPONENTS[state.opponentIndex], rng);
  afterPlay(playCard(state, 'opp', card));
}

stage.addEventListener('click', (event) => {
  const slot = event.target.closest('[data-play]');
  if (slot) { humanPlay(slot.dataset.play); return; }
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const action = button.dataset.action;
  if (action === 'mute') { toggleMute(); render(); }
  else if (action === 'play') startMatch(Math.min(beaten, OPPONENTS.length - 1));
  else if (action === 'next') startMatch(Math.min(beaten, OPPONENTS.length - 1));
  else if (action === 'rematch') startMatch(state.opponentIndex);
  else if (action === 'title') { timerToken += 1; state.phase = 'title'; render(); }
});

attachKeyboard({
  onSelectIndex(index) {
    if (state.phase !== 'playing' || state.turn !== 'you') return;
    const card = state.yourHand[index];
    if (card) { selectedId = card.id; sfx.select(); render(); }
  },
  onPlaySelected() {
    if (state.phase === 'title') startMatch(Math.min(beaten, OPPONENTS.length - 1));
    else if (selectedId) humanPlay(selectedId);
  },
  onRematch() {
    if (state.phase === 'victory' || state.phase === 'loss' || state.phase === 'playing') {
      startMatch(state.opponentIndex);
    }
  },
  onMute() { toggleMute(); render(); },
});

// Boot: screenshot staging, or the title screen over a dealt table.
if (shotName) {
  const shot = buildShot(shotName, seed);
  state = shot.state;
  beaten = shot.beaten;
  selectedId = shot.selectedId ?? null;
} else {
  state = createMatch(Math.min(beaten, OPPONENTS.length - 1), seed);
  startRound(state, seededRandom(seed));
  state.phase = 'title';
  state.banner = null;
}
render();
