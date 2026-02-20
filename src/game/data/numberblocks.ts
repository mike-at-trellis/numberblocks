// Colors matching the show for numbers 1-10.
// For 11-20, simplified single-color rendering using the ones digit's color.
const COLORS: Record<number, number> = {
    1:  0xff0000, // red
    2:  0xff8800, // orange
    3:  0xffdd00, // yellow
    4:  0x00aa00, // green
    5:  0x00aaff, // light blue / cyan (show-accurate)
    6:  0x8800cc, // purple
    7:  0x00aa00, // rainbow (fallback color: green, used for arms)
    8:  0xe846d5, // Pink
    9:  0x000088, // dark blue
    10: 0xffffff, // white
    11: 0xff0000, // red (ones digit = 1)
    12: 0xff8800, // orange (ones digit = 2)
    13: 0xffdd00, // yellow (ones digit = 3)
    14: 0x00aa00, // green (ones digit = 4)
    15: 0x00aaff, // light blue (ones digit = 5)
    16: 0x8800cc, // purple (ones digit = 6)
    17: 0x00aa00, // rainbow fallback (ones digit = 7)
    18: 0x9944cc, // purple (ones digit = 8)
    19: 0x000088, // dark blue (ones digit = 9)
    20: 0xffcc88, // apricot (special case)
};

// Rainbow colors for Numberblock 7 (bottom block to top block).
// Each of the 7 blocks gets a different rainbow color.
export const RAINBOW_COLORS: number[] = [
    0xff0000, // red (block 1, bottom)
    0xff8800, // orange (block 2)
    0xffdd00, // yellow (block 3)
    0x00aa00, // green (block 4)
    0x0055ff, // blue (block 5)
    0x4400aa, // indigo (block 6)
    0x8800cc, // violet (block 7, top)
];

export const GREYS: number[] = [
    0x999999,
    0x999999,
    0x999999,
    0x777777,
    0x777777,
    0x777777,
    0x555555,
    0x555555,
    0x555555,
];

/**
 * Returns an array of per-block colors for Numberblock n.
 * For most numbers, every block is the same color.
 * For 7, each block is a different rainbow color.
 */
export function getBlockColors(n: number): number[] {
    if (n === 7) {
        return RAINBOW_COLORS;
    }
    if (n === 9) {
        return GREYS;
    }
    const color = COLORS[n] ?? 0xcccccc;
    return new Array(n).fill(color);
}

// Show-faithful layouts for numbers 1-20
const LAYOUTS: Record<number, { cols: number; rows: number }> = {
    1:  { cols: 1, rows: 1 },
    2:  { cols: 1, rows: 2 },
    3:  { cols: 1, rows: 3 },
    4:  { cols: 2, rows: 2 },
    5:  { cols: 1, rows: 5 },
    6:  { cols: 2, rows: 3 },
    7:  { cols: 1, rows: 7 },
    8:  { cols: 2, rows: 4 },
    9:  { cols: 3, rows: 3 },
    10: { cols: 2, rows: 5 },
    11: { cols: 3, rows: 4 }, // 11 blocks in 3x4 grid (last spot empty)
    12: { cols: 3, rows: 4 },
    13: { cols: 3, rows: 5 }, // 13 blocks in 3x5 grid (2 empty)
    14: { cols: 2, rows: 7 },
    15: { cols: 3, rows: 5 },
    16: { cols: 4, rows: 4 },
    17: { cols: 3, rows: 6 }, // 17 blocks in 3x6 grid (1 empty)
    18: { cols: 3, rows: 6 },
    19: { cols: 4, rows: 5 }, // 19 blocks in 4x5 grid (1 empty)
    20: { cols: 2, rows: 10 },
};

/** Pixels per unit block */
export const BLOCK_SIZE = 40;

/** Pixels between blocks */
export const BLOCK_GAP = 2;

/** Maximum pixel height a Numberblock sprite should occupy (for scaling tall numbers) */
export const MAX_DISPLAY_HEIGHT = 240;

/** Returns the hex color for number n */
export function getColor(n: number): number {
    return COLORS[n] ?? 0xcccccc;
}

/** Returns columns and rows for number n */
export function getLayout(n: number): { cols: number; rows: number } {
    return LAYOUTS[n] ?? { cols: 1, rows: n };
}

/** Returns the block-area width in texture pixels for number n */
export function getBlockAreaWidth(n: number): number {
    const layout = getLayout(n);
    return layout.cols * (BLOCK_SIZE + BLOCK_GAP) - BLOCK_GAP;
}

/** Returns text color -- dark for light-colored numbers, white for dark */
export function getTextColor(n: number): string {
    const lightNumbers = [3, 10, 20]; // yellow, white, apricot
    if (lightNumbers.includes(n)) {
        return '#333333';
    }
    return '#ffffff';
}
