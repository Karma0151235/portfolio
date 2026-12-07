# Portfolio, round 2: design (approved 2026-12-07)

Amends `2026-12-07-portfolio-design.md`. Where the two disagree, this one wins.

## Why
The user reviewed the full build. The flow charts read as generic, not as the architecture theme. Several figures repeat or don't illustrate their sentence. The "how it works" box diagram is generic. Recognition is buried on Contact. They want real organisation logos, more of the piano tone, and "proper rendering and animations according to the researched best UI practices".

## Decisions (user-approved)

1. **Room index = floor plan of the room, divided into bays** (mockup option B) **carrying drawing-sheet detail** (option A): outlined logo, the headline number in vermilion, a title block (title, org, dates, sheet no.), and the sector → what-changed grouping as the bay label. Experience: 3 bays in a row. Work: 6 bays, a nave with two aisles (2 rows of 3). A dimension line under the plan carries the years. It replaces FlowMap and StoryIndex.
   - **Click a bay → it expands into the story page** (shared-element morph via React `<ViewTransition>`, Next App Router navigations are transitions). The story header is the same named element. Back via the page's "← all …" link reverses it. Browser history navigation doesn't animate (platform limit), and no-support browsers just navigate.
2. **Real logos, outline only, in the organisation's brand colour; a multi-colour brand gets a gradient stroke.** One `Logo` component renders traced/official SVG paths as strokes (`fill: none`), and can draw itself in (stroke-dashoffset) on scroll.
   - Experience story headers: Junzo, AmBank, Axium Industries (large, faint, in the header background).
   - Education: Lancaster + Sunway (side by side), St. Paul's Theological College, 42, University of Malaya.
   - Treasury: Sea Group + OpenAI; Figma + MST Golf Arena + Airfoil Studio; Accenture; Oliver Wyman; Talentbank; AmBank + Huawei + Microsoft (HackLab 2.0, where FinIntel was presented to Microsoft and Huawei Malaysia leaders).
3. **Education is one page laid out like an experience entry** (header, numbered sections, outcomes). Each section's logo is sketched in as you scroll past it. No 3D on this page. Replaces Foundations.
4. **Treasury: a new room for recognition.** A small side chapel on the home model, south of the choir. Its page uses the same bay plan, one bay per award with its logos. Clicking a bay expands it to show the placement, the event and what was built, and links to the related story where there is one. Recognition leaves Contact (Contact keeps a one-line link to the Treasury).
5. **Every figure is redrawn so it depicts its own sentence.** Same language: blue-ink 3D card sketch, margin callouts with leader lines, vermilion only for outcomes. No builder is reused for two steps of the same story. Each figure gets a written brief (what the sentence claims → what the drawing shows) in its content entry.
6. **More piano.** The soft piano-like tone (with room-sized reverb) plays on:
   - bay → page expand: a note from one pentatonic scale, indexed by the item, so moving across items plays a melody;
   - back: a lower note;
   - loading a live demo or video;
   - entering a home room (as now).
   It stays opt-in (off by default, persisted), at most one tone per 120ms, never the only feedback.
7. **Work: "how it works" becomes a stylised architecture drawing of the product's real system**: components as sketched buildings on one site, connected by conduits, with a vermilion packet travelling the request path and callouts naming the real technologies. Same 3D sketch renderer and callout system as the story figures. Content comes from each product's repo/README.

## UI practice (applies to everything above)
- ease-out `cubic-bezier(.23,1,.32,1)` for UI, in-out `cubic-bezier(.77,0,.175,1)` for page morphs. UI 150–300ms; morph ~400–550ms; exit faster than enter.
- Press `scale(.97)` on press; hover effects only under `(hover:hover) and (pointer:fine)`.
- Animate transform/opacity/clip-path/stroke-dashoffset only; never from `scale(0)`; stagger 30–80ms.
- Reduced motion: no morphs or draw-ins. Logos and figures are shown complete; navigation is instant.
- Real `<a>` links for every bay; focus-visible rings; hit targets ≥ 44px on touch; content and callouts present in server HTML.
- Logos carry `role="img"` + an accessible name.

## Non-goals
- Essays (still waiting on the user). Esc/browser-Back climb-out on the home model.

## Left to the builder
- The exact bay drawing (wall thickness, columns, dimension style), each figure's geometry, logo tracing fidelity. If a logo can't be traced cleanly, ask the user for an SVG.
