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
| `js/games.js` | The games in "More on Fortnite" and "Before Fortnite", each with its own colour. Field guide at the top of the file |
| `js/ascii.js` | The first screen: each game goes from words, to a picture drawn in characters, to the real footage. Settings are explained at the top of the file |
| `js/garage.js` | CUT UP section: the 11 cars with prices and speeds, the near-miss demo, trailer sound. Numbers come from the game's own files |
| `js/drive.js` | The old drivable road. Not loaded by the site since the CUT UP redesign |
| `js/music.js` | The NEON TIDE player; the lanes are measured loudness per instrument |
| `js/main.js` | Cards, theme button, copy buttons, car slider, build steps, video autoplay |
| `css/style.css` | All styles. Theme colours are the variables at the top |
| `assets/work/` | Pictures and videos in use. `og.jpg` is the link preview (1200x630) |
| `assets/drive/` | Car sprites for the old road (`drive.js`), not loaded now. Don't delete without asking |
| `assets/screenshots/`, `assets/thumbnails/` | Old originals, not loaded by the site. Don't delete without asking |

Page order: first screen, CUT UP, Would You Rather, AI workflow, More on Fortnite, Before Fortnite, About, Follow.

## Look and tone

- The site is about the developer, not one game. **Look: futuristic noir with ASCII pictures, in colour**, asked for by Vlad. The one idea:
  he gives words and a game comes out. The first screen shows exactly that, left to right, for each of his games. The words are the
  game's own description, taken from the page.
- **ASCII lives on the first screen only.** Vlad turned down a version with it in five places ("randomly thrown around"), and a black and
  white noir version as corny. No falling code, fake terminals, neon glow, scanlines or monospace labels.
- Everything else follows from that screen: headings in Overpass Mono (the letters that draw the picture), text in Overpass, a dark ink
  page with the avatar's peach (the other way round by day). The games bring all other colour.
- **Racing styling (HUD green, Anton lettering) stays inside `#cut-up`**, which is dark in both themes. Each big game section brings its own colours.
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

**Add a game:** add an entry to `js/games.js` with a picture in `assets/work/games/` and its own `bg` and `ink` colours, then update the game counts on the first screen.

**Links used on the site:** X `@VladDev_`, Fortnite `@vladdev`, GitHub and itch.io `vlad94568`, LinkedIn `vlad-ivanov25`, TikTok `@vlad__dev` (https://www.tiktok.com/@vlad__dev).
