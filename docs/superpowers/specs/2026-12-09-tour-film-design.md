# The tour film

Date: 2026-12-09. Decided with the user over four replies.

## Intent

A polished film, 60–90 seconds long, that introduces the site as a project in its own right. It shows who Stephen is, what he has done and how the building works, then hands the viewer into the site to explore. It uses on-screen text and music only, with no narration. Stephen's personal "hi from me" video is a separate, later piece; this film is about the building and the work.

It replaces #1 of the PM-portfolio research (the in-site "processional route"). Unlike that idea, it can also be shared off the site, for example on LinkedIn or in an application.

Success: a recruiter presses play, sees the real site working for about a minute, and then clicks into a room.

## Goals

- **Real footage.** Headless Playwright drives the live site and shows its features working: the model, rooms opening, a product, the Song School turntable, the Tracing Floor numbers, visitors walking, and the bell being rung with its card.
- **A sun-study time-lapse.** A sped-up 24-hour cycle on the model: shadows swing round, the light warms at dawn and dusk, and the paper cools at night. It is used as a **transition** between sections (about 4–6 s), not presented as a headline feature.
- **Smooth motion.** The page's clock is controlled and frames are captured one by one at 30 fps, rather than using Playwright's choppy screen recorder.
- **Text.** Short captions in the site's own typefaces. All wording comes from content already on the site (name, headline "From the business case to the build.", sub-line, room and project names, real numbers). No new claims are made about Stephen.
- **Music.** A licensed track suited to a short product film: calm piano or soft synths with a gentle pulse, building toward the end. It is **not** taken from the site's own audio. Cuts land on its beats.
- **One command** re-captures and re-renders the film after content changes.
- **On the site:** a small "Watch the one-minute tour" link near the home page's visitor count. It opens a player over the model, and closing the player returns the viewer to the building. The video loads only on play (`preload="none"`), with a poster frame shown before then.
- **A shareable file:** the same 1080p MP4 is suitable for posting.

## Running order (about 75 s, flexible)

1. **Title (0–6 s):** "Stephen Tee", then "From the business case to the build.", over the model at dawn.
2. **The building (6–14 s):** a slow orbit of the model. Caption: every room is part of his work.
3. **Rooms (14–50 s):** three or four rooms opening in turn (projects with a product, experience, the Song School playing, the Tracing Floor numbers), each with a one-line caption.
4. **Sun-study time-lapse (transition, about 5 s):** back on the model for a day in fast motion.
5. **Visitors and the bell (55–68 s):** figures walking, a hover label, then the bell rung and its card. Caption: leave a note.
6. **End card (68–75 s):** "Click any room to begin", with the site address.

## Constraints

- **Capturing must never reach the real services.** The bell and visit requests (`/api/bell`, `/api/visits`) are intercepted by Playwright, so no phone notification fires and no visit or count is recorded.
- The capture browser runs with `--mute-audio`, per the standing rule that test browsers never play audio aloud.
- **Remotion** lives in its own `video/` folder (a pnpm workspace package) and stays out of the site's bundle. Remotion's licence is free for individuals.
- The music's licence must allow use on a personal site and on social media. Pixabay's content licence does, without credit.
- The MP4 is served from `public/`, about 5–10 MB. Nothing loads until someone presses play.

## Approaches considered

- **A. Real footage captured frame by frame, edited in Remotion (chosen).** It shows the real site working, is precise, and re-renders with one command.
- **B. Screenshots with slow pans.** Cheaper, but the site would look static.
- **C. Plain screen recording with captions drawn on the page.** Fastest, but choppy with 3D and offers poor control over typography.

## Choices made by me (the user may override)

- **Music:** the user didn't pick, so I choose the track (option 2) from Pixabay Music. If the site can't be fetched automatically, the user drops the file at `video/public/music.mp3`. A placeholder is used until then.
- **Sun time-lapse timing:** time is driven through a capture-only hook. The existing `?sky=HH:MM` preview is read only once per page, so it can't animate.
- **Scene choice:** the exact rooms and product shown are picked for what reads best on screen.

## Left to the builder

The exact frame timings, caption wording drawn from site content, the player's styling (in the existing card style), and the poster frame.

## Revision: 2026-12-17, the tour as an introduction

The user asked for the tour to introduce the site, not walk through each room. The film is re-cut to about 54 s:
who he is → drag to turn the model (the plan is the menu) → click a room and descend into it → ask the verger →
⌘K straight to a story, which draws itself in on scroll → the sun-study transition → visitors and the bell → end card.
Captions now use the site's current faces (Hanken Grotesk, with Newsreader for the title and end card).

On the site, the Tour button sends out rings until it has been opened once in the browser (`pf.tour` in
localStorage; the rings stay still under reduced motion). The hello's thanks card leads with "Watch the 1-minute
tour", and skipping the last question now lands on that card instead of closing.
