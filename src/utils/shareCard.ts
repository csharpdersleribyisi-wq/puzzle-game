import { DIFFICULTY_META, type PuzzleDefinition } from '../data/puzzles';
import type { RungGuess, RungHintState, TileState } from './gameLogic';

export interface ShareCardParams {
  mode: 'daily' | 'archive' | 'practice';
  puzzleNumber: number;
  puzzle: PuzzleDefinition;
  won: boolean;
  totalGuesses: number;
  maxGuesses: number;
  hardMode: boolean;
  theme: 'dark' | 'light';
  highContrast: boolean;
  rungGuesses: RungGuess[][];
  rungHints: RungHintState[];
  currentStreak: number;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Generates a high-DPI, theme-matched, spoiler-free multi-attempt PNG data URL
 * displaying every attempt's tiles per rung.
 */
export function renderShareCardDataUrl(params: ShareCardParams): string {
  const {
    mode,
    puzzleNumber,
    puzzle,
    won,
    totalGuesses,
    maxGuesses,
    hardMode,
    theme,
    highContrast,
    rungGuesses,
    rungHints,
    currentStreak,
  } = params;

  const isLight = theme === 'light';
  const palette = isLight
    ? {
        bg: '#ede7da',
        card: '#f8f5ef',
        border: '#cfc5b2',
        accent: '#9e620d',
        heading: '#101e18',
        text: '#2e4239',
        muted: '#53665d',
        anchorBg: '#183027',
        anchorText: '#f7f3eb',
        absent: '#c9c1b2',
        exact: highContrast ? '#0f5f94' : '#136f50',
        present: highContrast ? '#c95200' : '#b4600e',
        divider: 'rgba(20, 35, 29, 0.14)',
        rowBg: '#f1ece1',
      }
    : {
        bg: '#0b1c16',
        card: '#0f241c',
        border: 'rgba(229, 184, 92, 0.45)',
        accent: '#e5b85c',
        heading: '#f8f5ee',
        text: '#d4dfd9',
        muted: '#9eb1a7',
        anchorBg: '#f4efe6',
        anchorText: '#11241c',
        absent: '#243a31',
        exact: highContrast ? '#146ca4' : '#127053',
        present: highContrast ? '#d95f02' : '#b46914',
        divider: 'rgba(255, 255, 255, 0.1)',
        rowBg: '#0b1c16',
      };

  const tileColor = (state: TileState) => {
    if (state === 'exact') return palette.exact;
    if (state === 'present') return palette.present;
    return palette.absent;
  };

  // Compute dynamic width so multi-attempt rows never clip
  const maxAttemptsOnRung = Math.max(1, ...rungGuesses.map((g) => g.length));
  const tileSize = 20;
  const tileGap = 4;
  const attemptWidth = tileSize * 4 + tileGap * 3;
  const attemptGap = 12;
  const visibleAttempts = Math.min(maxAttemptsOnRung, 5);
  const gridWidth = visibleAttempts * attemptWidth + Math.max(0, visibleAttempts - 1) * attemptGap;

  const logicalW = Math.max(520, 148 + gridWidth + 56);
  const rowHeight = 42;
  const rowGap = 10;
  const boardH = rungGuesses.length * rowHeight + Math.max(0, rungGuesses.length - 1) * rowGap;
  const logicalH = 264 + boardH;
  const scale = 2;

  const canvas = document.createElement('canvas');
  canvas.width = logicalW * scale;
  canvas.height = logicalH * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.scale(scale, scale);

  // Outer backdrop
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, logicalW, logicalH);

  // Subtle elevated tabletop card
  const pad = 20;
  drawRoundedRect(ctx, pad, pad, logicalW - pad * 2, logicalH - pad * 2, 16);
  ctx.fillStyle = palette.card;
  ctx.fill();
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const left = 44;
  const right = logicalW - 44;

  // Brand lockup
  drawRoundedRect(ctx, left, 44, 28, 28, 6);
  ctx.fillStyle = palette.anchorBg;
  ctx.fill();
  ctx.fillStyle = palette.anchorText;
  ctx.font = '700 15px Fraunces, Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('L', left + 14, 58.5);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = palette.heading;
  ctx.font = '700 26px Fraunces, Georgia, serif';
  ctx.fillText('Lexilink', left + 38, 66);

  // Mode / Number badge (right aligned)
  const hardStar = hardMode ? ' · HARD*' : '';
  const modeText =
    mode === 'daily'
      ? `DAILY #${puzzleNumber}${hardStar}`
      : mode === 'archive'
        ? `ARCHIVE #${puzzleNumber}${hardStar}`
        : `${DIFFICULTY_META[puzzle.tier].label.toUpperCase()}${hardStar}`;
  ctx.textAlign = 'right';
  ctx.fillStyle = palette.accent;
  ctx.font = '700 13px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(modeText, right, 62);

  // Subtitle stats line
  const totalHints = rungHints.reduce((acc, h) => acc + h.tier, 0);
  const scoreStr = won ? `${totalGuesses}/${maxGuesses}` : `X/${maxGuesses}`;
  const hintStr = totalHints === 0 ? '0 Hints' : `${totalHints} ${totalHints === 1 ? 'Hint' : 'Hints'}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = palette.text;
  ctx.font = '600 14px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`${scoreStr} Guesses  ·  ${hintStr}  ·  Streak ${currentStreak}`, left, 98);

  // Endpoints spoiler-free header
  const startWord = puzzle.words[0];
  const goalWord = puzzle.words[puzzle.words.length - 1];
  ctx.textAlign = 'right';
  ctx.fillStyle = palette.heading;
  ctx.font = '700 14px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(`${startWord} → ${goalWord}`, right, 98);

  // Divider
  ctx.beginPath();
  ctx.moveTo(left, 118);
  ctx.lineTo(right, 118);
  ctx.strokeStyle = palette.divider;
  ctx.lineWidth = 1;
  ctx.stroke();

  // Multi-attempt rows per bridge rung
  let y = 136;
  rungGuesses.forEach((guesses, rIdx) => {
    drawRoundedRect(ctx, left, y, right - left, rowHeight, 10);
    ctx.fillStyle = palette.rowBg;
    ctx.fill();
    ctx.strokeStyle = palette.divider;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Rung label
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = palette.muted;
    ctx.font = '700 12px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(`R${rIdx + 1}`, left + 14, y + rowHeight / 2);

    // Hint tag on right
    const hTier = rungHints[rIdx]?.tier || 0;
    if (hTier > 0) {
      ctx.textAlign = 'right';
      ctx.fillStyle = palette.accent;
      ctx.font = '700 11px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(`H${hTier}`, right - 14, y + rowHeight / 2);
    }

    // Attempts side-by-side
    const listToDraw = guesses.slice(-visibleAttempts);
    let x = left + 52;
    const ty = y + (rowHeight - tileSize) / 2;

    if (listToDraw.length === 0) {
      for (let i = 0; i < 4; i += 1) {
        drawRoundedRect(ctx, x + i * (tileSize + tileGap), ty, tileSize, tileSize, 4);
        ctx.fillStyle = palette.absent;
        ctx.fill();
      }
    } else {
      listToDraw.forEach((g) => {
        for (let i = 0; i < 4; i += 1) {
          drawRoundedRect(ctx, x + i * (tileSize + tileGap), ty, tileSize, tileSize, 4);
          ctx.fillStyle = tileColor(g.states[i]);
          ctx.fill();
        }
        x += attemptWidth + attemptGap;
      });
    }

    y += rowHeight + rowGap;
  });

  // Footer
  ctx.textBaseline = 'alphabetic';
  const footerY = logicalH - 44;
  ctx.beginPath();
  ctx.moveTo(left, footerY - 22);
  ctx.lineTo(right, footerY - 22);
  ctx.strokeStyle = palette.divider;
  ctx.lineWidth = 1;
  ctx.stroke();

  // Color legend squares
  const legendItems: { label: string; color: string }[] = [
    { label: 'Exact', color: palette.exact },
    { label: 'Shifted', color: palette.present },
    { label: 'Unused', color: palette.absent },
  ];
  let lx = left;
  ctx.font = '500 11px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'left';
  legendItems.forEach((item) => {
    drawRoundedRect(ctx, lx, footerY - 9, 10, 10, 2);
    ctx.fillStyle = item.color;
    ctx.fill();
    ctx.fillStyle = palette.muted;
    ctx.fillText(item.label, lx + 14, footerY);
    lx += ctx.measureText(item.label).width + 28;
  });

  ctx.textAlign = 'right';
  ctx.fillStyle = palette.muted;
  ctx.font = '500 11px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    `${highContrast ? 'High-Contrast · ' : ''}${isLight ? 'Parchment' : 'Felt'} Edition`,
    right,
    footerY
  );

  return canvas.toDataURL('image/png');
}
