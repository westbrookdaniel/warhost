# Warhost netcode and hosting research

Researched 2026-12-04. Scope: up to 20 browser players per room, about 300 squads (about 1,200 soldier sprites), an
authoritative Bun server, room codes, Railway-class hosting. Each claim below links to its source. Claims marked
*(secondary)* come from a write-up of the original rather than the original itself.

---

## 1. Findings by source

### Lockstep RTS lineage

**Bettner & Terrano, "1500 Archers on a 28.8: Network Programming in Age of Empires and Beyond" (GDC 2001)**:
[gamedeveloper.com](https://www.gamedeveloper.com/programming/1500-archers-on-a-28-8-network-programming-in-age-of-empires-and-beyond)
- Clients exchange commands, not unit state. Every client runs the same simulation.
- Turns are "typically 200 msec". A command issued on turn N runs on turn N+2. That is the original "acknowledge now,
  act later" trick.
- "250 milliseconds of command latency was not even noticed." 250–500 ms was playable, and lag became noticeable
  past 500 ms. **Steady latency beats variable latency**: a steady 500 ms felt playable, but swinging between 80
  and 500 ms felt "jerky".
- Players issued a command every 1.5–2 s on average, with bursts of 3–4 per second in big fights. Repeat clicks on
  the same spot were filtered out.
- The game "can only run as fast as the slowest machine". The host adjusts turn length from each client's
  reported frame rate and ping. Turn length goes up fast and comes down slowly.
- Desyncs were the "stubborn bug". Debugging needed about 50 MB traces, checksums of the world, pathing and
  targeting, and synchronised random seeds. "Metering is king": keep the net and performance meters on all the
  time.

**Factorio Friday Facts**: [#76](https://factorio.com/blog/post/fff-76), [#83](https://factorio.com/blog/post/fff-83),
[#147](https://factorio.com/blog/post/fff-147), [#302](https://factorio.com/blog/post/fff-302)
- In Factorio, "all clients simulate the game state and they only receive and send the player input". The server
  decides which tick each input runs on. If any client's state ever differs from the server's, it's a desync
  (#302).
- **Slow clients don't stall the server.** It skips their inputs for that tick and applies them later: "Input
  Actions are never ignored, they are only delayed." The goal is that slow clients "will not slow down the map
  update for everyone" (#302). This needed a multiplayer rewrite away from the original peer-to-peer model (#147).
- Latency hiding works through a separate, non-authoritative "latency state". It is rebuilt from the real state
  every tick and covers only common actions; combat is excluded (#83).
- Catching up after a connection problem can mean simulating up to 400 ticks, and a burst of buffered input once
  saturated the server and got clients dropped (#302). Catch-up is a real failure mode.

**Forrest Smith, "The Tech of Planetary Annihilation: ChronoCam" (2013)**:
[forrestthewoods.com](https://www.forrestthewoods.com/blog/tech_of_planetary_annihilation_chrono_cam/)
- This is a server-authoritative RTS, chosen explicitly over lockstep. Under lockstep "if a single client can't
  simulate the game fast enough then the game slows down for everyone", and join-in-progress and reconnect become
  "significantly more difficult and complicated".
- The server ticks at **10 Hz** and clients render at 60. Every value is a keyframed curve, and "if no curves
  change then zero bandwidth is consumed". A unit doing nothing costs zero bytes.
- The bandwidth budget is "1 Mbit per connected player". A 6-player game after an hour used "at or under 1mbit"
  before optimisation, and the early game used a few kB/s.
- **Fog of war works by leaving data out.** A player gets "updates for their units and the few enemy units within
  their vision range", which defeats map hacks. Clients see a fogged unit at its last-known position.
- The game ran 40-player matches. Spectators get an arbitrary tape delay out of the server's buffer.

**Total Annihilation vs Planetary Annihilation**:
[PC Gamer interview](https://www.pcgamer.com/planetary-annihilation-interview/2). TA's synchronous model let
one slow machine slow everyone down. That is why PA moved to client–server.

### Snapshot and state-sync lineage

**Glenn Fiedler (Gaffer On Games)**:
[Snapshot Interpolation](https://gafferongames.com/post/snapshot_interpolation),
[Snapshot Compression](https://gafferongames.com/post/snapshot_compression/),
[State Synchronization](https://gafferongames.com/post/state_synchronization/),
[Why can't I send UDP packets from a browser?](https://gafferongames.com/post/why_cant_i_send_udp_packets_from_a_browser/)
- Rule of thumb for the interpolation buffer: enough delay to "lose two packets in a row and still have
  something to interpolate towards". At low send rates (10 Hz) that delay becomes a cost of its own.
- Compression case study: 901 cubes at 60 Hz are 17.37 Mbps raw, against a 256 kbps target. Quantisation and the
  "smallest three" quaternion trick take each cube from 321 bits to 80. Delta encoding against a baseline the
  receiver has acknowledged brings an "order of magnitude" saving. Position deltas average 26 bits and changed-index
  encoding averages 5.5 bits. With everything at rest it costs about 15 kbps.
- "Sometimes the best bandwidth optimizations aren't about optimizing what you send, they're about what you
  don't send."
- Velocity used only as an interpolation hint can be quantised coarsely (32 steps per m/s).

**Valve, Source Multiplayer Networking / Interpolation** (the wiki returns 403 to fetchers, so these facts come
from search excerpts): [Source Multiplayer Networking](https://developer.valvesoftware.com/wiki/Source_Multiplayer_Networking),
[Interpolation](https://developer.valvesoftware.com/wiki/Interpolation)
- Simulation runs at a 15 ms tick (66.67 Hz). The default `cl_interp` is **100 ms = 2 × (1 / 20 Hz update rate)**,
  so one lost snapshot doesn't stall rendering. Effective lerp is `min(max(cl_interp, cl_interp_ratio /
  cl_updaterate), 0.25)`.
- Snapshots are delta-compressed against the last snapshot the client acknowledged.

**Tim Ford, "Overwatch Gameplay Architecture and Netcode" (GDC 2017)**: [GDC Vault](https://gdcvault.com/play/1024001)
*(the details are secondary, from [Edgegap](https://edgegap.com/blog/game-backend-deep-dive-overwatch-2016-netcode-architecture-rollback)
and [gamedev.net](https://www.gamedev.net/forums/topic/696756-command-frames-and-tick-synchronization/5386794/?page=3))*
- The server is authoritative. Command frames are fixed at 16 ms (7 ms in tournament mode). The client runs about
  RTT/2 plus one frame ahead of the server.
- When the server sees input starvation, it tells the client to tick slightly faster ("time dilation") until its
  buffer refills. This is a continuous feedback loop on buffer depth. Warhost's adaptive interpolation delay can
  borrow the idea.
- Only 3 of about 46 systems needed netcode-specific logic. Keep the networked surface small.

**Riot, fog of war in League of Legends and VALORANT**:
[Demolishing Wallhacks with VALORANT's Fog of War](https://technology.riotgames.com/node/108),
[Peeking into VALORANT's Netcode](https://technology.riotgames.com/node/111)
- "League's Fog of War system works because the game server withholds information about the positions of enemies
  until a client needs to display it." VALORANT copied that approach. Edge cases came from coarse visibility tests,
  so it's better to over-include a little than to pop units in.
- "A server must never trust a client's view of the world." Their anti-cheat is defence in depth: the game is
  built cheat-resistant first, and detection is layered on top.

**Heroic Labs Nakama, authoritative multiplayer**:
[docs](https://heroiclabs.com/docs/nakama/concepts/multiplayer/authoritative/)
- Each match has a loop with a configurable tick rate. Their advice is to "select the lowest tick rate that gives
  an acceptable player experience" and to raise it in steps of 1–2, because a lower rate fits more matches per core.
- Aim for one message per tick per presence, stay under a 1500-byte MTU, and prefer one larger message over many
  small ones.
- Slow clients whose send buffers fill may be disconnected to protect memory. The match ends if its loop falls too
  far behind.

### JavaScript determinism

- ECMAScript leaves `Math.sin`, `Math.cos`, `**` and similar functions as "implementation-approximated". Only
  `sqrt` among the common functions is exact (since ES2025): [stdlib on dev.to](https://dev.to/stdlib/whose-maths-is-it-knc).
- Node (V8) and Chrome produced different hashes for 20,000 `Math.sin` samples:
  [bounce #8](https://codeberg.org/perplexdotgg/bounce/issues/8). TC39 declined to pin the results:
  [TC39 #126](https://tc39.es/archives/bugzilla/126/).
- Takeaway: browser lockstep across V8, JSC (Safari) and SpiderMonkey needs hand-rolled trig and fixed point.
  Server-only determinism (one Bun build) is easy by comparison.

### Transports (2026)

- **WebTransport** has been Baseline since March 2026, when Safari 26.4 shipped it, but only on OS 26.4 or later:
  [MDN](https://developer.mozilla.org/docs/Web/API/WebTransport_API), [caniuse](https://caniuse.com/webtransport),
  [webrtc.ventures](https://webrtc.ventures/2026/04/webtransport-is-now-baseline-what-it-means-for-real-time-media/).
  Node and Deno have no built-in WebTransport server *(secondary,
  [codercops](https://blog.codercops.com/blog/webtransport-explained-websocket-alternative-2026))*. It needs
  HTTP/3 over UDP end to end.
- **WebSocket head-of-line blocking**: a lost TCP segment holds back everything behind it until it is retransmitted
  ([MDN glossary](https://developer.mozilla.org/en-US/docs/Glossary/Head_of_line_blocking),
  [HPBN ch. 17](https://hpbn.co/websocket/)). Stale snapshots queue instead of being dropped. How much this matters
  depends on the loss rate, and no good source puts numbers on it, so measure it.
- **WebRTC data channels** (geckos.io): these can be unordered and unreliable, carried over SCTP on UDP. Geckos is
  client–server, not P2P, and the server does the signalling ([repo](https://github.com/geckosio/geckos.io),
  [discussion #217](https://github.com/geckosio/geckos.io/discussions/217)). It needs UDP ports reachable on the
  host.
- **Bun WebSocket** ([docs](https://bun.com/docs/runtime/http/websockets)) is native, with topic pub/sub
  (`subscribe` / `publish`). `send()` returns `-1` when there's backpressure, `0` when the message was dropped, and
  the byte count otherwise. There are `drain`, `backpressureLimit` and `getBufferedAmount()` *(secondary mirror;
  verify against the API reference)*. Pub/sub works within one process only.

### Frameworks and .io games

- **Colyseus 0.16** ([blog](https://colyseus.io/blog/colyseus-016-is-here/),
  [migration](https://docs.colyseus.io/migrating/0.16)) uses `@colyseus/schema`, a binary delta serialiser.
  Per-client filtering moved to `StateView`, and "each StateView instance is going to add a new encoding step". It
  has rooms, matchmaking and `allowReconnection`. It works, but with 20 different fog views it pays 20 encode
  passes anyway, plus a framework layer.
- **PartyKit** was acquired by Cloudflare on 2024-04-05 and became PartyServer on Durable Objects. The repo is
  marked work in progress: [Cloudflare blog](https://blog.cloudflare.com/cloudflare-acquires-partykit),
  [github](https://github.com/cloudflare/partykit).
- **agar.io / slither.io / diep.io** run binary over WebSocket with a 1-byte opcode and a packed payload
  ([diep.io protocol RE](https://www.github.com/FlorianCassayre/diep.io-protocol),
  [agar gist](https://gist.github.com/abby-sergz/65aad7682de388f14ee2),
  [Habr: most agar-likes use WebSocket/TCP](https://habr.com/en/articles/322690)). Original agar.io messages were
  about 187 B and the client ran no game logic *(anecdotal, [HN](https://news.ycombinator.com/item?id=9633252))*.
- **Krunker** sends msgpack over WebSocket, according to community reverse-engineering
  ([gist](https://gist.github.com/hitthemoney/a5b7707417c2ba2b2f3303f35135bf3e)). Its tick rate is unpublished.
- **territorial.io**: I found no public write-up. Unknown.
- The pattern: every successful browser .io game ships WebSocket plus a compact binary format, with an
  authoritative server. None of them rely on UDP.

### Hosting

- **Railway**
  - WebSockets "are exempt from the duration and inactivity limits" and can stay open "indefinitely, even while
    idle". HTTP/1.1 and HTTP/2 are supported, with TLS 1.2+ and about 11,000 RPS per domain:
    [specs & limits](https://docs.railway.com/networking/public-networking/specs-and-limits).
  - Regions: US West (California), US East (Virginia), EU West (Amsterdam) and SE Asia (Singapore):
    [regions](https://docs.railway.com/reference/deployment-regions).
  - Pricing: RAM $10/GB-month, CPU $20/vCPU-month, egress $0.05/GB. Pro allows up to 42 replicas:
    [pricing](https://docs.railway.com/reference/pricing).
  - Sticky sessions: none documented *(only a third-party claim that it doesn't support them,
    [comparedge](https://comparedge.com/tools/railway/performance))*.
  - Several forum threads report WebSocket waves where the edge closes connections, and staff "don't advertise
    or guarantee any specific duration": [example](https://station.railway.com/questions/edge-proxy-closes-all-websocket-connecti-72fd57b6),
    [another](https://station.railway.com/questions/websocket-clients-are-reset-on-a-15-seco-962605a3).
  - Redeploys: `RAILWAY_DEPLOYMENT_OVERLAP_SECONDS` sets how long the old deployment keeps running.
    `RAILWAY_DEPLOYMENT_DRAINING_SECONDS` sets the gap between SIGTERM and SIGKILL, and defaults to 0. New traffic
    goes to the new deployment immediately: [teardown docs](https://docs.railway.com/deployments/deployment-teardown),
    [forum](https://station.railway.com/questions/issue-with-traffic-routing-during-long-d-d9cd8643).
- **Fly.io**
  - shared-cpu-1x with 256 MB costs $2.19/month as of the 2026-10-01 pricing update. Egress is $0.02/GB in NA/EU,
    $0.04/GB in APAC/SA and $0.12/GB in Africa/India: [pricing update](https://fly.io/pricing-update/).
  - It runs in many regions and supports UDP.
  - `fly-replay: instance=<id>` can route a WebSocket upgrade to a specific machine, which allows room→machine
    routing. Browsers can't set the `fly-force-instance-id` header on WebSockets:
    [dynamic routing](https://fly.io/docs/networking/dynamic-request-routing/),
    [forum](https://community.fly.io/t/request-force-websockets-requests-to-a-specific-machine-from-client/21713).
- **Cloudflare Durable Objects**: [pricing](https://developers.cloudflare.com/durable-objects/platform/pricing),
  [WebSockets](https://developers.cloudflare.com/durable-objects/api/websockets)
  - Billing is $0.15 per million requests, with incoming WebSocket messages counted at 20:1 and outgoing messages
    free.
  - Duration costs $12.50 per million GB-s and is billed on 128 MB regardless of use, with 400k GB-s included.
  - Hibernation stops duration billing only when the object is idle, so it does nothing for a 20 Hz sim.
  - One object per room is the idiomatic routing model.
  - It runs on the Workers runtime, not Bun.

### Testing tools

- **Toxiproxy**: a TCP proxy whose toxics include latency ± jitter, bandwidth, timeout, reset_peer, slicer and
  limit_data. It suits WebSocket because WebSocket runs on TCP:
  [repo](https://github.com/Shopify/toxiproxy), [testcontainers node module](https://node.testcontainers.org/modules/toxiproxy/).
- **tc netem**: real packet-level delay, jitter, loss and reordering in the kernel. It needs root, or Linux inside
  Docker: [Red Hat on link emulation](https://developers.redhat.com/blog/?p=437903),
  [Arm guide](https://learn.arm.com/learning-paths/servers-and-cloud-computing/microbenchmark-network-iperf3/simulating-network-conditions/).
  It's the only one of these that reproduces TCP head-of-line stalls realistically, because Toxiproxy sits above
  TCP and never actually loses segments.

---

## 2. Recurring patterns

1. **Pick the model by player count and trust.** Lockstep wins when there are few peers, the units are many and
   all hidden information is acceptable to share (AoE, SC, Factorio). It has three costs that grow with
   player count:
   - the slowest peer sets the pace (AoE, TA, PA);
   - every client holds the whole world, so map hacks are free;
   - join-in-progress and reconnect are hard (PA).

   Factorio needed a server-mediated rewrite to stop slow clients stalling the game. With 20 untrusted browsers
   on mixed V8/JSC/SpiderMonkey float maths, **authoritative snapshots win**.
2. **Squads, not soldiers.** AoE's lesson (send intent, not 1,500 archer positions) carries over: send the
   smallest set of authoritative facts and derive the cosmetic rest on the client. Warhost already does this
   with formation offsets plus seeded jitter.
3. **Don't send what didn't change, or what the player can't see.** PA's idle units cost zero bytes. Gaffer
   gets an order of magnitude from deltas and says "what you don't send" matters most. League and PA send fog
   only when it's visible. The visibility filter is both the biggest bandwidth win and the anti-cheat.
4. **Interpolation delay is about two snapshot intervals** (Valve's 100 ms at 20 Hz, Gaffer's "lose two packets"
   rule). Tick rate should be the lowest that feels fine (Nakama). RTS servers run low: PA at 10 Hz, AoE turns at
   200 ms.
5. **Hide latency cosmetically and right away, and let the authoritative result follow.** Examples are AoE's
   "acknowledged" bark and Factorio's latency state for common actions. Players don't notice up to about 250 ms.
   **Consistency beats raw latency** (AoE). That argues for a fixed or slowly adapting delay, not jittery
   catch-up.
6. **Slow clients must be isolated, not waited on.** Factorio delays their inputs, Nakama disconnects
   full-buffer clients, and Overwatch dilates client time. On the server that means per-client backpressure
   handling, never a global wait.
7. **The browser transport is WebSocket plus binary in practice.** Every shipped .io game uses it. WebTransport
   is now Baseline in browsers but not in Bun or Node servers, and not through HTTP/1.1–2 edge proxies like
   Railway's. WebRTC needs open UDP.
8. **Metering and replayable logs are non-negotiable** (AoE's "metering is king" and 50 MB traces, Factorio's
   desync reports).

---

## 3. Warhost architecture (recommendation)

### 3.1 Model

**Use server-authoritative snapshot interpolation with per-player interest management. Clients don't predict the
simulation, and all latency hiding is cosmetic.** The server simulation stays deterministic, using a seeded PRNG,
integer or fixed-point positions and a lookup-table trig function, and never calls `Math.random`, `Date.now()`
or `Math.sin` inside the sim. Determinism is only needed **on the server** (one Bun build), for replays, bug
reproduction and tests. It is never used for client sync, so a browser's float maths can't cause a desync.

Why this and not lockstep or a hybrid:
- No player can stall the other 19.
- Fog of war is enforced by leaving data out.
- Rejoin is a single full snapshot.
- RTS orders tolerate 150–250 ms (AoE), so prediction isn't worth its complexity.

### 3.2 Transport

- **WebSocket (`wss://`) through `Bun.serve`, binary frames only, `perMessageDeflate: false`.** Deflate adds CPU
  and latency on small, already-packed frames. Benchmark it, but expect it off.
- One socket per player carries lobby, game and chat.
- Hide the socket behind a `Transport` interface (`send(bytes)`, `onMessage`, `bufferedAmount`, `close`). WebTransport
  datagrams could be added later on a UDP-capable host such as Fly without touching game code.
- Head-of-line blocking is accepted and mitigated:
  - the interpolation buffer absorbs a one-RTT retransmit;
  - snapshots are skipped, never queued, when a client is backed up (§3.6).

### 3.3 Rates

| Loop | Rate | Notes |
|---|---|---|
| Server sim | **20 Hz** (50 ms fixed step) | As in DESIGN.md. Uses an accumulator on `performance.now()` with drift correction and logs overruns. |
| Snapshots to client | **20 Hz** by default; **10 Hz** per client when backed up or on a low-end client | Each snapshot carries `tick`. A 10 Hz client simply gets every other tick. |
| Vision recompute | 5 Hz (every 4 ticks) | Grid stamping; cheap. |
| Scoreboard / Glory | 1 Hz | Included in the snapshot when changed. |
| App-level ping | 1 Hz | Measures RTT, jitter and the clock offset. Browser WebSocket ping frames aren't visible to JS. |
| Client render | rAF (60+ Hz) | Interpolates squad positions. Soldiers are derived from formation slots. |

**Interpolation delay** starts at **100 ms** (two 20 Hz snapshots, as Valve does). It then adapts within
**75–250 ms**:
- target = snapshot interval + 2 × p95 jitter + 10 ms;
- the client playback clock eases toward the target by changing playback speed ±5% (Overwatch-style dilation),
  never by jumping. That follows AoE's finding that steady beats low.

If the buffer runs dry, the client holds the last position for up to 250 ms, then extrapolates along the last
velocity for at most 100 ms, then freezes. It never snaps backwards.

### 3.4 Latency hiding ("acknowledge now, act later")

- **Banner or stance:**
  1. Clicking draws the banner as a ghost straight away, plays the drum or horn "order heard" sound, and pulses the
     squad's outline.
  2. The client sends `CMD{seq}`. The server validates it, applies it on the next tick and replies
     `CMD_ACK{seq, tick}` within the same tick's flush.
  3. The ghost banner turns solid. The squads visibly turn about RTT/2 + 50 ms + the interpolation delay later,
     roughly 150–250 ms in normal conditions.
- **Muster:**
  1. Gold drops and the card cools down **optimistically** on the client.
  2. If the server sends `CMD_ACK{result=REJECTED}`, both roll back with a red flash.
  3. The warband appears from the authoritative snapshot.
- **Drum call** (rhythm under latency):
  1. The server starts a pattern with `DRUM_START{fightId, patternSeed, startTick}`.
  2. The client generates notes from the seed and judges hits on its own clock, which is converted to server ticks
     with the ping-derived offset. It shows hit feedback with zero latency.
  3. It batches `DRUM_HITS{fightId, [lane, beatIdx, offsetMs:i8]}` every 250 ms.
  4. The server checks plausibility: beats must exist, offsets must be within ±150 ms, and the cadence must be
     human. Fervour gain is capped per second, and the server applies it.

  A cheater can at best score "perfect", which is capped. They can't fake a fight they aren't hovering, because
  the server knows which fight their camera reported.

### 3.5 Message schema sketch

Messages are hand-rolled `DataView` codecs generated from one shared TS schema file (`shared/protocol.ts`). The
first byte is the opcode. Sizes use LEB128 varints. Integers are little-endian. There's a `PROTOCOL_VERSION`
handshake, and the server rejects a version mismatch with a "please refresh" message.

```
C→S
  HELLO        op, ver:u16, room:4×u8, token:16B|0, nameLen:u8, name
  CMD          op, seq:u16, kind:u8, payload
                 BANNER  n:varint, squadIds:varint[n], x:u16, y:u16, stance:u2
                 STANCE  n, squadIds[n], stance:u2
                 MUSTER  card:u8
                 UPGRADE track:u8
  DRUM_HITS    op, fightId:u16, n:u8, [lane:u2|beatIdx:u14, offsetMs:i8]×n
  CAMERA       op, cx:u16, cy:u16           (≤4 Hz; drives drum eligibility, not visibility)
  PING         op, clientMs:u32
  ACK          op, lastTick:u32             (pacing/RTT only, see note)

S→C
  WELCOME      op, ver, playerId:u8, token:16B, tickHz:u8, tick:u32, mapId:u8, seed:u32, phase:u8
  LOBBY        op, seats[20]{flags, nameLen, name, colour}, hostId
  SNAP_FULL    op, tick:u32, header, nSquads:varint, SquadFull×n, structures[], fogKnown[]
  SNAP_DELTA   op, tick:u32, header, removed:varint[], created:SquadFull[], updated:SquadDelta[], events[]
  CMD_ACK      op, seq:u16, result:u8, execTick:u32
  PONG         op, clientMs:u32, serverTick:u32, serverMsInTick:u8
  END          op, standings[]
  KICK         op, reason:u8

header      gold:varint, incomeRate:u8, cooldowns:bitmask, glory:varint (only if changed; flag bit)
SquadFull   id:u16, owner:u5, type:u3(+u1 ext), x:u16, y:u16 (¼-px units → 16,384 px span),
            facing:u3, state:u4 (idle/march/fight/brace/rout/…), count:u6, hp:u7, fervour:u4, stance:u2
            ≈ 12 B
SquadDelta  idDelta:varint (ids sorted ascending), mask:u8, then only flagged fields:
            dx:i8, dy:i8 (¼-px; escape to full x,y if |d|>127), facing, state, count, hp, fervour
            typical moving squad ≈ 4 B, moving+fighting ≈ 6 B
events      VOLLEY{fromSquad, toSquad|x,y, flightTicks}, DEATHS{squadId, k}, SPELL{…}, RAZE{keepId},
            SHRINE{id, owner}, DRUM_START{fightId, seed, startTick}
```

Notes:
- **The delta baseline is "the last state I sent this client", not "the last state they acked".** WebSocket is
  reliable and ordered, so every sent byte arrives in order. That removes Gaffer- or Quake-style ack baselines
  entirely. `ACK` is kept only for RTT and pacing. If a client reconnects, its baseline resets and it gets
  `SNAP_FULL`.
- **Which soldier dies is cosmetic and deterministic**: the client picks from `hash(squadId, count)`. Soldier
  positions come from formation slot + seeded jitter + interpolated squad transform, so they're never sent.
- Projectiles are events, not entities. The client animates the flight from `flightTicks`.
- Quantisation: ¼-px positions on a 16 px grid are far below the visible resolution of a 640×360 buffer. HP
  is 0–100 in 7 bits. Facing is 8 directions, which matches the sprite directions.

### 3.6 Bandwidth estimate (per client, downstream)

The map is assumed to be about 256×256 tiles (4,096 px). The figures don't change much with map size.

| Case | Visible squads | Changed per tick | Bytes per snapshot | At 20 Hz |
|---|---|---|---|---|
| Early game | 15–30 (own + neighbour) | ~60% | ~80 B + header 12 B | **~1.8 KB/s (15 kbps)** |
| Typical mid-game | ~80 | ~60% × 5 B | ~250 B + events ~40 B | **~6 KB/s (48 kbps)** |
| Late Blight brawl, everything visible | 300 | ~80% × 6 B | ~1.45 KB + events ~150 B | **~32 KB/s (256 kbps)** |
| Full snapshot on join or rejoin | 300 × 12 B + structures | — | ~4–5 KB once | — |

Transport overhead: about 6 B of WebSocket framing plus about 60–80 B of TLS, TCP and IP per frame. At 20 frames/s
that's about 1.5 KB/s, which is significant early in the match and negligible later. Upstream is under 0.5 KB/s:
commands come every 1.5–2 s with bursts of 3–4/s (AoE), plus drum batches at 4 Hz and pings at 1 Hz.

**Budget: a 64 kbps p95 target for typical play and a 300 kbps hard ceiling.** If the ceiling is hit, drop that
client to 10 Hz snapshots. That's still far below PA's 1 Mbit/player.

Server egress per room is 20 × ~6–32 KB/s, about 120–640 KB/s. A 15-minute match comes to about 0.1–0.6 GB,
which costs **about $0.005–0.03 per match** on Railway at $0.05/GB.

**Per-client backpressure:**
- Before each snapshot, check `getBufferedAmount()`, or treat a `send()` result of `-1` as "behind".
- If more than 64 KB is buffered (about 2 s of mid-game), skip this client's snapshot. Their next delta is still
  against the last *sent* state, so it remains valid.
- If more than 512 KB is buffered or the client is 10 s behind, close the socket with code 4002. The client
  reconnects and gets a full snapshot.
- The sim never waits for anyone.

### 3.7 Visibility model (fog of war = anti map hack)

- **Vision grid:** cells of 8×8 tiles (a 32×32 grid, 1,024 cells). Every 4 ticks, each player gets a bitset
  (`Uint32Array(32)`), stamped from precomputed disc masks per vision radius around each of their squads, their keep
  and their held shrines. Allies don't exist in a free-for-all, so there's no shared vision. 20 players × 128 B is
  trivial.
- **A squad is sent to P when** its owner is P, or its cell is in P's bitset, or it's within 2 tiles of a cell in
  the bitset. That 2-tile margin over-includes slightly, following Riot's lesson that popping is worse than
  leaking 2 tiles. Hysteresis: once visible, keep sending for 10 ticks (0.5 s) after leaving vision, then send a
  `removed`.
- **Always-public facts:**
  - keep and shrine ownership, walls, ruins and bandit camps, shown on the minimap as last-known;
  - Glory scoreboard totals;
  - the Blight edge;
  - "keep under attack" alerts, which carry no unit data.
- **Never sent while fogged:** enemy squads, gold and musters. A fogged enemy unit is drawn as a last-known ghost
  that fades out, as in PA.
- **Events follow the same filter**: P gets `VOLLEY` or `SPELL` only if the source or the target is visible to P.
- **Server-side assertion in dev builds:** each encoder checks that every squad it emits passes the filter, and
  the cheat-bot test (§3.10) checks it from outside.

### 3.8 Reconnect and rejoin flow

1. **WELCOME** issues a 128-bit random `token` bound to `{roomCode, seat}`. The client stores it in
   `sessionStorage` keyed by room code (and in `localStorage` as a fallback, so a new tab can resume).
2. **Liveness:**
   - The client sends a ping every 1 s.
   - The client reconnects if it gets no message for **2 s**, because snapshots normally arrive every 50 ms.
   - The server marks a seat "away" after 5 s of silence and closes the socket after 15 s.
   - Railway edge drops are documented in its forums, so treat drops as routine.
3. **Reconnect:**
   - Retry with exponential backoff and full jitter: 250 ms, 500 ms, 1 s, 2 s, then capped at 4 s. Jitter keeps
     20 clients from hammering the server after a mass edge drop.
   - Send `HELLO{room, token}` on reconnect.
4. **The server:**
   - checks the token;
   - if an old socket is still open, closes it with code 4001 ("superseded");
   - attaches the new socket to the seat and resets that client's delta baseline;
   - sends `WELCOME`, then `SNAP_FULL` of current vision, then normal deltas from the next tick.

   The client clears its interpolation buffer, snaps to the full snapshot and plays a short "rejoined" banner.
5. **While away**, the seat stays reserved **for the whole match**. The player's warbands keep obeying the last
   banner, and the keep keeps its default banner, so the game design already handles AFK players. Gold piles up.
6. **Lost token** (new device): the player rejoins by room code and name. The host can reassign an "away" seat to
   them from the scoreboard. Otherwise they join as a spectator.
7. **Server restart**: rooms live in memory, so a redeploy ends live matches. The client shows "Server updated —
   match ended" with the final standings, which come from a 10 s room checkpoint (see §3.9). Gate deploys on
   "0 running rooms", or set `RAILWAY_DEPLOYMENT_DRAINING_SECONDS` high and refuse new rooms after SIGTERM so
   existing matches finish. Note that Railway routes new connections, reconnects included, to the new deployment
   immediately.

### 3.9 Room lifecycle

```
CREATE → LOBBY → LOADING → COUNTDOWN → RUNNING → ENDED → (REMATCH→LOBBY | DISPOSED)
```

- **CREATE:** `POST /rooms` returns a 4-letter code from a 20-letter alphabet with no vowels and no I, O or L, so
  codes can't spell words or be misread. That gives 160,000 codes. The code maps to a room in the process's
  `Map<string, Room>`. The creator becomes the host.
- **LOBBY:** up to 20 seats join over `GET /ws?room=ABCD`. Players get colours, lobby chat goes through Bun
  pub/sub topic `room:ABCD`, and the host starts the match. A lobby with no activity for 10 minutes is disposed.
- **LOADING:** the server sends `mapId` and `seed`. Each client replies `LOADED`. The countdown starts once all
  have loaded or after 15 s, and late loaders join on a full snapshot.
- **COUNTDOWN:** 3 s.
- **RUNNING:** the 20 Hz loop runs.
  - Join-in-progress is allowed as spectator. Spectators see either one player's fog or, with a 30 s tape delay,
    everything, following PA's spectator delay.
  - Every 10 s the server writes a cheap checkpoint to memory and logs it: tick, Glory and the command-log offset.
  - If every seat is away for 120 s, the match ends.
- **ENDED:** results show for 60 s. A rematch returns to LOBBY with the same code and seats.
- **DISPOSED:** the room is freed once nobody has been connected for 60 s. The command log, seed and version are
  written to stdout or a log drain for replay.
- **Process model:** one Bun process holds every room, ticked from one scheduler. Measure the per-room tick cost
  at the 20-bot load test. If one core holds fewer rooms than needed, move to N `Worker`s with rooms sharded by
  hash of the code, still in one process.

### 3.10 Hosting choice

**Run on Railway: one service, one replica, one region chosen near the expected players** (EU West Amsterdam or
US East Virginia). It uses a Dockerfile and `bun run server`.

Reasons:
- WebSockets are documented as exempt from timeouts.
- Billing is per second of usage, and egress is $0.05/GB, which is cents per match.
- There's no cluster to run, and it matches DESIGN.md.
- A single replica avoids the routing problem entirely: there's no documented sticky routing, so with several
  replicas a room code's socket could land on the wrong one.
- One Bun process with Workers can scale vertically to a large share of 24 vCPU before replicas are needed.

Known risks and their mitigations:
1. Edge WebSocket drops (from forum reports): §3.8 makes reconnect routine and tested.
2. A redeploy kills live rooms: gate deploys and set the draining variable.
3. Only 4 regions: one room = one region anyway, so put the room where the host is once multi-region matters.
4. No UDP, so no WebTransport or WebRTC on Railway. That's acceptable.

**Escape hatch: Fly.io**, if outgrowing one box or needing more regions, UDP or WebTransport.
- Run a router app that maps room code to machine, then reply `fly-replay: instance=<id>` on the WebSocket upgrade.
- Egress costs $0.02/GB in NA/EU.
- The same Docker image works.

**Not chosen:**
- **Cloudflare Durable Objects:** the routing fits perfectly (one object per room), but a 20 Hz loop defeats
  hibernation, it means a different runtime from Bun, and it ties Warhost to Workers. Costs would be fine (about
  112 GB-s per 15-minute room, inside the 400k GB-s included).
- **Render:** I didn't research it in depth, and it has no advantage over Railway here.
- **Colyseus:** viable, but it does 20 per-view encodes anyway and adds a framework. Copy its patterns (seat
  reservation, `allowReconnection`) instead.
- **Nakama:** too heavy for one process.
- **geckos.io / WebRTC:** needs UDP ports.

### 3.11 Netcode test plan

1. **Codec unit tests:** run random-state round-trip property tests: `decode(encode(s)) == quantise(s)` and
   `apply(base, delta(base, next)) == next`, across thousands of random states. Also cover varint edge cases,
   the escape to full x,y when |d| > 127, and a version-mismatch rejection.
2. **Server determinism:**
   - Lint-ban `Math.random`, `Date.now` and `Math.sin/cos/tan/atan2/pow` in `server/sim/**`.
   - Use a seeded PRNG and table trig.
   - Hash the state every tick (FNV over typed arrays).
   - In CI, play a golden command log twice, and on each Bun version bump. Fail on the first divergent tick and
     dump both states.
   - Every match logs `{ver, seed, commands}`, so any bug report can be replayed.
3. **In-process link simulator:** a fake transport between bot clients and the room, with configurable
   one-way latency, jitter (normal and bursty), bandwidth and loss. Loss is modelled TCP-style: the segment
   arrives late by an RTO of about 200 ms plus RTT, and everything behind it waits. That makes head-of-line
   effects reproducible in fast unit tests.
   Assertions:
   - the interpolation buffer never underruns at 150 ms ± 30 ms jitter;
   - playback speed stays within ±5%;
   - no snap-backs.
4. **Real network emulation:**
   - **Toxiproxy** in front of the dev server (latency + jitter, bandwidth caps, `reset_peer` and `timeout`
     toxics for drop and reconnect).
   - **tc netem** in a Linux container for real 1%, 3% and 5% loss, including Gilbert-Elliott bursts and
     reordering. This is the only realistic head-of-line test.
   - The matrix runs RTT of 40, 150 and 300 ms against loss of 0, 1 and 3%.
5. **Bot load test:**
   - A headless Bun bot speaks the real protocol and issues commands at AoE's measured rates (one every 1.5–2 s,
     bursts of 3–4/s). It also drums, idles and reconnects.
   - Run 20 bots per room and ramp rooms until the tick p99 passes 25 ms (half the budget). Record rooms per core.
   - Metrics: tick p50/p99, encode µs per client, bytes/s per client (check against §3.6), `bufferedAmount`
     p99, GC pauses and RSS.
   - Run on a Railway staging service, not just a laptop.
6. **Chaos tests:**
   - Kill random sockets every few seconds.
   - Drop all 20 at once to make a reconnect storm.
   - Run a "slow reader" bot that pauses reads. The other 19 bots' snapshot cadence must not change, and the slow
     bot must be degraded to 10 Hz and then resynced.
   - Send SIGTERM mid-match.
   - Do a one-hour soak run with no memory growth.
7. **Fog or map-hack test:** a cheat-bot logs every squad ID it receives and checks each against an oracle built
   from the server's vision bitsets plus the 2-tile margin. Any leak fails CI. The server-side encoder assertion
   also stays on in staging.
8. **Drum timing:** using the link simulator at 300 ms RTT ± 50 ms, a scripted perfect drummer must score within
   5% of the 0 ms baseline. A scripted cheater (impossible cadence, or hits for a fight it isn't hovering) must be
   capped or rejected.
9. **Always-on net graph** (AoE's "metering is king"): a toggle overlay shows RTT, jitter, interpolation delay,
   kbps up and down, snapshot rate, skipped snapshots and reconnect count. The same numbers go to server logs per
   client every 10 s, so playtesters' bad sessions can be diagnosed afterwards.
10. **Remote playtests:** before calling it rock solid, hold at least one session with players on another continent
    and one on mobile tethering.
