# makefun-tidechart

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/leoncapcom6/makefun-tidechart/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/leoncapcom6/makefun-tidechart/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**TIDECHART** — the tide redraws every road. One dense harbor town on an island, five named districts, and a four-phase tide that floods the alleys into boat lanes, drowns the stone bridges, and re-routes you twice a day. Walk it dry, boat it flooded, ride the gondola down the canal, and finish deliveries before the water changes your road again — the golden route on your chart is re-planned at every tide change.

5 districts (Lantern Quay, Saltmarket, Bellheight, Gondolier's Row, Lighthouse Point), 48 named landmarks, 36 tide-timed tasks, 24 townsfolk with schedules, 3 ways to travel (foot, boat, gondola), 12 tide shells, a Tideglass split view that shows the same street at low and high water, a ledger map, and synthesized harbor audio — plain static files under `game/`, keyboard + mouse, no libraries and no network.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Move with `W A S D` or arrows, hold `Shift` to hurry, `E` talks / collects / docks / rides the gondola, `G` opens the Tideglass, `M` the ledger map, `B` the task board, `N` mutes. Drag to pan, wheel to zoom from street level to the whole island. Deterministic screenshot states: `?shot=cover`, `?shot=tideglass`, `?shot=market`, `?shot=ledger`.

Hand in the entry bundle with:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Entered in the make.fun bounty [best-open-world-game-20261224-0000](https://make.fun/bounty/best-open-world-game-20261224-0000).

---

<sub>Entered on [make.fun](https://make.fun/?ref=v8prcc99&utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
