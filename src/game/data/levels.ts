export interface GateDef {
    type: 'doorway' | 'square' | 'conditional-platform';
    x: number;
    requiredNumber: number;
    width?: number;
    platformY?: number;
}

export interface StarDef {
    x: number;
    y: number;
    gateIndex: number;
}

export interface NPCDef {
    n: number;
    x: number;
}

export interface PlatformDef {
    x: number;
    y: number;
    width: number;
    oneWay?: boolean;
}

export interface GoalDef {
    x: number;
}

export interface LevelData {
    id: number;
    worldWidth: number;
    groundY: number;
    playerStart: { x: number; n: number };
    platforms: PlatformDef[];
    npcs: NPCDef[];
    gates: GateDef[];
    stars: StarDef[];
    goal: GoalDef;
    groundGaps?: { x: number; width: number }[];
}

const GROUND_Y = 700;

export const LEVEL_DATA: Record<number, LevelData> = {
    // Level 1: "The First Floor" (1 gate, ~2 min)
    1: {
        id: 1,
        worldWidth: 1600,
        groundY: GROUND_Y,
        playerStart: { x: 100, n: 1 },
        platforms: [],
        npcs: [
            { n: 2, x: 400 },
        ],
        gates: [
            { type: 'doorway', x: 800, requiredNumber: 3 },
        ],
        stars: [
            { x: 850, y: GROUND_Y - 40, gateIndex: 0 },
        ],
        goal: { x: 1200 },
    },

    // Level 2: "Five Comes Alive" (2 gates, ~2.5 min)
    2: {
        id: 2,
        worldWidth: 2000,
        groundY: GROUND_Y,
        playerStart: { x: 100, n: 1 },
        platforms: [
            { x: 1000, y: GROUND_Y - 52, width: 180, oneWay: true },
        ],
        npcs: [
            { n: 3, x: 350 },
            { n: 1, x: 900 },
        ],
        gates: [
            { type: 'doorway', x: 700, requiredNumber: 4 },
            { type: 'square', x: 1200, requiredNumber: 4 },
        ],
        stars: [
            { x: 750, y: GROUND_Y - 40, gateIndex: 0 },
            { x: 1250, y: GROUND_Y - 40, gateIndex: 1 },
        ],
        goal: { x: 1600 },
    },

    // Level 3: "Dice and Rainbows" (2 gates, ~3 min)
    3: {
        id: 3,
        worldWidth: 1800,
        groundY: GROUND_Y,
        playerStart: { x: 100, n: 2 },
        platforms: [],
        npcs: [
            { n: 4, x: 400 },
        ],
        gates: [
            { type: 'doorway', x: 800, requiredNumber: 6 },
            { type: 'conditional-platform', x: 1100, requiredNumber: 6, platformY: GROUND_Y - 80 },
        ],
        stars: [
            { x: 850, y: GROUND_Y - 40, gateIndex: 0 },
            { x: 1150, y: GROUND_Y - 120, gateIndex: 1 },
        ],
        goal: { x: 1500 },
        groundGaps: [
            { x: 1050, width: 200 },
        ],
    },

    // Level 4: "Super Blocks" (3 gates, ~3.5 min)
    // Puzzle: combine 3+5=8, pass 8-gate, split 8->5+3 (keep 5), pass 5-gate, cross 5-platform
    4: {
        id: 4,
        worldWidth: 2200,
        groundY: GROUND_Y,
        playerStart: { x: 100, n: 3 },
        platforms: [],
        npcs: [
            { n: 5, x: 350 },
        ],
        gates: [
            { type: 'doorway', x: 700, requiredNumber: 8 },
            { type: 'doorway', x: 1300, requiredNumber: 5 },
            { type: 'conditional-platform', x: 1600, requiredNumber: 5, platformY: GROUND_Y - 80 },
        ],
        stars: [
            { x: 750, y: GROUND_Y - 40, gateIndex: 0 },
            { x: 1350, y: GROUND_Y - 40, gateIndex: 1 },
        ],
        goal: { x: 1900 },
        groundGaps: [
            { x: 1550, width: 180 },
        ],
    },

    // Level 5: "Blast Off!" (3 gates, ~4 min)
    // Puzzle: combine 4+6=10, pass 10-gate, split 10->9+1 (keep 9), pass 9-square-gate,
    //         combine 9+NPC(1)=10, conditional platform appears, cross to goal
    5: {
        id: 5,
        worldWidth: 2500,
        groundY: GROUND_Y,
        playerStart: { x: 100, n: 4 },
        platforms: [],
        npcs: [
            { n: 6, x: 400 },
            { n: 1, x: 1500 },
        ],
        gates: [
            { type: 'doorway', x: 800, requiredNumber: 10 },
            { type: 'square', x: 1400, requiredNumber: 9 },
            { type: 'conditional-platform', x: 1800, requiredNumber: 10, platformY: GROUND_Y - 80 },
        ],
        stars: [
            { x: 850, y: GROUND_Y - 40, gateIndex: 0 },
            { x: 1450, y: GROUND_Y - 40, gateIndex: 1 },
            { x: 1850, y: GROUND_Y - 120, gateIndex: 2 },
        ],
        goal: { x: 2200 },
        groundGaps: [
            { x: 1750, width: 200 },
        ],
    },
};
