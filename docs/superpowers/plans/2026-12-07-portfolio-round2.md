# Portfolio round 2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (the user chose inline). Steps use checkbox (`- [ ]`) syntax.

**Goal:** Replace flow charts with bay plans that morph into story pages, add real outline logos, one-page Education, a Treasury room, bespoke figures and architecture drawings, and more piano.

**Architecture:** Logos are typed SVG path data in `src/logos/`, rendered by one `<Logo>` component. Bay plans are SVG with `<Link>`s wrapped in React `<ViewTransition name>` paired with the story header. New three.js builders plug into the existing `BUILDERS` registry and `Figure` callouts.

**Tech Stack:** Next 16.5 App Router, React 19.3 (`ViewTransition`), three 0.187, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-07-portfolio-round2.md` (amends `2026-12-07-portfolio-design.md`)

## Global Constraints
- Only GitHub account Karma0151235. No push/deploy without the user's go-ahead.
- Inter + JetBrains Mono only. Ink `#1F3FBF`, vermilion `#B4361C` for outcomes only; logos use their own brand colours.
- Motion values and reduced-motion rules from the spec's "UI practice" section.
- Email/résumé stay unpublished unless configured.

## Review Focus
1. Morph with an un-prefetched destination: navigation must still work (enter animation or none), never a blank or a stuck overlay.
2. Reduced motion: bays navigate instantly, logos render complete, no draw-in.
3. 375px: Work's 6-bay plan stays legible (stacks to 1 column of bays), no horizontal overflow.
4. Logos: every org referenced in content resolves to a logo. Gradient ids are unique per instance (two of the same logo on one page must not clash).
5. Sound: rapid hover/click bursts never stack more than one tone per 120ms. Off by default.

---

### Task 1: Logo library
**Files:** Create `src/logos/types.ts`, `src/logos/data/*.ts`, `src/logos/index.ts`, `src/ui/Logo.tsx`, `src/ui/logo.module.css`; Test `src/logos/logos.test.tsx`.
**Interfaces:** Produces `LOGOS: Record<LogoId, {name, viewBox, paths: string[], colors: string[]}>`, `type LogoId`, `<Logo id draw?: 'scroll'|'none' className?>`.
- [ ] Test: every `logo` id referenced in content exists in `LOGOS`; `<Logo>` renders `role="img"` with the org name, strokes only (`fill="none"`); a 2-colour logo renders a `linearGradient` and two instances get distinct gradient ids.
- [ ] Source official SVGs (or trace raster with potrace in a scratch venv), normalise to path data, verify each visually.
- [ ] Commit `feat: outline logo library`.

### Task 2: Bay plan index + morph into story
**Files:** Create `src/rooms/BayPlan.tsx`, `src/rooms/bayplan.module.css`; Modify `src/story/StoryPage.tsx` (header in `<ViewTransition name={`bay-${slug}`}>` with the org logo in the background), `src/app/experience/page.tsx`, `src/app/work/page.tsx`, `src/app/globals.css` (morph CSS); Delete `src/flow/*`, `src/rooms/StoryIndex.tsx`; Test `src/rooms/bayplan.test.tsx`.
**Interfaces:** `<BayPlan items: BayItem[] columns: number years?: string[]>`; `BayItem {id, href, label, title, org, dates, num, cap, logo?: LogoId[], sheet}`.
- [ ] Test: renders one link per item with the right href, its title, num and sheet; logos present.
- [ ] Implement; story header + bay share `bay-${slug}`; reduced motion disables the morph via CSS.
- [ ] Commit `feat: bay plan index with morph into stories`.

### Task 3: Sound palette
**Files:** Modify `src/ui/sound.ts`; Test `src/ui/sound.test.ts`.
**Interfaces:** `sound.note(i: number, kind?: 'open'|'back'|'load')`; throttle 120ms.
- [ ] Test: note() is a no-op when disabled; two calls within 120ms produce one tone (spy on oscillator creation with a fake AudioContext).
- [ ] Wire: bay click (open, index), story back link (back), ProductViewer load (load).
- [ ] Commit `feat: piano notes on open, back and load`.

### Task 4: Education as one page
**Files:** Modify `src/app/education/page.tsx`, `src/content/education.ts` (logo ids); Create `src/education/EducationPage.tsx`; Delete `src/education/Foundations.tsx` + css; Test update `src/education/education.test.tsx`.
- [ ] Test: 4 numbered sections; section 1 renders both Lancaster and Sunway logos; St. Paul's contains "Idris Jala".
- [ ] Implement with `<Logo draw="scroll">` beside each section.
- [ ] Commit `feat: education as a single entry with drawn-in logos`.

### Task 5: Treasury room
**Files:** Modify `src/content/recognition.ts` (logos, story link, blurb), `src/home/plan.ts` (room `treasury`), `src/app/contact/page.tsx`; Create `src/app/treasury/page.tsx`; Tests: home test (6 rooms), treasury render test.
- [ ] Test: ROOMS has treasury with href `/treasury`; the treasury page lists 6 awards with their logos; HackLab bay links to `/work/finintel`.
- [ ] Implement. Award bays expand in place (same-route ViewTransition) to show the detail.
- [ ] Commit `feat: treasury room`.

### Task 6: Bespoke figures
**Files:** `src/sketch/builders/*` (new builders as needed), `src/content/experience.ts`, `src/content/work.ts`; Test `builders.test.ts` additions.
- [ ] Write a brief per step (sentence → drawing) as a `brief` field in each FigureSpec.
- [ ] Test: no builder repeats within one story; every builder in content is registered; anchors resolve.
- [ ] Implement builders; check every figure by screenshot.
- [ ] Commit `feat: bespoke figure per step`.

### Task 7: Architecture drawings for products
**Files:** Create `src/sketch/builders/system.ts`; Modify `src/content/types.ts` (`architecture: {nodes, edges, path}`), `src/content/work.ts`, `src/story/ProductBlock.tsx`; Delete `src/story/SystemDiagram.tsx`.
- [ ] Read each product repo README (gh, Karma0151235) for the real components.
- [ ] Test: every work story has an architecture with ≥3 nodes; edges reference nodes; `system` builder exposes an anchor per node.
- [ ] Commit `feat: architecture drawings for products`.

### Task 8: Smoke, review
- [ ] Update e2e (routes incl. /treasury, 375 overflow, bay click navigates, reduced motion instant).
- [ ] Final whole-branch review; one fix pass.
