// input.js — keyboard play: 1–7 selects a card in your hand, Enter plays
// the selection, R rematches, M mutes. Mouse handling lives with the
// renderer callbacks in main.js.

export function attachKeyboard({ onSelectIndex, onPlaySelected, onRematch, onMute, onAnyKey }) {
  window.addEventListener('keydown', (event) => {
    onAnyKey?.();
    const key = event.key.toLowerCase();
    if (key >= '1' && key <= '7') onSelectIndex(Number(key) - 1);
    else if (key === 'enter' || key === ' ') { event.preventDefault(); onPlaySelected(); }
    else if (key === 'r') onRematch();
    else if (key === 'm') onMute();
  });
}
