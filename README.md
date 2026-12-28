# Lexilink — Daily Word-Chain & Tile-Logic Puzzle

**Lexilink** is a daily word-chain and tile-logic puzzle game combining word-ladder constraints with tactile card-flip deduction. Bridge the **Start** word to the **Goal** word through intermediate 4-letter bridge rungs—changing **exactly one letter** from any solved neighbor at each step.

![Lexilink Title Screen](./docs/screenshots/01-title-screen.png)

---

## Gameplay Demo

![Lexilink Gameplay Walkthrough GIF](./docs/gameplay.gif)

**[Watch Full HD Gameplay Video (`docs/gameplay.mp4`)](./docs/gameplay.mp4)**

<video src="./docs/gameplay.mp4" controls width="100%" poster="./docs/screenshots/02-gameplay-dark.png"></video>

*Captured live from the running app: starting Daily #362 (`HEAD → TAIL`), testing an incorrect step (`HEAR`) with per-tile feedback, solving Rung 1 (`HEAL`), unlocking Hint Tier 1, using live changed-letter highlighting, toggling the Light Parchment high-contrast theme, completing the chain, and viewing the spoiler-free share summary.*

---

## Screenshots

| Dark Felt Baize · Gameplay & Tier 1 Hint | Light Parchment · Colorblind High-Contrast |
| :---: | :---: |
| ![Active Gameplay in Dark Felt Mode](./docs/screenshots/02-gameplay-dark.png) | ![Light Parchment High-Contrast Mode](./docs/screenshots/03-gameplay-light-contrast.png) |

| Daily Archive Calendar | Chain Complete & Spoiler-Free Share Grid |
| :---: | :---: |
| ![Daily Archive Calendar Modal](./docs/screenshots/04-archive-calendar.png) | ![Victory Summary and Share Options](./docs/screenshots/05-summary-share.png) |

---

## Features

- **Variable Difficulty Tiers** — Play **Quick** (3 bridge rungs / 5 words), **Standard** (4 bridge rungs / 6 words), or **Expert** (5 bridge rungs / 7 words) across 68 verified word-chain puzzles (`src/data/puzzles.ts`).
- **Deterministic Daily Puzzle & Archive** — One daily chain synced to your local calendar date, plus a **Daily Archive** modal to replay past 30 days of daily puzzles.
- **Hard Mode** — Tighter guess budgets and strict deduction enforcement requiring confirmed exact and shifted letters on every subsequent guess.
- **Live Changed-Letter Highlighting** — As you type or tap tiles on the active rung, Lexilink highlights the exact slot(s) that differ from adjacent solved neighbor words in real time.
- **Three-Tier Hint Escalation**:
  - **Tier 1 (Logic Clue)** — Identifies which slot changes from above, vowel vs. consonant, and alphabet half (`A–M` / `N–Z`).
  - **Tier 2 (Prune 6 Tiles)** — Marks 6 absent letters on the active rung keyboard and highlights the changed slot.
  - **Tier 3 (Reveal Letter)** — Locks the correct changed letter directly into the rung card.
- **Themes & Accessibility** — Switch live between **Dark Felt Baize** and **Warm Editorial Parchment**, and toggle **Colorblind High-Contrast** mode (Cobalt Blue / Orange palette across tiles, keyboard, and emoji share grids).
- **Spoiler-Free Sharing & PNG Export** — Copy a color-coded emoji result grid or download a standalone share card PNG rendered via HTML5 Canvas.
- **Tactile Feedback & Audio** — Compositor-only tile flip, pop, and shake animations paired with synthesized Web Audio API sound effects and a mute toggle.
- **Local Persistence** — Daily progress, streaks, guess distributions, theme, contrast, and Hard Mode preferences persist in `localStorage`.

---

## How to Play

1. **Choose a Mode** — Start the **Daily Puzzle**, replay past days from the **Archive**, or select **Quick / Standard / Expert** practice mode (with optional **Hard Mode**).
2. **Make a 1-Letter Step** — Use **Copy** to pre-fill a solved neighbor word, swap a single letter (live highlighting marks changed tiles), and press `Enter` or **Check**.
3. **Read Tile Feedback**:
   - **Exact** (Emerald / Cobalt in High-Contrast): Right letter in the right position.
   - **Shifted** (Amber / Orange in High-Contrast): Letter appears in this rung, wrong slot.
   - **Unused** (Slate): Not used in this rung.
4. **Share Your Result** — After completing a chain, copy the spoiler-free emoji grid or click **Download PNG** to save a shareable card.

### Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `A–Z` | Type letters into the active rung |
| `Enter` | Check the current rung |
| `Backspace` | Delete the active letter |
| `Tab` / `↑` / `↓` | Switch between unsolved bridge rungs |
| `←` / `→` | Move between tile slots |
| `/` | Unlock the next hint tier for the active rung |
| `Esc` | Pause / close active dialog |

---

## Project Structure

```text
├── docs/
│   ├── gameplay.gif                    # Animated gameplay preview (8 fps, optimized palette)
│   ├── gameplay.mp4                    # Full HD gameplay recording (1280×720 H.264)
│   └── screenshots/
│       ├── 01-title-screen.png         # Title screen (Dark Felt Baize)
│       ├── 02-gameplay-dark.png        # Active board with Hint Tier 1 & live diff
│       ├── 03-gameplay-light-contrast.png # Parchment light theme + Blue/Orange contrast
│       ├── 04-archive-calendar.png     # Daily Archive modal
│       └── 05-summary-share.png        # Chain Complete & spoiler-free share card
├── src/
│   ├── components/
│   │   ├── ChainBoard.tsx              # Variable-rung board, flips & live diff highlights
│   │   ├── HintPanel.tsx               # Neighbor copy & 3-tier hint trigger bar
│   │   ├── Modals.tsx                  # Archive, Rules, Stats, Pause, Summary & PNG export
│   │   ├── TileKeyboard.tsx            # Theme-aware per-rung keyboard
│   │   └── TitleScreen.tsx             # Full-viewport landing shell & settings menu
│   ├── data/
│   │   ├── puzzles.ts                  # 68 verified Quick / Standard / Expert chains
│   │   └── words.ts                    # Curated 4-letter English dictionary
│   └── utils/
│       ├── gameLogic.ts                # Chain validation, Hard Mode, hints & share builder
│       ├── sound.ts                    # Procedural Web Audio synthesizer
│       └── storage.ts                  # localStorage persistence for streaks & prefs
└── README.md
```

---

## Running Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser. To create a production build:

```bash
npm run build
```

---

## Tech Stack

- **React 19** + **TypeScript** + **Tailwind CSS v4**
- **Vite** for bundling and production builds
- **Lucide React** for UI icons
- **HTML5 Canvas** for standalone share card PNG generation
- **Web Audio API** for procedural sound effects
