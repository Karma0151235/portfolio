# Visitors on the plan, and the bell

Date: 2026-12-09. Decided with the user through a live mockup (`.superpowers/brainstorm/46583-1796781839/content/figures-and-floor.html`) and three rounds of replies.

## Intent

Two "living portfolio" additions to the home model, each turning something generic into something on-theme:

1. **Visitors.** The analytics idea "earlier visitors shown faintly" becomes architects' scale figures walking the model. Each figure is a real past visit and re-walks that visitor's route; hovering one says when they came. It makes the building feel inhabited and is honest data.
2. **The bell.** The idea "message the owner's phone" becomes a bell by the west door. A tap rings it and buzzes Stephen's phone through ntfy; an optional note follows.

Plus a small generalisation: the balance's "clicks" end becomes **sfx**, the level for every sound effect (click notes and the bell).

Success: a recruiter notices people in the building, hovers one, maybe drags one about, and rings the bell. Both read as part of the drawing, not as widgets bolted on.

## Goals

- Sparse, **large** ("drawn up", 3.4 model units tall) scale figures, drawn as in the mockup: 1px ultramarine lines like the building's edges, a faint tint, oval head, no face, slim eight-heads body, legs fading before the feet. Upright, turned to face the viewer.
- At most **6** figures: the 6 most recent recorded visits. Fewer visits, fewer figures. None is invented.
- Each figure **retraces its visitor's actual route**: in at the west door, through the rooms they opened in order (shortest path between them on the walking graph), pausing in each, out of the west door, then round again after a pause.
- **Arched openings** wherever a route crosses a wall, computed, not hand-placed.
- **Hover a figure**: a small label "visited Tue 8 Dec · 2:14 pm" in the viewer's own time zone, in the verger's pop-up style.
- **Drag a figure**: ragdoll. It hangs from the grabbed joint and swings; released, it falls, settles, gets up, walks to the nearest point on its route and carries on.
- **Bell**: a bell-cote at the west door on the model. Tap: it swings, rings (synthesised church bell at the sfx level), and notifies the phone at once ("Someone rang your bell", plus the page). Then an optional note card; sending it notifies again with the note and optional contact.
- **sfx**: the balance's right end is labelled sfx; click notes and the bell use it; the stored level carries over.

## Non-goals

- The worn floor (rejected after the mockup).
- Live presence / other visitors right now (rejected: low traffic).
- Bells or figures on room pages; this is the home model only.
- Any visitor identity: no IP, no user agent, no location is stored.

## Anti-goals (failure even if it works)

- Clutter or game-like feel; figures must stay a quiet second-look detail. No cartoon, no faces, no bright colour.
- Clicking a person or the bell opening a room by accident, or dragging a person turning the model.
- The figures revealing the hidden Repository.
- Phone spam: a bored visitor must not be able to buzz the phone dozens of times.
- Pop-ups that look different from the verger's.
- Recording Stephen's own visits, test runs or bots.

## Constraints

- Next.js 16.5 App Router (read `node_modules/next/dist/docs/` for route handlers before writing them); three.js 0.187; the site is static today, so the API routes are its first functions.
- Storage: **Upstash Redis via the Vercel Marketplace** (`npx vercel install upstash`, then `vercel env pull`). Must no-op cleanly without env vars (local dev, e2e, build).
- ntfy topic is a secret env var (`NTFY_TOPIC`), never in the client bundle or the repo.
- Tests must never play audio aloud (`--mute-audio`; OfflineAudioContext for sound tests). Ship each step: commit as Karma0151235, push to `main` and `build/portfolio`.
- `prefers-reduced-motion`: figures stand still at their current room instead of walking; the bell still rings but doesn't swing far; no ragdoll fling.
- Touch: tap a figure shows its label (no hover); long-press-drag drags it.

## Approaches considered

**Who the figures are.** (a) Real visits replaying their real routes (picked by the user): honest, and the hover date means something. (b) Real timestamps on random wanderers: livelier with few visits but the route is fiction. (c) Fully synthetic: rejected, the label would be a lie.

**Doorways.** (a) Computed: intersect every route edge with every wall edge, cut an arch there (picked: follows the plan if rooms or routes change). (b) Hand-placed list per room: simpler but goes stale.

**Ragdoll.** (a) A small hand-written Verlet simulation in the figure's upright plane (picked: ~150 lines, no dependency, exactly the joints we draw). (b) A physics library (cannon-es / rapier): 3D-correct but heavy for 6 stick figures and needs a wasm/bundle cost.

**Notifications.** ntfy (picked by the user; already installed on their phone). Pushover rejected (paid).

## Design

### Recording visits

- A client recorder mounted once in the root layout. On first load of a session it makes a random visit id (sessionStorage) and POSTs `{ id }` to `/api/visits`; on each route change whose first segment is a room (`experience`, `projects`, `education`, `contact`, `treasury`, `song-school`, `tracing-floor`; the Repository is recorded but never walked) it POSTs `{ id, room }`. Consecutive repeats are collapsed.
- Not recorded: `navigator.webdriver`, bot user agents, and a browser marked as the owner's (visiting `/?me` sets `localStorage pf.me = 1`; `/?me=0` clears it).
- Server (`src/app/api/visits/route.ts`): validates the room against a fixed list; stores `visit:<id>` = `{ t, rooms[] }` (first-seen time, up to 12 rooms) with a 90-day expiry, and keeps a capped list of the latest 50 ids. Rate-limited per id. GET returns the latest 6 as `{ t, rooms }[]`, cached briefly (e.g. 60 s).
- Home fetches GET once on load. No env vars → GET returns `[]` and POST is a no-op.

### The walking graph and routes

- `src/home/walk.ts`: named nodes in plan units (west door outside and inside, room centres, nave and crossing points, aisle points), edges between them; `roomNode(roomId)`; `route(rooms)` = door → each room's node in order (shortest path between consecutive ones, Repository skipped) → door. Pure, unit-tested.
- Figures walk ~1.2 units/s, pause 2–5 s in each room, 4–10 s outside between laps, and fade in/out at the door.

### Arches

- `archOpenings()`: for each graph edge × each wall edge (room outlines, aisle/context walls), the crossing point becomes an opening ~3.2 units wide, ~5.5 high (lower walls: capped at 70% of wall height), with a semicircular head.
- Walls with openings are built from pieces instead of one extruded outline: solid runs between openings, plus over each opening a lintel piece (a wall-thick extrusion of "rectangle minus semicircle"). The apse and octagon have no crossings; they keep the current extrusion. Edges via `EdgesGeometry` as now, so arches are inked like the rest.
- Pieces sit in the room's group, so hover-lift and the build-up spring still apply.

### Figures

- `src/home/figures.ts`: `pose(phase, kind)` (walk/stand/point polylines, as in the mockup), `figureMesh()` (LineSegments with RGBA vertex colours + tint mesh), `setPose()`. Ragdoll state lives beside it.
- Large size: 3.4 units. Opacity 0.6 lines, 0.07 tint. Turned to face the camera azimuth each frame.
- Figures only appear in model mode: they build in with the context after the intro, and hide while flying into or out of a room.
- Picking: a slightly fat invisible box per figure on the raycast list, checked **before** rooms; when a figure is under the pointer the cursor is `grab`, rooms don't lift, and clicks don't enter.

### Ragdoll

- Joints: head, neck, hip, two elbows, two hands, two knees, two feet (11 points); sticks between them as drawn; Verlet with 8 constraint iterations, gravity, light damping, floor at y = 0.
- Grab: the nearest joint to the pointer is pinned to the pointer's point on a vertical plane through the figure facing the camera. The model's idle spin pauses while a figure is held.
- Release: gravity takes over (with the release velocity), it lands and settles; after ~0.6 s still it blends back to the standing pose over 0.5 s, then walks the straight line to the nearest point on its route (through the nearest doorway if needed, via the graph) and resumes.
- Dropped outside the building: it walks to the west door and resumes from there.

### Hover label

- A small white card in the verger style (1px ink border at 22%, 12px radius, soft shadow, mono eyebrow): eyebrow "VISITOR", line "Tue 8 Dec · 2:14 pm" (viewer's locale and time zone; "today" / "yesterday" when it applies), and a quiet third line with the route as room names ("Experience → Projects → Contact"). Positioned above the figure's head, follows it, fades in 150 ms.

### The bell

- **Model**: a bell-cote just outside the west door (two thin card piers, a small gable, a bell made by a lathed profile), card + ink like the rest; part of the context group so it builds in with the model.
- **Tap**: the bell swings (damped pendulum), clapper strikes, sound plays, and POST `/api/bell` `{ page }`. It is a picking target above rooms and figures.
- **Sound**: additive church-bell partials (hum 0.5, prime 1, tierce 1.2, quint 1.5, nominal 2, with slight inharmonic detune), long exponential decays, the shared room reverb, at the **sfx** level; silent if sound is off.
- **Card** (verger style, anchored near the bell on wide screens, bottom sheet on narrow): eyebrow "THE BELL", text "Rung. Stephen's phone just buzzed." then an optional note field ("Add a note, and your email if you'd like a reply") and a small ink "send" button; × closes. Sending shows "Sent." and closes after a moment.
- **Server** (`/api/bell`): POST `{ page }` → ntfy `Title: Someone rang your bell`, body "From the <page>." POST `{ note, contact? }` → ntfy with the note. Limits: one ring per visitor per 2 minutes (keyed by a salted hash of IP, expiring), one note per ring, note ≤ 500 chars, a global cap of 30 notifications a day. Notes have their own limit (one per visitor per 2 minutes). Over the ring limit the bell still rings on screen and the card says just "Rung." (honest: no buzz claimed) and still offers the note. The daily cap resets at midnight UTC (builder's call).
- No env vars: the bell still rings; the card says the message couldn't be sent.

### sfx

- `levels.clicks` → `levels.sfx` (and the `clicks` export → `sfx`), storage key unchanged (`pf.clicks`) so settings carry over. Balance label "sfx", aria label "Sound effects volume". Tracing Floor copy and sketch brief updated to say sound effects. The bell reads the same level.

## Left to the builder

- Exact node coordinates and arch sizes (tune on the real model).
- Bell-cote proportions and the bell's partial levels (tune by ear with a rendered WAV, not live playback).
- Verlet stiffness and damping.

## Build order (each shipped on its own)

1. sfx rename.
2. Walking graph + arches (no figures yet; visible change: archways).
3. Figures with placeholder visits locally → real visits (Redis provisioned, recorder, API) + hover label.
4. Ragdoll.
5. Bell (ntfy topic set, API, model, sound, card).
