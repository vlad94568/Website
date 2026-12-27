/* ════════════════════════════════════════════════════════════════
   GAME CARDS — edit this file to add, remove, or update the two groups.
   CUT UP and Would You Rather have their own sections in index.html.

     title       — display name
     year        — year shown on the card
     group       — "fortnite" (the first one is the big one) | "older" (one row per year)
     blurb       — one or two sentences
     stat        — (optional) e.g. "121.9K minutes played"
     image       — picture in assets/work/, at least 1000 px wide if there is one
     video       — (optional) silent loop of the game; image is its first picture
     colour      — the game's own colour, for its title. Light enough to read on the dark page
     day         — the same colour, dark enough to read on the light page
     link        — where the card goes
     linkLabel   — text of that link
     islandCode  — (optional) Fortnite code, click to copy

   Stats checked against fortnite.gg on 2026-12-21.
   ════════════════════════════════════════════════════════════════ */

const GAMES = [
  {
    title: "Instant 1v1 Boxfights", year: 2023, group: "fortnite",
    blurb: "Competitive 1v1s with player stat tracking, tuned for high frame rates and low server lag.",
    stat: "121.9K minutes played",
    image: "assets/work/hero-boxfights.webp", colour: "#ffd21f", day: "#734700",
    link: "https://www.fortnite.com/@vladdev/5054-0270-5869", linkLabel: "Play on Fortnite",
    islandCode: "5054-0270-5869"
  },
  {
    title: "Realistic Boxfights & Zonewars", year: 2023, group: "fortnite",
    blurb: "Battle Royale weapons and a balanced randomizer with 100,000+ possible loadouts. My first UEFN project.",
    stat: "39.7K minutes played",
    image: "assets/work/games/zonewars.webp", colour: "#ff8a47", day: "#963300",
    link: "https://www.fortnite.com/@vladdev/1843-3269-2782", linkLabel: "Play on Fortnite",
    islandCode: "1843-3269-2782"
  },
  {
    title: "Parkour Rally", year: 2024, group: "fortnite",
    blurb: "A platformer you play in a car, across themed worlds with custom 3D assets.",
    stat: "9.4K minutes played",
    image: "assets/work/games/parkour-rally.webp", colour: "#6bbdf5", day: "#0b5a9c",
    link: "https://www.fortnite.com/@vladdev/2877-1961-2474", linkLabel: "Play on Fortnite",
    islandCode: "2877-1961-2474"
  },
  {
    title: "Squid Loop", year: 2025, group: "fortnite",
    blurb: "Elimination minigames inspired by Squid Game, played head to head.",
    stat: "21.3K minutes played",
    image: "assets/work/games/squid-loop.webp", colour: "#ff5c98", day: "#a00f4e",
    link: "https://www.fortnite.com/@vladdev/6087-9071-4436", linkLabel: "Play on Fortnite",
    islandCode: "6087-9071-4436"
  },
  {
    title: "VR Jenga", year: 2023, group: "older",
    blurb: "A Unity VR prototype with hand gestures and full physics.",
    image: "assets/work/games/vr-jenga.webp", video: "assets/work/games/vr-jenga.mp4", colour: "#ff5a78", day: "#b8123a",
    link: "https://github.com/vlad94568/VR_Jenga", linkLabel: "See the code"
  },
  {
    title: "SlidR", year: 2021, group: "older",
    blurb: "Sliding picture puzzles, generated fresh each time, in Unity.",
    image: "assets/work/games/slidr.webp", video: "assets/work/games/slidr.mp4", colour: "#e0a399", day: "#8a4034",
    link: "https://vlad94568.itch.io/slidr", linkLabel: "Play on itch.io"
  },
  {
    title: "Zombie Shooter", year: 2020, group: "older",
    blurb: "My first Unity game. It has three levels and three kinds of zombie.",
    image: "assets/work/games/zombie.webp", colour: "#a2cf4e", day: "#3f6608",
    link: "https://vlad94568.itch.io/zombie-game", linkLabel: "Play on itch.io"
  },
  {
    title: "BRICKS", year: 2018, group: "older",
    blurb: "The first game I made, in Python. Bricks rain from the sky and you shoot them down.",
    image: "assets/work/games/bricks.webp", colour: "#fbf36b", day: "#6b5a00",
    link: "https://vlad94568.itch.io/bricks-web", linkLabel: "Play in your browser"
  }
];
