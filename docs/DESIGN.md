# Warhost — design draft (working name)

A baby's-first RTS for up to 20 players in one room. Everyone drops onto one fixed, hand-made map with a keep
at a random start. You choose *what* to muster and *where* the banner points; your armies fight on their own.
If you hover over a fight, you can join in with a short drum-call mini game that makes your troops fight better.
The micro is optional and the macro is enough.

## Pillars
1. **Always a fight nearby.** No lulls: income starts high, the map is dense, and objectives pulse on a timer.
   A closing "Blight" pushes everyone toward the middle in the last third of the match.
2. **Few, meaningful choices.** One currency (Gold), about 8 muster cards, 3 orders. Every choice is a trade-off
   you can see at a glance.
3. **Macro by default, micro by choice.** You never have to steer a single soldier. Being on top of a fight and
   playing the drum call is worth roughly +25–35% in that fight. Being elsewhere and spending your gold well is
   worth just as much.
4. **Minimal UI.** A gold counter, a muster bar, the order buttons, a minimap and the scoreboard. Nothing else is
   on screen unless you are hovering something.

## Match (12–15 min)
- **Drop (0:00).** You get a keep at a random free slot on the outer ring. There are 20 slots, and unused slots
  become neutral bandit camps worth Gold.
- **Glory** is the score. You earn it by holding shrines (in the middle ring), killing enemy armies and razing
  keeps. The match ends at 15:00, or early if one lord has 60% of all Glory. The most Glory wins.
- **When your keep falls**, you are not out. You "flee" and re-found at a free ruin after 15 s. You keep half
  your Glory and get a refugee stipend. No one ever sits watching for long.
- **The Blight** starts at 10:00 and creeps inward from the edge. It burns outer keeps and pushes the late game
  into one big brawl in the middle.

## Economy
- The keep makes Gold on its own. Mines and villages near you add more when your army stands on them.
- You spend Gold on **muster cards**. Each card sends out an army of 4–12 sprites. Units live in squads, never alone.
- Keep upgrades (one at a time, 3 tiers) improve walls, income, or a card's veterancy.

## Muster cards (first pass, 8)
| Card | Role | Note |
|---|---|---|
| Levy Spears | cheap screen | brace vs cavalry |
| Crossbows | ranged | volley drum call |
| Knights | shock | fast; poor against spears |
| Flagellants | frenzy rush | cheap, they hurt themselves |
| Ogre Mercs | bruiser | few big bodies |
| Great Cannon | siege | slow; wrecks walls |
| Hedge Wizard | support | fireball / ward |
| Rat-catchers | raiders | fast, steal Gold from mines |

Rock-paper-scissors stays readable: spears beat knights, knights beat shooters, shooters beat slow blobs, and the
cannon beats walls and big targets.

## Orders (light direction)
Select armies with a click, a box drag or Tab. Then right-click the ground to plant a **banner**. The army's
stance decides what it does there:
- **March**: go there and fight anything on the way.
- **Hold**: dig in at the banner and get a defence bonus.
- **Raid**: go around fights to hit mines, villages and keeps.

The keep also has a **default banner**, so new musters walk there on their own. You can play the whole game by
moving one banner and picking cards.

## Drum call (optional micro)
When your camera is over a fight that one of your armies is in, a small drum strip appears above that army.
Four lanes (A S D F, or the arrow keys) scroll toward a hit line. Hits build **Fervour**, and Fervour gives the
army a card-specific buff (spears: shield wall; knights: charge; crossbows: volley; wizard: bigger spell).
Misses cost nothing, they just give no buff. You can only drum for one fight at a time. That's the macro-vs-micro trade.

## Tech
- **Client:** TypeScript, Canvas 2D drawn into a fixed low-res buffer (640×360) and scaled up by a whole number,
  nearest-neighbour. One terrain atlas and one unit mega-atlas. Units use a reserved team-colour ramp that is
  palette-swapped per player.
- **Server:** Bun with WebSockets. One authoritative simulation per room at 20 Hz with a deterministic fixed step.
  Clients send only commands (card, banner, stance, drum hits with timestamps). The server sends snapshots of what
  each player can see, delta-compressed, and clients interpolate about 100 ms behind. There is no client authority
  over the simulation.
- **Scale:** 20 players × about 60 sprites is about 1,200 entities. Squads are the simulation unit (soldier
  positions are formation offsets plus cosmetic jitter), so the netcode sends about 300 squads, not 1,200 soldiers.
- **Rooms:** a 4-letter code, a lobby, and the host starts the match. Reconnects resume your seat through a token.
- **Hosting:** Railway, which runs long-lived WebSocket processes. Vercel doesn't, so it's ruled out. One
  Dockerfile and `bun run server`.

## Art
- Original grim old-world fantasy that leans Warhammer Fantasy, not 40K. Heraldry, tabards, pikes, mud, rust,
  parchment and blood red. No copyrighted factions or iconography.
- Top-down three-quarter view on a 16 px grid. Units are about 12–16 px tall.
- The terrain is a single sheet, a little softer and lower in contrast, so the sharper units stand out.
- The units go on a single mega-atlas, with team colour on a reserved ramp.
- Font: Gelatin Mono TTF, CC BY-SA 4.0 (as used in Outpost), set in capitals everywhere and nowhere else.
