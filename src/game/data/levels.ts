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
    bonusStars?: { x: number; y: number }[];
    goal: GoalDef;
    groundGaps?: { x: number; width: number }[];
}

const GROUND_Y = 700;

export const LEVEL_DATA: Record<number, LevelData> = {
    // Level 1: "The First Floor" -- doubled length, 2 gates, gentle intro
    // Puzzle: combine 1+2=3, pass gate, find NPC(1), combine 3+1=4, pass second gate
    1: {
        id: 1,
        worldWidth: 3200,
        groundY: GROUND_Y,
        playerStart: { x: 100, n: 1 },
        platforms: [
            { x: 1400, y: GROUND_Y - 52, width: 180, oneWay: true },
        ],
        npcs: [
            { n: 2, x: 600 },
            { n: 1, x: 1700 },
        ],
        gates: [
            { type: 'doorway', x: 1100, requiredNumber: 3 },
            { type: 'doorway', x: 2300, requiredNumber: 4 },
        ],
        stars: [
            { x: 1300, y: GROUND_Y - 40, gateIndex: 0 },
            { x: 2500, y: GROUND_Y - 40, gateIndex: 1 },
        ],
        bonusStars: [
            { x: 400, y: GROUND_Y - 100 },
            { x: 1400, y: GROUND_Y - 90 },
        ],
        goal: { x: 2900 },
    },

    // Level 2: "Five Comes Alive" -- doubled, 3 gates, square gate concept
    // Puzzle: combine 1+3=4, pass doorway(4), combine 4+1=5, pass doorway(5), pass square gate(4 required, but player is 5 -- must split!)
    // Actually simpler: combine 1+3=4, pass first doorway, then pick up NPC(1) to become 5, pass second gate, then square gate accepts 4 or 9 -- player must split 5->4+1
    // Redesign: combine 1+3=4, pass doorway(4), walk further, find NPC(1), combine 4+1=5, pass doorway(5), find NPC(4), no need -- just pass square gate (player is 5 but need square)
    // Keep it simpler for level 2: combine 1+3=4, pass doorway(4), find platform, pass square gate requiring 4 (player IS 4 so passes), then find NPC(1), combine to 5, pass doorway(5)
    2: {
        id: 2,
        worldWidth: 4000,
        groundY: GROUND_Y,
        playerStart: { x: 100, n: 1 },
        platforms: [
            { x: 1500, y: GROUND_Y - 52, width: 180, oneWay: true },
            { x: 2800, y: GROUND_Y - 52, width: 180, oneWay: true },
        ],
        npcs: [
            { n: 3, x: 500 },
            { n: 1, x: 1800 },
        ],
        gates: [
            { type: 'doorway', x: 1100, requiredNumber: 4 },
            { type: 'square', x: 2200, requiredNumber: 4 },
            { type: 'doorway', x: 3200, requiredNumber: 5 },
        ],
        stars: [
            { x: 1300, y: GROUND_Y - 40, gateIndex: 0 },
            { x: 2400, y: GROUND_Y - 40, gateIndex: 1 },
            { x: 3400, y: GROUND_Y - 40, gateIndex: 2 },
        ],
        bonusStars: [
            { x: 800, y: GROUND_Y - 100 },
            { x: 2800, y: GROUND_Y - 90 },
        ],
        goal: { x: 3600 },
    },

    // Level 3: "Dice and Rainbows" -- doubled, 3 gates
    // REDESIGNED (Issue 12): gate requires 6, then conditional platform requires 3 (not 6!)
    // Puzzle: combine 2+4=6, pass doorway(6), then must split 6->3+3 to cross conditional platform(3),
    //         then find NPC(4) on other side, combine 3+4=7, pass doorway(7)
    // DECOY: NPC(3) early -- combining 2+3=5 is wrong for gate(6)
    3: {
        id: 3,
        worldWidth: 3600,
        groundY: GROUND_Y,
        playerStart: { x: 100, n: 2 },
        platforms: [
            { x: 1800, y: GROUND_Y - 52, width: 180, oneWay: true },
        ],
        npcs: [
            { n: 3, x: 350 },
            { n: 4, x: 550 },
            { n: 4, x: 2200 },
        ],
        gates: [
            { type: 'doorway', x: 1000, requiredNumber: 6 },
            { type: 'conditional-platform', x: 1500, requiredNumber: 3, width: 250, platformY: GROUND_Y - 80 },
            { type: 'doorway', x: 2800, requiredNumber: 7 },
        ],
        stars: [
            { x: 1200, y: GROUND_Y - 40, gateIndex: 0 },
            { x: 1600, y: GROUND_Y - 120, gateIndex: 1 },
            { x: 3000, y: GROUND_Y - 40, gateIndex: 2 },
        ],
        bonusStars: [
            { x: 700, y: GROUND_Y - 100 },
            { x: 1800, y: GROUND_Y - 90 },
        ],
        goal: { x: 3300 },
        groundGaps: [
            { x: 1500, width: 500 },
        ],
    },

    // Level 4: "Super Blocks" -- 5 gates, long level
    // Puzzle: start as 3, combine 3+5=8, pass doorway(8),
    //         split 8->4+4, pass square(4), find NPC(1), combine 4+1=5,
    //         pass doorway(5), cross platform(5) over gap,
    //         find NPC(3), combine 5+3=8, pass doorway(8)
    4: {
        id: 4,
        worldWidth: 8800,
        groundY: GROUND_Y,
        playerStart: { x: 100, n: 3 },
        platforms: [
            { x: 1500, y: GROUND_Y - 52, width: 150, oneWay: true },
            { x: 4000, y: GROUND_Y - 52, width: 180, oneWay: true },
            { x: 5400, y: GROUND_Y - 52, width: 150, oneWay: true },
            { x: 6200, y: GROUND_Y - 52, width: 180, oneWay: true },
            { x: 7600, y: GROUND_Y - 52, width: 150, oneWay: true },
        ],
        npcs: [
            { n: 2, x: 600 },
            { n: 5, x: 900 },
            { n: 1, x: 3200 },
            { n: 4, x: 3400 },
            { n: 3, x: 5600 },
            { n: 2, x: 5900 },
        ],
        gates: [
            { type: 'doorway', x: 2000, requiredNumber: 8 },
            { type: 'square', x: 2800, requiredNumber: 4 },
            { type: 'doorway', x: 3600, requiredNumber: 5 },
            { type: 'conditional-platform', x: 4800, requiredNumber: 5, width: 250, platformY: GROUND_Y - 80 },
            { type: 'doorway', x: 6800, requiredNumber: 8 },
        ],
        stars: [
            { x: 2200, y: GROUND_Y - 40, gateIndex: 0 },
            { x: 3000, y: GROUND_Y - 40, gateIndex: 1 },
            { x: 3800, y: GROUND_Y - 40, gateIndex: 2 },
            { x: 4950, y: GROUND_Y - 120, gateIndex: 3 },
        ],
        bonusStars: [
            { x: 1500, y: GROUND_Y - 100 },
            { x: 4000, y: GROUND_Y - 90 },
            { x: 5800, y: GROUND_Y - 100 },
            { x: 7600, y: GROUND_Y - 90 },
        ],
        goal: { x: 8200 },
        groundGaps: [
            { x: 4800, width: 500 },
        ],
    },

    // Level 5: "Blast Off!" -- 6 gates, longest level
    // Puzzle: start as 4, combine 4+6=10, pass doorway(10),
    //         split 10->9+1, pass square(9), cross platform(9) over gap,
    //         find NPC(1), combine 9+1=10, pass doorway(10),
    //         cross platform(10) over gap, pass doorway(10)
    5: {
        id: 5,
        worldWidth: 10000,
        groundY: GROUND_Y,
        playerStart: { x: 100, n: 4 },
        platforms: [
            { x: 1600, y: GROUND_Y - 52, width: 150, oneWay: true },
            { x: 3200, y: GROUND_Y - 52, width: 150, oneWay: true },
            { x: 7000, y: GROUND_Y - 52, width: 180, oneWay: true },
            { x: 7800, y: GROUND_Y - 52, width: 150, oneWay: true },
            { x: 8800, y: GROUND_Y - 52, width: 150, oneWay: true },
        ],
        npcs: [
            { n: 5, x: 600 },
            { n: 6, x: 1000 },
            { n: 1, x: 5200 },
            { n: 3, x: 5500 },
            { n: 2, x: 7400 },
        ],
        gates: [
            { type: 'doorway', x: 2200, requiredNumber: 10 },
            { type: 'square', x: 3800, requiredNumber: 9 },
            { type: 'conditional-platform', x: 4600, requiredNumber: 9, width: 250, platformY: GROUND_Y - 80 },
            { type: 'doorway', x: 5800, requiredNumber: 10 },
            { type: 'conditional-platform', x: 6600, requiredNumber: 10, width: 250, platformY: GROUND_Y - 80 },
            { type: 'doorway', x: 8200, requiredNumber: 10 },
        ],
        stars: [
            { x: 2450, y: GROUND_Y - 40, gateIndex: 0 },
            { x: 4050, y: GROUND_Y - 40, gateIndex: 1 },
            { x: 6000, y: GROUND_Y - 40, gateIndex: 3 },
            { x: 6750, y: GROUND_Y - 120, gateIndex: 4 },
        ],
        bonusStars: [
            { x: 700, y: GROUND_Y - 100 },
            { x: 3200, y: GROUND_Y - 90 },
            { x: 5500, y: GROUND_Y - 100 },
            { x: 7800, y: GROUND_Y - 90 },
        ],
        goal: { x: 9200 },
        groundGaps: [
            { x: 4600, width: 500 },
            { x: 6600, width: 500 },
        ],
    },
};
