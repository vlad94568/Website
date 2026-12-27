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
| `js/ascii.js`, `js/play.js` | The ASCII design, not loaded now, with its pictures `hero-car.webp` and `portrait.webp` in `assets/work/`. Don't delete without asking |
| `js/garage.js` | CUT UP section: the 11 cars with prices and speeds, trailer sound. Numbers come from the game's own files |
| `js/drive.js` | The old drivable road. Not loaded by the site since the CUT UP redesign |
| `js/music.js` | The NEON TIDE player; the lanes are measured loudness per instrument |
| `js/main.js` | Cards, theme button, copy buttons, car slider, build steps, video autoplay |
| `css/style.css` | All styles. Theme colours are the variables at the top |
| `assets/work/` | Pictures and videos in use. `og.jpg` is the link preview (1200x630) |
| `assets/work/cut-up-gameplay-phone.mp4` | Smaller copy of `cut-up-gameplay.mp4` for phones. If the clip changes, remake both |
| `assets/work/hero-cutup.webp`, `hero-squid.webp`, `hero-rally.webp`, `cut-up-strip.mp4` | From the old row of games, not loaded now. Don't delete without asking |
| `assets/work/near/` | Pictures of the old near-miss demo, not loaded now. Don't delete without asking |
| `assets/drive/` | Car sprites for the old road (`drive.js`), not loaded now. Don't delete without asking |
| `assets/screenshots/`, `assets/thumbnails/` | Old originals, not loaded by the site. Don't delete without asking |

Page order: first screen, CUT UP, Would You Rather, AI workflow, More on Fortnite, Before Fortnite, About, Follow.

## Look and tone

- The site is about the developer, not one game. Base look: peach and dark ink, from the avatar, with Dela Gothic One headings and
  Overpass text. By day the first screen is peach and the rest is cream: an all-peach day page was turned down ("looks so bad").
- **Racing styling (night road, HUD green, Anton lettering) stays inside `#cut-up`**, which is dark in both themes. Each big game
  section brings its own colours.
- **The ASCII design was live on 2026-12-27 and Vlad went back** ("the older, pre ascii version was better"). Don't bring back text
  drawings, the monospace lettering or the line down the page.
- He cut the near-miss demo ("dosent add much") and a drivable text road ("adds nothing of value"). Don't bring them back.
- Things to pick from (the build steps) must look like buttons, because plain words didn't read as clickable.
- The first screen stays simple: only the intro. Vlad removed a "play" button and a row of
  game pictures from it ("looks bad and doesn't fit").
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

**Update play stats:** source is https://fortnite.gg/creator/vladdev. The numbers appear in the first screen (total minutes),
the page description at the top of `index.html`, the Would You Rather section, and `js/games.js` (update the "checked" date there).
"Players at once" means the all-time peak. If the site can't be reached, say so and change nothing.

**Add a game:** add an entry to `js/games.js` with a picture in `assets/work/games/` and its own `bg` and `ink` colours, then update the game counts on the first screen.

**Links used on the site:** X `@VladDev_`, Fortnite `@vladdev`, GitHub and itch.io `vlad94568`, LinkedIn `vlad-ivanov25`, TikTok `@vlad_devv` (https://www.tiktok.com/@vlad_devv), YouTube `@VladDevGames` (https://www.youtube.com/@VladDevGames).
