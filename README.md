# Warhost

A browser RTS for up to 20 lords in one room. Each lord picks what to muster and where their banner points; the armies fight on their own. You can also drum in the War Cadence, an optional rhythm game, to push one fight.

## Run locally
```
bun install
bun run dev          # builds the client, serves on http://localhost:8080
```
Open the page, choose **PRACTICE WITH BOTS**, or **CREATE A ROOM** and share the link (`/<CODE>`).

## Controls
| Action | Key or mouse |
|---|---|
| Muster | `1`–`8`, or click a soldier in the bottom bar; drag one onto the map to muster and send it there |
| Select | Click an army, or drag a box |
| Move | Right-click the ground, an exit or a minimap cell; right-click with nothing selected moves your rally banner |
| Stance (March / Hold / Raid) | `Q` `W` `E` |
| Change screen | Arrow keys, a glowing exit, or a minimap cell |
| Jump | `Home` to your keep; `Tab` cycles your armies; tap `Space` for the latest alert |
| War table | Hold `Space` |
| Keep upgrades | `U`, or click your keep |
| War Cadence | `A` `S` `D` `F` on the beat while your fight is on screen. Phrases: `DUM DUM DUM TAK` press, `TAK TAK DUM DUM` brace, `HO! HO! DUM HO!` signature |

## Layout
| Path | Contents |
|---|---|
| `shared/` | Simulation (`sim.ts`), cards and economy (`defs.ts`), 8×8 screen map (`map.ts`), bots, wire format |
| `server/main.ts` | Bun server: static files, WebSocket rooms, authoritative 20 Hz simulation, seat tokens for reconnecting |
| `client/src/` | Canvas client (640×432 framebuffer, whole-number scaling); art lives in `client/public/art` |
| `tools/` | Playtest and balance tools (below) |
| `docs/` | `VISION.md`, `MAP_SCREENS.md` and the research the design is based on |

Tools:
- `sim.ts`: headless bot matches and the pacing gates.
- `duel.ts`, `tune.ts`: the equal-gold duel matrix and the auto-tuner.
- `play.ts`, `nettest.ts`: browser playtests.

## Tuning and tests
```
bun run sim 8 20      # 8 headless 20-bot matches; prints the pacing and balance gates
bun run tools/duel.ts # equal-gold duel matrix
bun run tools/tune.ts 5   # auto-tune hp/dps toward 50% duels (rewrites shared/defs.ts)
WARHOST_FAST=8 bun run start   # test server running 8× real time
```

## Deploy (Railway)
Deploy the repo as a single service with a single replica; `Dockerfile` and `railway.json` are included. Long-lived WebSockets work on Railway. Vercel can't host this, because it doesn't keep WebSockets open.

Rooms live in memory, so **redeploying ends live matches**. Set the Railway variable `RAILWAY_DEPLOYMENT_DRAINING_SECONDS=900` so the old instance can finish its matches before it stops.

## Credits
Gelatin Mono TTF by Void, after Gelatin Mono by Loren Schmidt, is licensed CC BY-SA 4.0 (https://arcade.itch.io/gelatin-mono-ttf).
