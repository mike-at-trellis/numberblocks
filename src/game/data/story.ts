export interface CutscenePanel {
    narration: string;
    numberblocks: number[];
    background: number;
}

export interface LevelStory {
    id: number;
    title: string;
    narrativePurpose: string;
    introPanels: CutscenePanel[];
    outroPanels: CutscenePanel[];
    revealCharacter: number;
    structureFloor: number;
    npcNumbers: number[];
}

export const LEVEL_STORY: LevelStory[] = [
    // Level 1: "The First Floor"
    {
        id: 1,
        title: 'The First Floor',
        narrativePurpose: 'Introduce the tower-building goal. Player learns basic combine mechanics with small numbers. Reward: meet Four.',
        introPanels: [
            {
                narration: 'One, Two, and Three have a big dream. They want to build the tallest tower in Numberland!',
                numberblocks: [1, 2, 3],
                background: 0x88bbee,
            },
            {
                narration: 'But they need more blocks! Can you help?',
                numberblocks: [1, 2, 3],
                background: 0x99ccff,
            },
        ],
        outroPanels: [
            {
                narration: 'The first floor is done! And look who showed up...',
                numberblocks: [1, 2, 3, 4],
                background: 0xaaddff,
            },
        ],
        revealCharacter: 4,
        structureFloor: 1,
        npcNumbers: [1, 2, 3],
    },

    // Level 2: "Five Comes Alive"
    {
        id: 2,
        title: 'Five Comes Alive',
        narrativePurpose: 'Four joins the team. Introduce square-number concepts. Player combines to reach higher numbers. Reward: meet Five.',
        introPanels: [
            {
                narration: "Four is so happy! 'I'm a square!' she says. Now let's build higher!",
                numberblocks: [1, 2, 3, 4],
                background: 0x88ccaa,
            },
            {
                narration: 'But they need the perfect number to reach the next level...',
                numberblocks: [4],
                background: 0x99ddbb,
            },
        ],
        outroPanels: [
            {
                narration: "The second floor is up! 'Hi-five!' says a new friend!",
                numberblocks: [4, 5],
                background: 0xaaeedd,
            },
        ],
        revealCharacter: 5,
        structureFloor: 2,
        npcNumbers: [1, 3, 4],
    },

    // Level 3: "Dice and Rainbows"
    {
        id: 3,
        title: 'Dice and Rainbows',
        narrativePurpose: 'Tower needs width AND height. Introduce rectangles (Six) and rainbow (Seven). Reward: meet Seven.',
        introPanels: [
            {
                narration: 'The tower is growing! But it needs to be wider too.',
                numberblocks: [4, 5],
                background: 0xccaadd,
            },
            {
                narration: 'Who can help make rectangles and add some color?',
                numberblocks: [6, 7],
                background: 0xddbbee,
            },
        ],
        outroPanels: [
            {
                narration: "'Roll the dice!' Six loves rectangles!",
                numberblocks: [6],
                background: 0xeeccff,
            },
            {
                narration: "And Seven makes everything colorful! 'Lucky Seven!'",
                numberblocks: [7],
                background: 0xffddef,
            },
        ],
        revealCharacter: 7,
        structureFloor: 3,
        npcNumbers: [2, 4, 6],
    },

    // Level 4: "Super Blocks"
    {
        id: 4,
        title: 'Super Blocks',
        narrativePurpose: 'Tower is tall, needs super-strong blocks. Introduce cube (Eight) and square (Nine). Reward: meet Nine.',
        introPanels: [
            {
                narration: 'The tower is almost done! But the top needs to be super strong.',
                numberblocks: [5, 6, 7],
                background: 0xffccaa,
            },
            {
                narration: 'Who has the power to finish it?',
                numberblocks: [8, 9],
                background: 0xffddbb,
            },
        ],
        outroPanels: [
            {
                narration: "'Octoblock!' Eight is here! And Nine sneezes with excitement!",
                numberblocks: [8, 9],
                background: 0xffeecc,
            },
        ],
        revealCharacter: 9,
        structureFloor: 4,
        npcNumbers: [3, 5, 8],
    },

    // Level 5: "Blast Off!"
    {
        id: 5,
        title: 'Blast Off!',
        narrativePurpose: 'Grand finale! Ten crowns the tower. All Numberblocks celebrate together. Reward: meet Ten.',
        introPanels: [
            {
                narration: 'One more floor! The tower just needs its crown.',
                numberblocks: [1, 5, 9],
                background: 0xffaaaa,
            },
            {
                narration: 'Only the biggest Numberblock can finish it!',
                numberblocks: [10],
                background: 0xffbbbb,
            },
        ],
        outroPanels: [
            {
                narration: "'Blast off!' Ten launches the final blocks into place!",
                numberblocks: [10],
                background: 0xffcccc,
            },
            {
                narration: 'The Numberland Tower is complete! All the Numberblocks cheer!',
                numberblocks: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
                background: 0xffdddd,
            },
        ],
        revealCharacter: 10,
        structureFloor: 5,
        npcNumbers: [4, 6, 9],
    },
];

// One color per floor, matching the Numberblock color for that level's reveal character
export const TOWER_COLORS: number[] = [
    0x00aa00, // Floor 1: green (Four)
    0x00aaff, // Floor 2: cyan (Five)
    0x00aa00, // Floor 3: green/rainbow (Seven - using green fallback)
    0x000088, // Floor 4: dark blue (Nine)
    0xffffff, // Floor 5: white (Ten)
];
