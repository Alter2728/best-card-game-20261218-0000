# best-card-game-20261218-0000

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/Alter2728/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/Alter2728/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Ashen Crown** — a card duel for the Ember Court. Pick a boon, field creatures
across three lanes against the Ash Warden, read its announced intent, and burn
its 20 life to ash. Four suits told apart by colour and shape (◆ Ember, ❄ Frost,
✿ Thorn, ☀ Dawn), keywords that combine (Guard, Swift, Drain, Surge, Ward),
spells, synthesized sound, and a readable, counterable opponent. Mouse or
keyboard (1–8 pick a card, Q/W/E choose a lane, Space ends the turn).

## Run it

```sh
node serve.ts        # then open http://localhost:8080
# hand-in check:
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Static files only, no build step, no network requests. Source is split by job
under `game/src/`: `cards.js` (pool and suits), `engine.js` (rules),
`opponent.js` (the Warden's habits and intent), `render.js` (the table),
`effects.js` (embers, floaters, sound), `main.js` (flow and input).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
