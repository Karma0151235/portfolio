# Portfolio Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and deploy Stephen Tee's architectural-storytelling portfolio: a card-model home that is the site map, flow-map rooms, 3D-sketch story pages, Foundations, Repository and Contact.

**Architecture:** Next.js App Router with static generation. All content lives in typed TS modules under `src/content`. One shared three.js renderer draws every sketch figure on a page through scissor viewports. The home model is a client-only three.js scene that hands off to real routes. Story figures are built from a small vocabulary of parametric scene builders, so a story is data plus figure specs.

**Tech Stack:** Next.js 15 (App Router, TS), React 19, three.js 0.170, motion, @next/mdx, Vitest + Testing Library, Playwright (smoke), pnpm, Vercel.

**Spec:** `docs/superpowers/specs/2026-12-07-portfolio-design.md`

## Global Constraints
- Colours: paper `#FAFAF7` (home `#F7F8FA`), ink `#1F3FBF`, text `#0E1A33`, mute `#4A5570`, vermilion `#B4361C` (outcomes only), room floor `#EDF0F8`.
- Fonts: Inter (300/400/500) and JetBrains Mono, via `next/font`. No serif anywhere.
- Easing: UI `cubic-bezier(.23,1,.32,1)`; page/clip `cubic-bezier(.77,0,.175,1)`. Durations 150/200/300ms; press `scale(.97)`.
- Story steps are labelled only "1", "2", "3". Never print "Situation", "Complication" or "Resolution".
- Never print "product manager" in copy.
- Sound is off by default; the toggle is persisted in `localStorage` key `pf.sound`.
- Every 3D interaction has a plain `<a href>` equivalent.
- `prefers-reduced-motion`: no camera flight, figures render final state, fades only.
- DPR ≤ 2. Rendering pauses when offscreen or the tab is hidden. Iframes load only on click.
- GitHub account: only `Karma0151235`.

## Review Focus
1. **Deep link or refresh on `/work/finintel`.** The page must render fully without having passed through the home model. Covered by the Task 12 smoke test.
2. **WebGL unavailable.** Home shows the SVG plan with working links; story pages show the copy and callouts, with figures replaced by a caption box. Task 9 test plus Task 4 `hasWebGL()` guard.
3. **Reduced motion.** Figures render at progress 1, and home links navigate without the flight. Covered by Task 4 and Task 9 tests.
4. **Narrow mobile (375px).** Story rows stack with the figure above the copy, the flow map scrolls horizontally inside its box, and the model fits. Task 12 smoke at 375×812.
5. **Rapid repeated clicks on the home model during the flight.** Must enter exactly one room, with no double navigation. Task 9 test on `useRoomFlight` state guard.

---

### Task 1: Scaffold, tokens, layout shell

**Files:**
- Create: `package.json`, `next.config.mjs`, `tsconfig.json`, `vitest.config.ts`, `vitest.setup.ts`
- Create: `src/app/layout.tsx`, `src/app/globals.css`, `src/app/not-found.tsx`
- Create: `src/styles/tokens.ts`
- Test: `src/styles/tokens.test.ts`

**Interfaces:**
- Produces: `tokens` = `{ color: { paper, paperHome, ink, text, mute, red, floor }, ease: { ui, page }, dur: { fast:150, base:200, slow:300 } }`. CSS variables `--paper --ink --text --mute --red --floor --ease-ui --ease-page`. Root layout exports `metadata` (title "Stephen Tee", description is the headline).

- [ ] Step 1: Scaffold with `pnpm create next-app@latest . --ts --app --src-dir --no-tailwind --eslint --import-alias "@/*"`. Add `three @types/three motion @next/mdx @mdx-js/react`, plus dev deps `vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom @playwright/test`.
- [ ] Step 2: Write test `tokens.test.ts`: `expect(tokens.color.red).toBe('#B4361C')`, `expect(tokens.color.ink).toBe('#1F3FBF')`, and `expect(globalsCss).toContain('--red: #B4361C')` (read the file with fs).
- [ ] Step 3: Run `pnpm vitest run src/styles` → FAIL.
- [ ] Step 4: Implement tokens and `globals.css`. Use `next/font` for Inter and JetBrains_Mono as `--font-sans` and `--font-mono`. Add a skip link in the layout.
- [ ] Step 5: Run `pnpm vitest run src/styles` → PASS. `pnpm build` → succeeds.
- [ ] Step 6: Commit `chore: scaffold next app with design tokens`.

### Task 2: Content model and data

**Files:**
- Create: `src/content/types.ts`, `src/content/experience.ts`, `src/content/work.ts`, `src/content/education.ts`, `src/content/repository.ts`, `src/content/recognition.ts`, `src/content/site.ts`, `src/content/index.ts`
- Test: `src/content/content.test.ts`

**Interfaces:**
- Produces (types):
  - `Story = { slug, kind:'experience'|'work', index:string, title, org, dates?, event?, lede:{text:string, highlight:string}, steps:[Step,Step,Step], outcomes:Outcome[], flow:{category:string, outcome:string}, media?:Media, system?:string[], status?:'live'|'playable'|'prototype'|'award' }`
  - `Step = { heading, body /* may contain **bold** and ==red== marks */, figure: FigureSpec }`
  - `FigureSpec = { builder: BuilderName, params: Record<string,unknown>, labels: LabelSpec[], caption }`
  - `LabelSpec = { anchor:[number,number,number], value, caption, red?:boolean, side:'left'|'right', dy?:number, showAt?:number }`
  - `Outcome = { value:number|string, prefix?, suffix?, from?:number, caption }`
  - `Media = { live?, video?, post?, repo? }`
- Produces (data): `experience: Story[]` (junzo, ambank, axium), `work: Story[]` (finintel, aegis, terang, minto, maustudy, mst), `education: Stratum[]`, `repository: { essays: Essay[], products: RepoItem[] }`, `recognition: Award[]`, `site` (headline "From the business case to the build.", sub "Strategy, product and AI · Kuala Lumpur", links, `email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? null`).
- `BuilderName` is the union exported from Task 5 (declare it here as a string-literal type and re-export it from Task 5).

- [ ] Step 1: Write tests:
  - Slugs are unique across experience + work.
  - Every story has exactly 3 steps.
  - No story text matches `/situation|complication|resolution|product manager/i`.
  - Every `outcomes.length` is between 3 and 4.
  - Every `media.live|repo` starts with `https://`.
  - Every `figure.builder` is in `BUILDERS` (import from `@/sketch/builders`; until Task 5 the test uses the local union list).
- [ ] Step 2: Run → FAIL.
- [ ] Step 3: Fill the data from the spec §5.3, §6, §7 and the resume. AmBank copy is taken from mockup `experience-v3.html`; Work facts come from mockup `work-room.html`. Facts only, with no invented numbers.
- [ ] Step 4: Run → PASS. Commit `feat: typed content for all stories`.

### Task 3: UI primitives

**Files:**
- Create: `src/ui/Eyebrow.tsx`, `src/ui/RichText.tsx`, `src/ui/Outcomes.tsx`, `src/ui/BackLink.tsx`, `src/ui/useReducedMotion.ts`, `src/ui/sound.ts`, `src/ui/SoundToggle.tsx`
- Test: `src/ui/ui.test.tsx`

**Interfaces:**
- Produces:
  - `<RichText text>` renders `**x**` as `<b>` and `==x==` as `<span class="red">`.
  - `<Outcomes items:Outcome[]>` counts up once on intersect; reduced motion shows final values.
  - `useReducedMotion(): boolean`
  - `sound = { enabled():boolean, set(on:boolean):void, roomTone(roomSize:'small'|'medium'|'large'):void }`: Web Audio, a sine plus partials into a `ConvolverNode` with a generated impulse whose decay is 0.6s/1.6s/3.2s, volume 0.25, and no-op when disabled.
  - `<SoundToggle>` button labelled "sound: off" / "sound: on" with `aria-pressed`.

- [ ] Step 1: Tests:
  - RichText output contains `<b>90+ artefacts</b>` and `class="red"`.
  - `sound.enabled()` is false by default; `sound.set(true)` writes `localStorage['pf.sound']==='1'`.
  - Outcomes with a mocked reduced-motion hook renders `~60%` immediately.
- [ ] Step 2: FAIL → implement → PASS. Commit `feat: ui primitives and opt-in sound`.

### Task 4: Sketch renderer core

**Files:**
- Create: `src/sketch/sketchEdges.ts`, `src/sketch/sketchBox.ts`, `src/sketch/SketchStage.tsx`, `src/sketch/Figure.tsx`, `src/sketch/useScrollProgress.ts`, `src/sketch/hasWebGL.ts`, `src/sketch/rng.ts`
- Test: `src/sketch/sketch.test.ts`

**Interfaces:**
- Produces:
  - `rng(seed:number): () => number`, deterministic.
  - `sketchEdges(geo:BufferGeometry, scale:number, rand:()=>number): [BufferGeometry, BufferGeometry]`: overshoot each edge by `min(0.18·len, (0.05+0.14·r)·scale)` at both ends; the second stroke is jittered by ±0.0175·scale.
  - `sketchBox(w,h,d,{red?,material?,rand}) : Group` (anchored at the bottom; thin parts with any dimension < 0.1 get a single light stroke).
  - `<SketchStage>`: a context provider owning one fixed full-viewport canvas and renderer, registering figures and drawing each with scissor in a rAF loop. It pauses when `document.hidden` or no figure is visible.
  - `<Figure spec:FigureSpec seed:number>` registers a scene built by `BUILDERS[spec.builder]`, computes `progress = clamp((H - top)/(0.45H + 0.45h))` (forced to 1 under reduced motion), and renders the callout chips plus an SVG leader layer (from mockup v3: chip on a paper background, leader line to a dot). It renders the caption `FIG. n · caption` and, without WebGL, a static caption box with the labels listed.
  - `hasWebGL(): boolean`
- Port the logic from `.superpowers/brainstorm/*/content/experience-v3.html`.

- [ ] Step 1: Tests:
  - `rng(7)` returns the same 3 numbers twice.
  - `sketchEdges` on a unit box returns 2 geometries with 12 segments each, every segment in the first is longer than or equal to its source edge, and none exceeds 1.36× the source.
  - `progress(...)` is pure (export it as `computeProgress(top, height, H)`): `computeProgress(H, 500, 800)` = 0, `computeProgress(-1000,500,800)` = 1.
- [ ] Step 2: FAIL → implement → PASS. Commit `feat: shared sketch renderer and figure component`.

### Task 5: Figure builders (the vocabulary)

**Files:**
- Create: `src/sketch/builders/index.ts`, `city.ts`, `stack.ts`, `spineGate.ts`, `towers.ts`, `pipeline.ts`, `crowd.ts`, `scatter.ts`, `platform.ts`, `bridge.ts`, `gap.ts`
- Test: `src/sketch/builders/builders.test.ts`

**Interfaces:**
- Produces:
  - `type Builder = (root: Group, params: any, rand: ()=>number) => { update(p:number, t:number):void; anchors?:Record<string,Vector3> }`
  - `BUILDERS: Record<BuilderName, Builder>`
  - `BuilderName = 'city'|'stack'|'spineGate'|'towers'|'pipeline'|'crowd'|'scatter'|'platform'|'bridge'|'gap'`
- Semantics:
  - **city:** `{count, flagships}`: blocks rising.
  - **stack:** `{sheets, ring}`: leaning swaying tower plus a ring of small blocks.
  - **spineGate:** `{keep, drop}`: sheets align into a spine, XL gate, flow through.
  - **towers:** `{count, siloed:boolean}`.
  - **pipeline:** `{stations:string[]}`: boxes plus a moving block along a path.
  - **crowd:** `{count, grouped:boolean}`: people as small columns.
  - **scatter:** `{count}` → orderly grid as p goes 0→1.
  - **platform:** `{tiers}`: one structure rising with crowd entering.
  - **bridge:** `{spans}`: aqueduct arches connecting towers.
  - **gap:** `{from,to}`: two buildings with a measured gap that closes.

- [ ] Step 1: Test that each builder, run on an empty `Group` with `rng(1)`, adds ≥1 child, `update(0,0)` and `update(1,5)` don't throw, and `update(1)` leaves every mesh scale.y > 0.5 (built state).
- [ ] Step 2: FAIL → implement each (city, stack and spineGate ported from mockup v3) → PASS. Commit `feat: parametric sketch figure builders`.

### Task 6: Story page template and routes

**Files:**
- Create: `src/story/StoryPage.tsx`, `src/story/StoryStep.tsx`, `src/story/StoryNav.tsx`, `src/story/story.module.css`
- Create: `src/app/experience/[slug]/page.tsx`, `src/app/work/[slug]/page.tsx`
- Test: `src/story/story.test.tsx`

**Interfaces:**
- Consumes: `Story`, `<Figure>`, `<RichText>`, `<Outcomes>`, `<SketchStage>`.
- Produces: `<StoryPage story:Story prev?:Story next?:Story>`. Both routes use `generateStaticParams` over content, plus `generateMetadata`.
- Layout: header (eyebrow, 52px title, org, lede with highlight); three rows (5fr/7fr grid, min-height 86vh, number badge "1/2/3"); outcome row; for work, `<ProductViewer>` and `<SystemDiagram>` (Task 8) after the outcomes; prev/next + "← all experience" / "← all work". Below 760px the rows stack with the figure first.

- [ ] Step 1: Test rendering AmBank: headings "1","2","3" are present, the text "Situation" is absent, 4 outcome values are present, and a link with href `/experience` is present.
- [ ] Step 2: FAIL → implement → PASS. `pnpm build` generates 9 story pages. Commit `feat: story page template and routes`.

### Task 7: Flow map and room landings

**Files:**
- Create: `src/flow/FlowMap.tsx`, `src/flow/layout.ts`, `src/flow/flow.module.css`, `src/app/experience/page.tsx`, `src/app/work/page.tsx`, `src/rooms/RoomHeader.tsx`
- Test: `src/flow/flow.test.ts`

**Interfaces:**
- Produces:
  - `layoutFlow(items:{id,label,category,outcome,status?}[], categories:string[], outcomes:string[], size:{w,h}) → {nodes, edges}` (pure; stacked slots of 13px as in mockup `work-room.html`).
  - `<FlowMap items categories outcomes hrefFor:(id)=>string>`: SVG with animated dash, hover/focus highlight, nodes are `<a>` links, and `LIVE`/`PLAYABLE` marks.

- [ ] Step 1: Tests:
  - `layoutFlow` gives each item 2 edges.
  - Category node height = count × 13.
  - No two item nodes overlap.
- [ ] Step 2: FAIL → implement → PASS. The pages render RoomHeader (index, title, lede) plus FlowMap. Commit `feat: flow-map room landings`.

### Task 8: Product viewer and system diagram

**Files:**
- Create: `src/story/ProductViewer.tsx`, `src/story/SystemDiagram.tsx`
- Test: `src/story/viewer.test.tsx`

**Interfaces:**
- Produces:
  - `<ProductViewer media:Media title>`: tabs Live/Video/Post plus Repo ↗, with a sliding pill. It shows a poster until clicked, then an iframe (`youtube-nocookie.com/embed/{id}`) with a skeleton until `onload`. Post opens in a new tab.
  - `<SystemDiagram stations:string[]>`: SVG boxes with a vermilion dot moving along them.

- [ ] Step 1: Tests:
  - No iframe exists before the click; after clicking "Load the live site" an iframe with `src=media.live` exists.
  - The video tab yields an iframe src containing `youtube-nocookie.com/embed/ABiwPSwpz3g`.
- [ ] Step 2: FAIL → implement → PASS. Commit `feat: inline product viewer`.

### Task 9: Home card model and room flight

**Files:**
- Create: `src/home/plan.ts`, `src/home/Model.tsx`, `src/home/useRoomFlight.ts`, `src/home/PlanFallback.tsx`, `src/home/home.module.css`, `src/app/page.tsx`
- Test: `src/home/home.test.ts`

**Interfaces:**
- Produces:
  - `ROOMS: {id:'contact'|'experience'|'work'|'education'|'repository', href, rect?|oct?, h, apse?, hidden?}[]`, using the plan geometry from mockup `plan-model.html`.
  - `outlineShape(room, inset)`, `roomCenter(room)`, `roomBBox(room)`.
  - `useRoomFlight()` → `{state:'idle'|'flying', start(roomId):boolean}`. `start` returns false if already flying.
  - `<Model>` is client-only (`next/dynamic`, `ssr:false`): intro, turntable (release blends into idle spin 0.0022 rad/frame in the fling direction with no pause; tilt rubber band in [0.32,1.25]), hover springs, sound `roomTone`, and the flight (walls drop, square up, descend, clip-expand the floor rect) then `router.push(href)`.
  - `<PlanFallback>`: SVG plan with `<a>` rooms, used without WebGL or under reduced motion (reduced motion still shows the static model if WebGL is present, but clicks navigate immediately).

- [ ] Step 1: Tests:
  - `ROOMS` contains exactly the 5 ids, and repository is `hidden`.
  - `roomBBox(education)` width includes the apse (w + h/2).
  - `useRoomFlight`: `start('work')` → true, a second `start('experience')` while flying → false.
  - PlanFallback renders 5 links with the right hrefs (repository link present but visually quiet).
- [ ] Step 2: FAIL → implement → PASS. Port from `plan-model.html`. Commit `feat: home card model with room flight`.

### Task 10: Education Foundations, Repository, Contact

**Files:**
- Create: `src/app/education/page.tsx`, `src/education/Foundations.tsx`, `src/sketch/builders/strata.ts`
- Create: `src/app/repository/page.tsx`, `src/app/repository/[slug]/page.tsx`, `src/content/essays/placeholder.mdx`, `src/repository/Shelf.tsx`, `src/app/contact/page.tsx`
- Test: `src/education/education.test.tsx`, `src/repository/repository.test.tsx`

**Interfaces:**
- Consumes: `<Figure>` with the new builder `strata` (`{layers:{label,thickness}[]}` builds strata bottom-up with piers resting on top; add it to `BuilderName`).
- Produces: Education (header plus one sticky large Foundations figure, with stratum copy blocks scrolling past it; formation woven into the St. Paul's block); Repository (Essays shelf + Products shelf, Scratch iframe `https://scratch.mit.edu/projects/1214415053/embed` on click); Contact (links, recognition list, résumé PDF at `public/Stephen_Tee_Resume.pdf`, email shown only if configured).

- [ ] Step 1: Tests:
  - The education page lists 4 strata, and the St. Paul's text contains "Idris Jala".
  - The repository renders an "Essays" and a "Products" heading, and no Scratch iframe before the click.
- [ ] Step 2: FAIL → implement → PASS. Copy the résumé PDF into `public/`. Commit `feat: foundations, repository, contact`.

### Task 11: ⌘K palette, metadata, polish

**Files:**
- Create: `src/ui/CommandPalette.tsx`, `src/app/opengraph-image.tsx`, `src/app/icon.svg`
- Modify: `src/app/layout.tsx`, `src/app/not-found.tsx`
- Test: `src/ui/palette.test.tsx`

**Interfaces:**
- Produces: `<CommandPalette>`, opened with ⌘K/Ctrl+K and closed with Esc. Entries: 5 rooms, every story, résumé, sound toggle, and copy email (only if configured). Filters by substring; arrows and Enter navigate. No animation.

- [ ] Step 1: Test: pressing Meta+K opens a dialog; typing "fin" leaves exactly one option, "FinIntel"; Enter navigates to `/work/finintel` (mock router).
- [ ] Step 2: FAIL → implement → PASS. The 404 is "This room isn't on the plan" with a link home. Commit `feat: command palette, metadata, 404`.

### Task 12: Smoke tests, screenshots, deploy

**Files:**
- Create: `playwright.config.ts`, `e2e/smoke.spec.ts`

- [ ] Step 1: Smoke test:
  - Every route returns 200 with no console errors.
  - `/work/finintel` loaded directly shows "FinIntel" and "60%".
  - At 375×812, `/experience/ambank` has no horizontal overflow (`scrollWidth <= innerWidth`).
  - With `reducedMotion:'reduce'`, clicking the home "work" link lands on `/work` in under 1s.
- [ ] Step 2: Run `pnpm build && pnpm playwright test` → PASS. Take screenshots of home, a room and a story for the user.
- [ ] Step 3: Confirm `gh auth status` shows Karma0151235 as active. With the user's go-ahead, push to `origin main` and connect Vercel (the user runs `! npx vercel login` if needed, then `npx vercel --prod`).
