# References and craft notes (2026-12-07)

## Closest to our concept
- https://www.amlisbotsch.de — interactive line-drawn architecture in three.js with section cuts
- https://lucasporterbakker.github.io/vernier-gl — plan tilts into perspective (FOV ~2°→31° while dollying)
- https://r3f-sketch-material.vercel.app — ballpoint sketch material, hatching, corner overshoot (MIT)
- https://gkjohnson.github.io/threejs-sandbox/conditional-lines/ — clean hard edges + silhouettes
- https://github.com/gkjohnson/three-edge-projection — hidden-line removal to 2D
- https://blog.maximeheckel.com/posts/moebius-style-post-processing/ — ink outline post-processing

## Architecture studios (tone, index, diagrams)
officekgdvs.com (numbered projects, photo+plan) · big.dk (pictogram per project) · mvrdv.com/projects (massing diagrams) · gkc.ca/en (two-colour discipline) · herzogdemeuron.com/projects · oma.com/projects · dogma.name · jnyi.jp · studiogang.com · unstudio.com

## Story pacing
ciechanow.ski/mechanical-watch · apple.com/apple-vision-pro · stripe.com/payments · linear.app/method · pudding.cool

## Portfolios
Quiet craft: rauno.me · emilkowal.ski · paco.me · brianlovin.com · jakub.kr
Chaptered: danielwhite.uk · devouringdetails.com
PM storytelling: ehmorris.com · willbepan.com
Sound: mariavasilyeva.com (off by default) · joshwcomeau.com · raphaelsalaja.com
Physics: vercel.com/blog/building-an-interactive-3d-event-badge-with-react-three-fiber · bruno-simon.com

## Interaction rules we build to
- ease-out `cubic-bezier(.23,1,.32,1)`; in-out `cubic-bezier(.77,0,.175,1)`; UI 150–300ms; exit faster than enter
- press `scale(.97)`; hover only under `(hover:hover) and (pointer:fine)`
- never animate from `scale(0)`; stagger 30–80ms; animate transform/opacity only
- reduced motion → opacity fades, physics settled to end state
- skeletons after 150–300ms; iframes load on click
- hit targets ≥24px (44 mobile); focus-visible everywhere; real `<a>` links; state in URL
- sound opt-in, persisted, volume ~0.3, never sound-only
- INP ≤200ms; pause rAF offscreen; DPR ≤2; lazy-load WebGL
Sources: emilkowal.ski, rauno.me/craft/interaction-design, vercel.com/design/guidelines, nngroup.com/articles/animation-duration, lawsofux.com, joshwcomeau.com
