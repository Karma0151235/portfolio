# Dark mode, with the ink spread

Date: 2026-12-18 · Status: for approval · Draft seen and approved by the user: `.superpowers/brainstorm/84406-1797562562/content/dark-mode-v2.html`

## Intent

A dark version of the whole site, as finished as the light one, and a switch that turns it on with a moment people
remember: ink wells out of the toggle's knob, lumpy and liquid, flings droplets across the page and swallows them, until
every page element is dark. The user's reference is a gooey black ink blob with round lobes and droplets (a "same page,
new mood" toggle demo). The user called the spread "very important"; it is the feature, the palette is what makes it
safe to ship.

## Goals

- **The spread.** Flipping the toggle: the knob slides across, then ink wells out of it. It **starts slow and gets
  faster** (user, 2026-12-18): a small, breathing blob for the first ~40% of the time, then it floods. Round lumps on its
  rim breathe; droplets are thrown ahead and stretched back in with necks as the body catches them. About 1.6s in all.
  Flipping back pulls the light in the same way, from the knob. What the ink reveals is the real dark page (text,
  buttons, the 3D drawings), not a black overlay.
- **Ink palette** (user's pick over Blueprint): near-black paper, the blue lifted so it reads on dark, the red shifted
  to coral, a pale-blue filled call to action with dark text. Values as in the approved draft:
  paper `#0C0E13`, paper2 `#0E1016`, ink `#8EA6FF`, text `#ECEEF4`, mute `#A0A8BA`, red `#FF8566`, line
  `rgba(142,166,255,.16)`, CTA `#8EA6FF` on text `#0C0E13`.
- **Contrast holds everywhere:** every text colour at least 4.5:1 on its background (small text), non-text graphics
  (logos, lines that carry meaning) at least 3:1. Lighthouse accessibility stays 100 on the pages it is run on.
- **Shadows and 3D stay consistent:** card faces become graphite (`#1E2230` top, `#171A25` / `#11141C` sides), edges
  pale blue, shadows go deeper than the paper (near black, ~0.55 opacity) instead of soft grey, as in the draft.
- **The toggle** sits beside the sound chip on every page (the plan's corner and the TopBar): a small pill with a
  sliding knob that carries a moon (a sun when dark).
- **Remembered:** the choice persists between visits. A first visit follows the device's own dark setting.
- **No flash:** a dark visitor never sees a light first paint.

## Non-goals

- Blueprint palette (dropped).
- A per-page theme or a schedule (e.g. dark at night in KL). The home model's sky tint keeps working in light only.
- The Open Graph image and the printed portfolio PDF stay light.

## Anti-goals (a failure even if it works)

- A plain fade or a clean circle wipe: the liquid ink is the point.
- Any text or control that becomes hard to read in dark, or a 3D drawing that turns into a flat dark mass.
- A light flash on load, a black flash in the spread (the site has fought these before: see the page-transition fixes).
- Dropping frames badly on a phone during the spread.

## Constraints

- Next 16.5 App Router, CSS modules, three.js scenes in: home model (`src/home/Model.tsx`), Projects/Experience pillars
  (`src/rooms/turntableScene.ts`), Education layers (`src/education/strataScene.ts`), story drawings
  (`src/sketch/figureScene.ts`, `src/sketch/materials.ts`), Song School turntable (`src/songschool/Turntable.tsx`).
- Page transitions already use the View Transitions API (`src/pop/pop.ts`); the theme spread must not run while one is
  in flight, and vice versa.
- CSP allows inline scripts (needed for the no-flash script).
- Colour today: a few CSS variables in `src/app/globals.css`, plus ~200 hardcoded colours across 22 stylesheets (mostly
  `rgba(31,63,191,a)` ink tints, `rgba(14,26,51,a)` shadows and `#fff` surfaces) and ~85 in TS (3D materials, content
  colours for verticals and fields, logo data).
- Reduced motion: no spread; the theme changes with a short cross-fade.
- Audio rule: tests never play sound aloud.

## Approaches

1. **Snapshot and reveal (chosen).** Use a view transition: the browser snapshots the light page, the theme flips
   (CSS variables and 3D materials, with the canvases redrawn before the new snapshot is taken), and the new dark
   snapshot is revealed through a clip path that is the ink's outline, recomputed every frame from a metaball field
   (the same maths as the draft: each blob adds r²/d², ink where the sum passes 1, traced on a grid). Real content is
   revealed, 3D included, and it costs one field evaluation per frame.
2. **Ink overlay, then swap.** Draw black ink over the page, flip the theme underneath, fade the ink away. Simpler, but
   the ink reveals nothing: it reads as a curtain, not the page changing mood. Rejected against the reference.
3. **Two live copies of the page, one masked.** What the draft does with its mock. On the real site it means every
   canvas and component twice. Rejected: too heavy, and the 3D scenes can't be duplicated cheaply.

## Decided (by the user)

- Ink, not Blueprint. The draft-2 spread (lumpy body, breathing lobes, droplets with necks), more polished.
- Starts slow, then faster.
- Build the first iteration straight to production.

## My calls (for the user to check)

- **Easing:** body radius ≈ `16 + far·1.12·k^2.6` (k = 0..1 over ~1.7s): it lingers as a welling blob near the knob,
  then accelerates; droplets launch in the first half and are caught late.
- **Polish over the draft:** finer grid on large screens is too costly, so the outline is traced on a ~7px grid and the
  path smoothed (edge points interpolated, as in the draft); lobes keep a capped size so the rim stays lumpy even when
  the body is huge; droplets are seeded towards where the content is; the knob gives a small squash as the ink leaves it.
- **Colour plumbing:** ink, text and shadow colours become RGB variables (`--ink-rgb` etc.), so the hardcoded
  `rgba(31,63,191,.14)`s become `rgb(var(--ink-rgb) / .14)` and follow the theme; `#fff` surfaces become `--surface`.
  Anything left that can't follow a variable gets a `[data-theme=dark]` override in its own module.
- **3D:** one theme store (`src/ui/theme.ts`: get, set, subscribe) that every scene listens to; each scene re-colours
  its materials and redraws. Pillar and layer faces that are canvas textures (logos, washes) are repainted for dark.
- **Logos:** each logo gets a dark stroke colour, its brand colour lightened until it reaches 3:1 on the ink paper
  (multi-colour logos keep their gradient, each stop lightened the same way). Worked out at build time with the logo
  data; no logo artwork is redrawn.
- **Content colours** (vertical and field washes on pillars and layers) get dark variants with the same rule.
- **Sound:** the toggle plays one soft low note at the sound-effects level (nothing if sound is off).
- **Résumé page:** follows the theme on screen; its print styles stay light.
- **Theme on `<html data-theme>`**, set before first paint by a tiny inline script (stored choice, else the device's
  setting); the store keeps `localStorage` (`pf.theme`) in step. `color-scheme` set accordingly so form controls and
  scrollbars match.

## Left to the builder

- Exact dark values for secondary surfaces (the onboarding pop-up sheet, verger answer box, command palette, bell card,
  treasury light table, tour player, Song School record labels), each checked to the contrast rules above.
- Frame budget: measure the field on a mid phone; if over ~8ms, coarsen the grid on small screens or cap blob count.

## Done when

- Toggle on every page; the spread runs as described on desktop and phone, back and forth, without flashes.
- Every page reviewed in dark at desktop and 375px wide (screenshots), 3D drawings included.
- Contrast checked (Lighthouse a11y 100 on home, Experience, a story page, Contact in dark); unit and muted e2e tests
  pass, with new tests for: no-flash script, persistence, reduced motion, toggle on every page.
- Shipped to production (push to `main` and `build/portfolio`, Vercel green).
