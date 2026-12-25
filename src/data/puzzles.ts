export type DifficultyTier = 'quick' | 'standard' | 'expert';

export interface PuzzleDefinition {
  id: number;
  title: string;
  tier: DifficultyTier;
  /**
   * Variable chain length:
   * - quick (3 bridge rungs): 5 words
   * - standard (4 bridge rungs): 6 words
   * - expert (5 bridge rungs): 7 words
   */
  words: string[];
}

export const DIFFICULTY_META: Record<
  DifficultyTier,
  {
    label: string;
    rungs: number;
    normalGuesses: number;
    hardGuesses: number;
    description: string;
  }
> = {
  quick: {
    label: 'Quick',
    rungs: 3,
    normalGuesses: 8,
    hardGuesses: 6,
    description: '3 bridge rungs',
  },
  standard: {
    label: 'Standard',
    rungs: 4,
    normalGuesses: 10,
    hardGuesses: 8,
    description: '4 bridge rungs',
  },
  expert: {
    label: 'Expert',
    rungs: 5,
    normalGuesses: 12,
    hardGuesses: 10,
    description: '5 bridge rungs',
  },
};

/** 36 Standard 4-rung daily & practice chains (6 words each) */
export const STANDARD_PUZZLES: PuzzleDefinition[] = [
  { id: 1, tier: 'standard', title: 'Frost to Flame', words: ['COLD', 'CORD', 'CARD', 'WARD', 'WARM', 'WORM'] },
  { id: 2, tier: 'standard', title: 'Top to Bottom', words: ['HEAD', 'HEAL', 'TEAL', 'TELL', 'TALL', 'TAIL'] },
  { id: 3, tier: 'standard', title: 'Dusk to Mosaic', words: ['DARK', 'PARK', 'PARE', 'PALE', 'TALE', 'TILE'] },
  { id: 4, tier: 'standard', title: 'Heart to Breeze', words: ['LOVE', 'LONE', 'LANE', 'LINE', 'WINE', 'WIND'] },
  { id: 5, tier: 'standard', title: 'Ember to Ash', words: ['FIRE', 'WIRE', 'WIPE', 'PIPE', 'PILE', 'PALE'] },
  { id: 6, tier: 'standard', title: 'Craft to Highway', words: ['WORK', 'FORK', 'FORM', 'FOAM', 'ROAM', 'ROAD'] },
  { id: 7, tier: 'standard', title: 'Touch to Meadow', words: ['HAND', 'BAND', 'BEND', 'SEND', 'SEED', 'WEED'] },
  { id: 8, tier: 'standard', title: 'Storm to Droplet', words: ['RAIN', 'GAIN', 'GRIN', 'GRIP', 'DRIP', 'DROP'] },
  { id: 9, tier: 'standard', title: 'Chapter to Twilight', words: ['BOOK', 'LOOK', 'LOCK', 'LUCK', 'DUCK', 'DUSK'] },
  { id: 10, tier: 'standard', title: 'Harbor Horizon', words: ['BLUE', 'GLUE', 'GLUT', 'GOUT', 'POUT', 'PORT'] },
  { id: 11, tier: 'standard', title: 'Gale to Hollow', words: ['WIND', 'MIND', 'MILD', 'MILE', 'MOLE', 'HOLE'] },
  { id: 12, tier: 'standard', title: 'Treasury Arrival', words: ['GOLD', 'HOLD', 'HOLE', 'HOME', 'COME', 'CAME'] },
  { id: 13, tier: 'standard', title: 'Sprint to Garden', words: ['FAST', 'LAST', 'LOST', 'MOST', 'MIST', 'MINT'] },
  { id: 14, tier: 'standard', title: 'Celestial Stage', words: ['STAR', 'STAY', 'SLAY', 'PLAY', 'PLAN', 'CLAN'] },
  { id: 15, tier: 'standard', title: 'Night Watch', words: ['MOON', 'SOON', 'SOOT', 'SHOT', 'SHOP', 'SHIP'] },
  { id: 16, tier: 'standard', title: 'Canopy Lantern', words: ['TREE', 'FREE', 'FLEE', 'FLEW', 'FLOW', 'GLOW'] },
  { id: 17, tier: 'standard', title: 'Deep Current', words: ['FISH', 'WISH', 'WASH', 'CASH', 'CASE', 'CAVE'] },
  { id: 18, tier: 'standard', title: 'Winter Quiet', words: ['SNOW', 'SHOW', 'SHOT', 'SOOT', 'SORT', 'SOFT'] },
  { id: 19, tier: 'standard', title: 'Hourglass Drift', words: ['TIME', 'TIDE', 'WIDE', 'WIRE', 'WORE', 'MORE'] },
  { id: 20, tier: 'standard', title: 'Chime to Canvas', words: ['BELL', 'BALL', 'CALL', 'CALM', 'PALM', 'PALE'] },
  { id: 21, tier: 'standard', title: 'Germination', words: ['SEED', 'FEED', 'FEEL', 'FELL', 'CELL', 'CALL'] },
  { id: 22, tier: 'standard', title: 'Brine to Echo', words: ['SALT', 'HALT', 'HALL', 'TALL', 'TAIL', 'WAIL'] },
  { id: 23, tier: 'standard', title: 'Forest Crown', words: ['RING', 'KING', 'KIND', 'MIND', 'MINE', 'PINE'] },
  { id: 24, tier: 'standard', title: 'Petal & Harbor', words: ['ROSE', 'LOSE', 'LOST', 'POST', 'PORT', 'PART'] },
  { id: 25, tier: 'standard', title: 'Boardroom Table', words: ['GAME', 'SAME', 'SOME', 'COME', 'CONE', 'BONE'] },
  { id: 26, tier: 'standard', title: 'River Passage', words: ['BOAT', 'COAT', 'COAL', 'GOAL', 'GOAD', 'GLAD'] },
  { id: 27, tier: 'standard', title: 'Harvest Crossing', words: ['LEAF', 'LEAN', 'MEAN', 'MEAT', 'BEAT', 'BOAT'] },
  { id: 28, tier: 'standard', title: 'Ballad Refrain', words: ['SONG', 'LONG', 'LONE', 'BONE', 'BORE', 'MORE'] },
  { id: 29, tier: 'standard', title: 'Threshold Entry', words: ['DOOR', 'POOR', 'POOL', 'COOL', 'COAL', 'COAT'] },
  { id: 30, tier: 'standard', title: 'First Light', words: ['DAWN', 'DOWN', 'TOWN', 'TORN', 'WORN', 'WORK'] },
  { id: 31, tier: 'standard', title: 'Trail Compass', words: ['DUST', 'MUST', 'MIST', 'LIST', 'LIFT', 'LEFT'] },
  { id: 32, tier: 'standard', title: 'Timber Ridge', words: ['PACK', 'BACK', 'BARK', 'BARN', 'BORN', 'HORN'] },
  { id: 33, tier: 'standard', title: 'Iron & Timber', words: ['WOLF', 'GOLF', 'GOLD', 'BOLD', 'BOLT', 'BELT'] },
  { id: 34, tier: 'standard', title: 'Lantern Ridge', words: ['CAMP', 'CAME', 'TAME', 'TIME', 'DIME', 'DOME'] },
  { id: 35, tier: 'standard', title: 'Riverstone', words: ['ROCK', 'SOCK', 'SOAK', 'SOAP', 'SLAP', 'SLIP'] },
  { id: 36, tier: 'standard', title: 'Pond to Relay', words: ['FROG', 'FROM', 'PROM', 'PRAM', 'TRAM', 'TEAM'] },
];

/** 16 Quick 3-rung practice chains (5 words each) */
export const QUICK_PUZZLES: PuzzleDefinition[] = [
  { id: 101, tier: 'quick', title: 'Frost to Warmth', words: ['COLD', 'CORD', 'CARD', 'WARD', 'WARM'] },
  { id: 102, tier: 'quick', title: 'Crown to Height', words: ['HEAD', 'HEAL', 'TEAL', 'TELL', 'TALL'] },
  { id: 103, tier: 'quick', title: 'Shadow to Story', words: ['DARK', 'PARK', 'PARE', 'PALE', 'TALE'] },
  { id: 104, tier: 'quick', title: 'Vow to Vintage', words: ['LOVE', 'LONE', 'LANE', 'LINE', 'WINE'] },
  { id: 105, tier: 'quick', title: 'Spark to Stack', words: ['FIRE', 'WIRE', 'WIPE', 'PIPE', 'PILE'] },
  { id: 106, tier: 'quick', title: 'Labor to Drift', words: ['WORK', 'FORK', 'FORM', 'FOAM', 'ROAM'] },
  { id: 107, tier: 'quick', title: 'Palm to Grain', words: ['HAND', 'BAND', 'BEND', 'SEND', 'SEED'] },
  { id: 108, tier: 'quick', title: 'Cloud to Mist', words: ['RAIN', 'GAIN', 'GRIN', 'GRIP', 'DRIP'] },
  { id: 109, tier: 'quick', title: 'Tome to Mallard', words: ['BOOK', 'LOOK', 'LOCK', 'LUCK', 'DUCK'] },
  { id: 110, tier: 'quick', title: 'Breeze to Burrow', words: ['WIND', 'MIND', 'MILD', 'MILE', 'MOLE'] },
  { id: 111, tier: 'quick', title: 'Coin to Hearth', words: ['GOLD', 'HOLD', 'HOLE', 'HOME', 'COME'] },
  { id: 112, tier: 'quick', title: 'Pace to Haze', words: ['FAST', 'LAST', 'LOST', 'MOST', 'MIST'] },
  { id: 113, tier: 'quick', title: 'Orbit to Blueprint', words: ['STAR', 'STAY', 'SLAY', 'PLAY', 'PLAN'] },
  { id: 114, tier: 'quick', title: 'Lunar to Market', words: ['MOON', 'SOON', 'SOOT', 'SHOT', 'SHOP'] },
  { id: 115, tier: 'quick', title: 'Oak to Stream', words: ['TREE', 'FREE', 'FLEE', 'FLEW', 'FLOW'] },
  { id: 116, tier: 'quick', title: 'Tide to Ledger', words: ['FISH', 'WISH', 'WASH', 'CASH', 'CASE'] },
];

/** 16 Expert 5-rung practice chains (7 words each) */
export const EXPERT_PUZZLES: PuzzleDefinition[] = [
  { id: 201, tier: 'expert', title: 'Winter to Silk', words: ['COLD', 'CORD', 'CARD', 'WARD', 'WARM', 'WORM', 'WORK'] },
  { id: 202, tier: 'expert', title: 'Crown to Sail', words: ['HEAD', 'HEAL', 'TEAL', 'TELL', 'TALL', 'TAIL', 'SAIL'] },
  { id: 203, tier: 'expert', title: 'Night to Wave', words: ['DARK', 'PARK', 'PARE', 'PALE', 'TALE', 'TILE', 'TIDE'] },
  { id: 204, tier: 'expert', title: 'Heart to Thought', words: ['LOVE', 'LONE', 'LANE', 'LINE', 'WINE', 'WIND', 'MIND'] },
  { id: 205, tier: 'expert', title: 'Ember to Grove', words: ['FIRE', 'WIRE', 'WIPE', 'PIPE', 'PILE', 'PALE', 'PALM'] },
  { id: 206, tier: 'expert', title: 'Anvil to Shore', words: ['WORK', 'FORK', 'FORM', 'FOAM', 'ROAM', 'ROAD', 'LOAD'] },
  { id: 207, tier: 'expert', title: 'Touch to Clover', words: ['HAND', 'BAND', 'BEND', 'SEND', 'SEED', 'WEED', 'WEEK'] },
  { id: 208, tier: 'expert', title: 'Squall to Harvest', words: ['RAIN', 'GAIN', 'GRIN', 'GRIP', 'DRIP', 'DROP', 'CROP'] },
  { id: 209, tier: 'expert', title: 'Folio to Quarry', words: ['BOOK', 'LOOK', 'LOCK', 'LUCK', 'DUCK', 'DUSK', 'DESK'] },
  { id: 210, tier: 'expert', title: 'Azure to Shelter', words: ['BLUE', 'GLUE', 'GLUT', 'GOUT', 'POUT', 'PORT', 'FORT'] },
  { id: 211, tier: 'expert', title: 'Tempest to Hearth', words: ['WIND', 'MIND', 'MILD', 'MILE', 'MOLE', 'HOLE', 'HOME'] },
  { id: 212, tier: 'expert', title: 'Bullion to Summit', words: ['GOLD', 'HOLD', 'HOLE', 'HOME', 'COME', 'CAME', 'CAMP'] },
  { id: 213, tier: 'expert', title: 'Quick to Cloak', words: ['FAST', 'LAST', 'LOST', 'MOST', 'MIST', 'MINT', 'TINT'] },
  { id: 214, tier: 'expert', title: 'Comet to Banner', words: ['STAR', 'STAY', 'SLAY', 'PLAY', 'PLAN', 'CLAN', 'CLAM'] },
  { id: 215, tier: 'expert', title: 'Eclipse to Blade', words: ['MOON', 'SOON', 'SOOT', 'SHOT', 'SHOP', 'SHIP', 'WHIP'] },
  { id: 216, tier: 'expert', title: 'Forest to Meadow', words: ['TREE', 'FREE', 'FLEE', 'FLEW', 'FLOW', 'GLOW', 'SLOW'] },
];

export const PUZZLE_BANK: PuzzleDefinition[] = STANDARD_PUZZLES;

export function getPuzzlesByTier(tier: DifficultyTier): PuzzleDefinition[] {
  if (tier === 'quick') return QUICK_PUZZLES;
  if (tier === 'expert') return EXPERT_PUZZLES;
  return STANDARD_PUZZLES;
}
