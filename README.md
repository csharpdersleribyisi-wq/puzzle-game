# Lexilink — Daily Word-Chain & Tile-Logic Puzzle

Lexilink is a polished, professional daily word-chain and tile-logic puzzle game inspired by classic deduction games like Wordle and Word Ladders. Players bridge a **Start** word to a **Goal** word through a sequence of 4-letter intermediate bridge rungs, where each rung must differ by **exactly one letter** from its neighbor.

---

## ✨ Key Features & Gameplay Craft

1. **Flexible Difficulty Tiers**:
   - **Quick (3 Bridge Rungs / 5 Words)**
   - **Standard (4 Bridge Rungs / 6 Words)**
   - **Expert (5 Bridge Rungs / 7 Words)**
2. **Deterministic Daily Puzzles & Archive**:
   - A new daily chain every 24 hours synced to local date.
   - **Daily Archive Calendar** allowing players to replay any past daily puzzle.
3. **Hard Mode**:
   - Enforces discovered exact and present tiles on subsequent guesses for maximum deduction rigor.
4. **Live Changed-Letter Draft Highlighting**:
   - As you type or tap letters on the active rung, the board instantly highlights which slot(s) differ from adjacent neighbor words.
5. **Three-Tier Hint System**:
   - **Tier 1**: Logic clue (vowel/consonant, alphabet half, slot).
   - **Tier 2**: Prune 6 unused keyboard letters.
   - **Tier 3**: Reveal and lock the exact mutated letter in the slot.
6. **Tactile Board & Card Animations**:
   - Compositor-only 3D tile flips, pop scaling, and smooth shake feedback on invalid submissions.
7. **Procedural Web Audio FX**:
   - Gentle synthesized oscillator chimes for tile taps, card flips, hint unlocks, and victory fanfares (with a master mute toggle).
8. **Spoiler-Free Result Sharing & PNG Export**:
   - Copy spoiler-free emoji grids (with Light/Dark and Colorblind High-Contrast support).
   - **Downloadable Share Card PNG** generator for high-resolution sharing.
9. **Dual Themes & Accessibility**:
   - **Dark Felt Baize** vs. **Warm Editorial Parchment** theme toggle.
   - **Colorblind High-Contrast Mode** (Blue/Orange).

---

## 📸 Screenshots & Visual Design

### Title Screen & Tabletop Arena
- Immersive top-down tabletop baize/parchment aesthetic with calm negative space, live preview chain, and quick-access settings.

### Interactive Chain Board
- Clear anchor cards (Start & Goal) with ivory letterpress tiles and bridge rung cards displaying exact/shifted tile feedback and live goal-overlap counters.

---

## 🎥 Gameplay Video Walkthrough

> *Tip: To experience Lexilink live, run `npm run dev` and open `http://localhost:3000`.*

1. **Select Start Word or Neighbor**: Use the **Copy** shortcut to load the neighbor word above or below, then type or tap the letter you want to change.
2. **Observe Tile Feedback**: Green = Exact match with goal word; Yellow = Shifted letter; Gray = Unused letter.
3. **Check Rung & Advance**: Press `Enter` or tap **Check** to validate your 1-letter step. Solved rungs lock in place and automatically advance your cursor.
4. **Share Your Victory**: Copy your spoiler-free emoji grid or download a custom share card PNG.

---

## 🛠️ Tech Stack & Architecture

- **React 19** + **TypeScript** + **Tailwind CSS v4**
- **Vite** bundler with lightning-fast HMR and build optimizations.
- **HTML5 Canvas** for standalone PNG badge generation.
- **Web Audio API** for zero-latency procedural sound effects.
- **LocalStorage** persistence for streaks, guess distributions, and daily progress.
