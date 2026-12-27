# VladDev website

Portfolio of Vlad Ivanov (VladDev), a solo game developer who builds with AI. Live at
https://vlad94568.github.io/Website/. GitHub Pages publishes whatever is on `main`, about a minute after a push.

Plain HTML, CSS and JavaScript. No build step, no framework, no dependencies: keep it that way.
This repo is public, so never put private details here (exact birthday, address, email, account IDs, keys).

## How to work

- **Vlad decides what goes live.** In the cloud: work on a branch and open a pull request, with a screenshot when
  something looks different. Never merge it and never push to `main`. On his PC: edit the files and leave the commit to him,
  unless he says to commit or push.
- Do what was asked. List other ideas at the end instead of building them.
- Ask before writing a claim about him or his games that isn't already on the site. No invented numbers, dates or features.
- Talk to him in plain, short language.

## Files

| File | What it holds |
|---|---|
| `index.html` | All sections and most of the text |
| `js/games.js` | The games in "More on Fortnite" and "Before Fortnite", each with its own title colour. Field guide at the top of the file |
| `js/ascii.js` | The car on the first screen (`assets/work/hero-car.webp`), the 11 cars in the AI section and the portrait in About (`assets/work/portrait.webp`), drawn in coloured characters. Explained at the top of the file |
| `js/play.js` | The page's idea in motion: pictures that arrive as text, the words on the line, the crowd in Would You Rather, the AI map |
| `js/garage.js` | CUT UP section: the 11 cars with prices and speeds, trailer sound. Numbers come from the game's own files |
| `js/drive.js` | The old drivable road. Not loaded by the site since the CUT UP redesign |
| `js/music.js` | The NEON TIDE player; the lanes are measured loudness per instrument, drawn in characters |
| `js/main.js` | Cards, theme button, copy buttons, car slider, build steps, video autoplay |
| `css/style.css` | All styles. Theme colours are the variables at the top |
| `assets/work/` | Pictures and videos in use. `og.jpg` is the link preview (1200x630) |
| `assets/work/cut-up-gameplay-phone.mp4` | Smaller copy of `cut-up-gameplay.mp4` for phones. If the clip changes, remake both |
| `assets/work/near/` | Pictures of the old near-miss demo, not loaded now. Don't delete without asking |
| `assets/drive/` | Car sprites for the old road (`drive.js`), not loaded now. Don't delete without asking |
| `assets/screenshots/`, `assets/thumbnails/` | Old originals, not loaded by the site. Don't delete without asking |

Page order: first screen, CUT UP, Would You Rather, AI workflow, More on Fortnite, Before Fortnite, About, Follow.

## Look and tone

- The site is about the developer, not one game. **Lettering and colours come from the ASCII car**, asked for by Vlad: everything is set in
  Overpass Mono (the letters the car is drawn with), silver text on dark ink, and the car's violet as the only accent. By day the
  same colours swap places: ink on silver, sections in pale violet, the paint a darker violet, and the drawings printed dark with their
  own colour under the letters. An all-peach day page was turned down ("looks so bad"), so don't go back to it. No second font and no big fields of colour: a game's own colour shows in its pictures and title.
- **CUT UP's green and the Anton lettering are its HUD**, only used inside its pictures. `#cut-up` is dark in both themes.
- **First screen: one car in coloured ASCII on plain dark ink, with the headline beside it and empty space around both.** Vlad asked for
  futuristic noir with ASCII. He turned down a black and white version ("corny"), ASCII in five places ("randomly thrown around") and
  words, ASCII and footage together on the first screen ("too much going on"). Keep it to one subject and one quiet movement (a light
  passing over the car).
- **The page's one idea: everything starts as text and turns into a game.** Vlad found single ASCII pieces per section not enough of an
  identity and gave permission to change the design a lot. So: one line of characters (`.rail`) runs down the page like the lines of the
  AI map and joins every heading; every game picture arrives as characters, then the light from the first screen turns it into the real
  picture, once, in about a second. New parts should hang on that line and use the same transition, not add another effect.
- The line never stops: big pictures start to the right of it and run to the screen's edge. Every section opens with a double rule across the
  page, a big title and a change of background, because Vlad couldn't tell where one ended.
- He cut the near-miss visual ("dosent add much"). The 11 cars swipe between ASCII and the real car, and dragging the wireframe slider
  turns the car around the handle into characters. Both were his ideas.
- ASCII never stays over game footage. Everything works by touch, stops off screen, and stands still with `prefers-reduced-motion`.
- Buttons are words with a dashed arrow (`.btn`), not filled or outlined boxes: Vlad said "buttons like that just aren't it". Things to pick
  from (the build steps) look like the boxes on the AI map, because plain words didn't read as clickable.
- He cut a drivable text road from CUT UP ("adds nothing of value"). Don't bring it back.
- The first screen stays simple. Vlad removed a "play" button from it.
- Text sounds like a person: short, specific, first person. No hype and no filler.
- **AI is shown proudly and honestly.** Current work is built with Claude and Vlad directs. Never write "by hand" or "I coded
  it" about it. Games from 2018 to 2023 came before that: don't call them AI-made.
- In the AI section, show the system (tools, process, lessons), not quotes of his reactions. He rejected a section about how the avatar was made.
- Squid Loop stays a small card. He considers it older, weaker work.

## Must keep working

- Phone (375 px wide), phone held sideways, and desktop. No sideways scrolling.
- Both themes (Day/Night button), keyboard use, and `prefers-reduced-motion`.
- Videos: muted, `playsinline`, `preload="none"`, with a poster and a way to pause. Aim for 10 MB or less each.
- The age in About is worked out in `main.js` and changes on September 1 on purpose, so the exact birthday isn't public.
- `og:` and `twitter:` tags need full `https://` addresses, or link previews break.

To preview: `python -m http.server 8765 --bind 127.0.0.1`, then open http://localhost:8765. That server can't seek in audio
or video; `music.js` has a fallback, and GitHub Pages is fine.

**Game recordings:** Fortnite footage shows his username, long account and session IDs, ping and FPS along the top.
Remove all of it before a clip or screenshot goes on the site. Raw footage, Blender files and music projects are on his PC, not here.

## Common jobs

**CUT UP launches** (needs the official island code): put it in `CUT_UP_CODE` at the top of `js/garage.js`. That shows the
play buttons and the code, and changes "coming soon" and the game counts. Until then nothing on the site may say CUT UP is out.
After launch, make the `.cutup-out` text permanent, remove `.cutup-soon`, and delete this job.

**Update play stats:** source is https://fortnite.gg/creator/vladdev. The numbers appear in the first screen (total minutes),
the page description at the top of `index.html`, the Would You Rather section, and `js/games.js` (update the "checked" date there).
"Players at once" means the all-time peak. If the site can't be reached, say so and change nothing.

**Add a game:** add an entry to `js/games.js` with a picture in `assets/work/games/` and its own `colour`, then update the game counts on the first screen.

**Links used on the site:** X `@VladDev_`, Fortnite `@vladdev`, GitHub and itch.io `vlad94568`, LinkedIn `vlad-ivanov25`, TikTok `@vlad_devv` (https://www.tiktok.com/@vlad_devv).
