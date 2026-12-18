# MEJA TERAKHIR — The Last Table

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/sintajojoo/meja-terakhir/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/sintajojoo/meja-terakhir/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A trick-taking card duel against five AI regulars at a midnight coffee
stall (warung kopi). Both hands lie face-up on the table — every decision
is a calculation, not a guess. Oversized cards, giant ranks, a trump suit
that changes every round, and four face cards with table-turning powers.

Bounty: https://make.fun/bounty/best-card-game-20261218-0000

## How to play

- 32-card deck: ranks 7–A in four warung suits — ♠ KOPI, ♥ GULA, ♦ SUSU, ♣ JAHE.
- Each round both players get 7 cards and one suit is **TRUMP**.
- The trick winner leads the next trick. You must follow suit if you can;
  trump beats the led suit; anything else loses.
- Winning a trick scores the sum of both cards. The lower score at round's
  end loses 1 of 5 hearts. Win the match by emptying the opponent's hearts
  or by winning 3 rounds, then climb the ladder of 5 opponents.

### Face-card powers (printed on the card)

- **A — RAJA MEJA** (King of the Table): win a trick with a trump Ace to steal a heart.
- **K — BANDAR** (the Banker): any trick containing a King scores double.
- **Q — PENJAGA** (the Guard): play a Queen during a round and your heart is shielded if you lose it.
- **J — PENCURI** (the Thief): win a trick with a Jack to swap your lowest card for the opponent's lowest.

### Controls

- Mouse: hover a card for a WIN/LOSE preview against the led card, click to play.
- Keyboard: `1`–`7` select, `Enter` play, `R` rematch, `M` mute.
- Sound is synthesized with WebAudio; no files, no network, no libraries.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the dossier
```

Source layout: `game/src/deck.js` (suits, deck, seeded shuffle),
`trick-rules.js` (follow-suit, trick winner, previews),
`ai-opponents.js` (the five ladder personalities and their card choice),
`match-state.js` (rounds, hearts, powers, scoring),
`render-cards.js` / `render-table.js` / `screens.js` (DOM rendering),
`audio.js`, `input.js`, `shots.js` (deterministic screenshot staging),
`main.js` (controller).
