# Visitors on the plan, and the bell: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Real past visitors walk the home model as architects' scale figures (hover for when, drag as ragdolls), arched doorways let them through, a bell by the west door buzzes Stephen's phone, and the "clicks" level becomes "sfx".

**Architecture:** Pure modules for geometry and simulation (`walk.ts`, `arches.ts`, `figures.ts`, `ragdoll.ts`, `bell.ts`) unit-tested with vitest; `Model.tsx` wires them into the existing three.js scene and pointer handling. Two Next route handlers (`/api/visits`, `/api/bell`) over Upstash Redis and ntfy, both no-ops without env vars. Pop-ups are React components styled like the verger.

**Tech Stack:** Next.js 16.5 App Router (route handlers: read `node_modules/next/dist/docs/app/getting-started/route-handlers.md` and `.../file-conventions/route.md` first), React 19, three 0.187, `@upstash/redis`, vitest + jsdom, Playwright (muted).

**Spec:** `docs/superpowers/specs/2026-12-09-visitors-and-bell-design.md`

## Global Constraints

- Figures: 3.4 model units tall, at most 6, line opacity 0.6, tint 0.07, ink `#1F3FBF`; no faces; turned to the camera azimuth.
- Repository is recorded but never walked.
- Visits store only `{ t, rooms[] }` (first-seen ms, ≤ 12 rooms), 90-day expiry, latest 50 ids kept; GET returns latest 6.
- Not recorded: `navigator.webdriver`, bot UAs, `localStorage pf.me = '1'` (set by `/?me`, cleared by `/?me=0`).
- Bell limits: 1 ring / visitor / 2 min, 1 note / visitor / 2 min, note ≤ 500 chars, 30 notifications / UTC day. Visitor key = salted SHA-256 of IP.
- ntfy: `POST https://ntfy.sh/$NTFY_TOPIC`, header `Title: Someone rang your bell`, body `From the <page>.`; never in the client bundle.
- Without `UPSTASH_REDIS_REST_URL`/`_TOKEN`: GET visits → `[]`, POST → 204, bell rings on screen and the card says the message couldn't be sent.
- sfx: storage key stays `pf.clicks`; label `sfx`; aria `Sound effects volume`.
- Pop-ups use the verger's card language (white, 1px ink border at 22%, 12px radius, `0 14px 36px rgba(14,26,51,.08)`, mono 10.5px uppercase eyebrow, `rise` animation, reduced-motion respected).
- Never play audio aloud in tests; render bell audio with OfflineAudioContext. Ship each task: lint, `vitest run`, `next build`, muted `playwright test`, commit as Karma0151235, push `main` + `build/portfolio` over HTTPS with gh credentials, wait for Vercel success.

## Review Focus

1. No visits yet, or the API failing/slow → home renders with no figures and no console errors; figures appear when data arrives.
2. A visit whose rooms are empty or only `repository` → figure walks in to the nave, pauses, leaves; never enters the Repository.
3. Pointer over a figure (or the bell) that is in front of a room → the figure/bell wins: no room lift, a click never enters a room, a drag never turns the model.
4. A visitor tapping the bell ten times fast → exactly one notification; every tap still rings on screen; the card never claims a buzz that didn't happen.
5. Narrow touch screen → tap a figure shows its label (tap elsewhere hides it), long-press drags; the bell card is a bottom sheet that doesn't cover the bell.

---

### Task 1: sfx

**Files:**
- Modify: `src/ui/sound.ts` (levels.clicks → levels.sfx, `set({ sfx })`, export `clicks` → `sfx`), `src/ui/Balance.tsx` (label `sfx`, aria `Sound effects volume`, part name `'sfx'`), `src/content/tracing.ts:39,46` (say "sound effects"), `src/sketch/builders/site.ts` comments/keys, every importer of `clicks`
- Test: `src/ui/sound.test.ts`, `src/ui/Ambient.test.tsx`, `src/songschool/songschool.test.tsx`, `e2e/smoke.spec.ts:171-180`

**Interfaces:** Produces `sfx.level(): number`, `sfx.set(v)`, `sfx.subscribe(l)`, `levels.sfx()`, `levels.set({ music?, sfx? })`, `toBalance(music, sfx)`, `fromBalance(...) → { music, sfx }`.

- [ ] **Step 1:** Update tests to the new names, plus `it('keeps the stored click level as the sfx level')`: `localStorage.setItem('pf.clicks', '0.55')` → `expect(levels.sfx()).toBe(0.55)`. E2E: slider name `'Sound effects volume'`, label text `sfx 30%`.
- [ ] **Step 2:** `npx vitest run src/ui` → FAIL (no `sfx`).
- [ ] **Step 3:** Rename in source; key unchanged.
- [ ] **Step 4:** `pnpm lint && npx vitest run && npx tsc --noEmit` → all pass; `grep -rn "clicks" src` shows only the storage key `CLICKS_KEY` and unrelated words.
- [ ] **Step 5:** Ship (see Global Constraints). Commit: `feat: the balance's right end is sfx, the level for every sound effect`.

### Task 2: Walking graph and arched doorways

**Files:**
- Create: `src/home/walk.ts`, `src/home/walk.test.ts`, `src/home/arches.ts`, `src/home/arches.test.ts`
- Modify: `src/home/Model.tsx:150-180` (walls with openings built from pieces)

**Interfaces:**
- Produces (walk.ts): `type NodeId = string`; `NODES: Record<NodeId, [number, number]>` (plan units, starting from the mockup's nodes; `out` = [-6, 38], `door` = [1, 38]); `EDGES: [NodeId, NodeId][]`; `ROOM_NODE: Record<RoomId, NodeId | null>` (`repository: null`); `route(rooms: RoomId[]): NodeId[]` (out → door → … → door → out, shortest paths via BFS on edge length, Repository and unknown rooms dropped, consecutive duplicates collapsed); `nearestOnRoute(path: NodeId[], p: [number, number]): { seg: number; t: number }`.
- Produces (arches.ts): `type Opening = { wall: [[number, number], [number, number]]; at: number; width: number; height: number }`; `openings(walls: WallEdge[], edges: [[number, number],[number, number]][]): Opening[]`; `wallPieces(edge, thickness, h, openings): BufferGeometry[]` (solid runs + a lintel per opening: extrusion of rectangle-minus-semicircle, ~3.2 wide, head at min(5.5, 0.7·h)).

- [ ] **Step 1:** Tests: `route(['experience','contact'])` starts `['out','door']`, ends `['door','out']`, contains `ROOM_NODE.experience` before `ROOM_NODE.contact`; `route(['repository'])` equals `route([])` and never contains a repository node; `route([])` reaches the nave and returns. `openings` on the real plan: one opening on Contact's west wall at plan y≈38; every graph edge that crosses a room/context wall yields exactly one opening on that wall; no opening on the apse or octagon. `wallPieces` with one opening returns 3 geometries whose x-extent leaves a gap of the opening width.
- [ ] **Step 2:** `npx vitest run src/home` → FAIL.
- [ ] **Step 3:** Implement both modules; wire `wallPieces` into Model for rect rooms and `CONTEXT_WALLS` with openings (keep existing extrusion for apse/oct and opening-free walls); edges via `EdgesGeometry(g, 30)` as now.
- [ ] **Step 4:** Tests pass; screenshot the home (muted headless Chrome, `.superpowers/shot-live.mjs` against `pnpm start`) and check arches read at the west door and nave.
- [ ] **Step 5:** Ship. Commit: `feat: arched doorways wherever a route through the building crosses a wall`.

### Task 3: Visits: storage, API, recorder

**Files:**
- Provision: `npx vercel install upstash` (free plan; name `portfolio-redis`), then `npx vercel env pull .env.local --yes`; `pnpm add @upstash/redis`
- Create: `src/server/redis.ts` (lazy `redis(): Redis | null`), `src/app/api/visits/route.ts`, `src/visits/visits.ts` (shared types + validation), `src/visits/visits.test.ts`, `src/visits/Recorder.tsx`
- Modify: `src/app/layout.tsx` (mount `<Recorder />`)

**Interfaces:**
- Produces: `type Visit = { t: number; rooms: RoomId[] }`; `roomFromPath(path: string): RoomId | null` (first segment → room; `/` and unknown → null); `isBot(ua: string): boolean`; `appendRoom(v: Visit, r: RoomId): Visit` (collapse repeats, cap 12); `GET /api/visits → Visit[]` (≤ 6, newest first, `Cache-Control: s-maxage=60`); `POST /api/visits { id: string(16–40 url-safe), room?: RoomId } → 204`.

- [ ] **Step 1:** Tests for `roomFromPath('/projects/finintel') === 'projects'`, `roomFromPath('/') === null`, `roomFromPath('/drawings') === null`; `isBot('Googlebot/2.1')`; `appendRoom` collapse + cap; route handler with `redis()` mocked null → GET `[]`, POST 204; with a fake redis → POST bad room → 400, POST creates `visit:<id>` with `t` and appends; GET returns newest 6.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement. Recorder: client component; `?me`/`?me=0` handling; skips when `pf.me`, `navigator.webdriver` or bot UA; id in sessionStorage; POST on mount and on each `usePathname` change with a room; `keepalive: true`.
- [ ] **Step 4:** Tests pass; `pnpm build` passes with and without `.env.local`; e2e still green (recorder skips under webdriver).
- [ ] **Step 5:** Commit (ships with Task 4).

### Task 4: Figures and the hover label

**Files:**
- Create: `src/home/figures.ts`, `src/home/figures.test.ts`, `src/home/VisitorLabel.tsx`, `src/home/visitor.module.css`
- Modify: `src/home/Model.tsx` (figures in the pivot, picking before rooms, label position each frame), `src/home/Home.tsx` (fetch `/api/visits`, pass to Model)

**Interfaces:**
- Consumes: `route`, `NODES`, `nearestOnRoute` (Task 2); `Visit` (Task 3).
- Produces: `pose(phase: number, kind: 'walk' | 'stand' | 'point'): Pose` (`{ head, torso, arms, legs }` polylines in a 64×160 box, feet at y=150); `figureMesh(): Group`; `setPose(g, pose: Pose, H: number, alpha: number)`; `class Walker { constructor(visit: Visit, rng?: () => number); update(dt: number): void; position: [number, number]; phase: number; state: 'walking' | 'paused' | 'outside' | 'held' | 'falling' | 'rising'; alpha: number }`; `formatVisit(t: number, now: number, locale?: string, tz?: string): string` ("Tue 8 Dec · 2:14 pm", "today · 2:14 pm", "yesterday · 9:03 am").
- Model prop: `visitors: Visit[]`; label via a ref'd `<VisitorLabel visit route>` positioned like room labels.

- [ ] **Step 1:** Tests: `pose(0.25,'walk').legs` feet differ in x (stride), `pose(0,'stand')` feet symmetric; `Walker` over 600 simulated seconds visits each route node in order, pauses 2–5 s at room nodes, alpha 0 outside, never at a repository node; `formatVisit` today/yesterday/date cases in `Asia/Kuala_Lumpur` and `en-GB`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement (pose/mesh code from the mockup's `pose`/`figureMesh`/`setPose`). Model: one figure per visit, hidden unless `mode === 'model'`; invisible pick box per figure checked before rooms; while a figure is hovered: no room hover, cursor `grab`, label shown; touch tap toggles label. Reduced motion: Walker frozen at its first room node, standing.
- [ ] **Step 4:** Tests pass; muted headless screenshot with two fake visits injected (`window.__visits` in dev only) shows figures and a hover label; e2e: home has no figures with `[]` and no console errors.
- [ ] **Step 5:** Ship Tasks 3+4. Commit: `feat: past visitors walk the plan, retracing their routes; hover one to see when they came`.

### Task 5: Ragdoll

**Files:**
- Create: `src/home/ragdoll.ts`, `src/home/ragdoll.test.ts`
- Modify: `src/home/figures.ts` (Walker states `held`/`falling`/`rising`, rejoin route), `src/home/Model.tsx` (grab/drag/release on figures; idle spin paused while held)

**Interfaces:**
- Produces: `type Joint = 'head'|'neck'|'hip'|'elbowL'|'elbowR'|'handL'|'handR'|'kneeL'|'kneeR'|'footL'|'footR'`; `class Ragdoll { static fromPose(p: Pose, H: number): Ragdoll; pin(j: Joint, at: [number, number] | null): void; step(dt: number): void; settled(): boolean; toPose(): Pose; nearest(p: [number, number]): Joint }` (2D in the figure's upright plane; y up; floor y = 0; Verlet, 8 iterations, gravity 30 units/s², damping 0.98).

- [ ] **Step 1:** Tests: pinned by head and moved sideways, the feet trail behind then hang below within 2 s; released at height 6, lowest joint reaches y≥0 (never below) and `settled()` within 3 s; all stick lengths within 5% after 1000 steps.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement; Walker: `grab()` → held (ragdoll from current pose), `release(v)` → falling → when settled 0.6 s → rising (blend 0.5 s to stand) → walks to `nearestOnRoute` (outside the building: to `door`) → resumes. Model: pointerdown on a figure grabs (no rotation), move maps pointer to a vertical camera-facing plane through the figure; touch needs a 300 ms long-press.
- [ ] **Step 4:** Tests pass; manual check in headless with scripted pointer drag (screenshot mid-drag and after landing).
- [ ] **Step 5:** Ship. Commit: `feat: visitors can be picked up and dropped; they get up and walk back to their route`.

### Task 6: The bell

**Files:**
- Provision: generate topic `pf-bell-<24 random url-safe chars>`; `npx vercel env add NTFY_TOPIC production` and preview; same for `BELL_SALT`; give the topic to the user to subscribe.
- Create: `src/bell/bell.ts` (limits, message text; pure), `src/bell/bell.test.ts`, `src/app/api/bell/route.ts`, `src/bell/BellCard.tsx`, `src/bell/bell.module.css`, `src/home/belfry.ts` (bell-cote geometry + pendulum)
- Modify: `src/ui/sound.ts` (`sound.bell()` additive partials 0.5/1/1.2/1.5/2 with slight detune, long decays, at `sfx.level()`), `src/home/Model.tsx` (belfry in the context group by the west door, picking above figures and rooms), `src/home/Home.tsx` (card)

**Interfaces:**
- Produces: `POST /api/bell { kind: 'ring', page: string } | { kind: 'note', note: string, contact?: string }` → `{ sent: boolean, reason?: 'limited' | 'unavailable' }`; `ringMessage(page): { title, body }`; `noteMessage(note, contact?)`; `class Pendulum { strike(): void; step(dt): void; angle: number }`; `sound.bell(): void`.

- [ ] **Step 1:** Tests: limits with a fake redis (2nd ring within 2 min → `limited`, 31st notification in a UTC day → `limited`, note > 500 chars → 400, note limit separate from ring limit); no env → `unavailable` and no fetch; ntfy request has `Title` header and body `From the home page.`; `sound.bell()` rendered in OfflineAudioContext: non-silent, decays to < 1% by 8 s, silent when sfx level is 0; `Pendulum` after `strike()` swings and returns within 0.5° by 6 s.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement. Card copy: eyebrow `THE BELL`; sent → "Rung. Stephen's phone just buzzed."; limited → "Rung."; unavailable → "Rung, but the message couldn't be sent."; note placeholder "Add a note, and your email if you'd like a reply"; button `send`; after send "Sent." then closes after 1.6 s. Wide screens: anchored near the bell; ≤ 640 px: bottom sheet. Reduced motion: the bell swings at a quarter of the angle.
- [ ] **Step 4:** Tests pass; one real ring from production after deploy (user confirms the buzz).
- [ ] **Step 5:** Ship. Commit: `feat: a bell at the west door: ring it and Stephen's phone buzzes`.
