export type IdleAnimationType = 'bounce' | 'sway' | 'juggle' | 'pulse' | 'rhythm' | 'tilt' | 'shimmer' | 'flex' | 'shake' | 'countdown';

export interface CharacterPersonality {
    name: string;
    catchphrases: string[];
    hintTemplate: string;
    greetingLine: string;
    idleAnimation: IdleAnimationType;
    idleParams: Record<string, number>;
    signatureMove: IdleAnimationType;
}

export const CHARACTER_DATA: Record<number, CharacterPersonality> = {
    1: {
        name: 'One',
        catchphrases: ["I'm One!", "That was fun!"],
        hintTemplate: 'Need a {n}?',
        greetingLine: 'Hi there!',
        idleAnimation: 'pulse',
        idleParams: { scaleAmount: 0.02, duration: 2400 },
        signatureMove: 'bounce',
    },
    2: {
        name: 'Two',
        catchphrases: ['One-two!', "Let's dance!"],
        hintTemplate: 'Need a {n}?',
        greetingLine: 'One-two, one-two!',
        idleAnimation: 'sway',
        idleParams: { angle: 2, duration: 1400 },
        signatureMove: 'sway',
    },
    3: {
        name: 'Three',
        catchphrases: ['Easy peasy!', 'Juggle juggle!'],
        hintTemplate: 'Need a {n}?',
        greetingLine: 'Easy peasy lemon squeezy!',
        idleAnimation: 'juggle',
        idleParams: { height: 2, duration: 700, beats: 3 },
        signatureMove: 'juggle',
    },
    4: {
        name: 'Four',
        catchphrases: ["I'm a square!", '2 by 2!'],
        hintTemplate: 'Need a {n}?',
        greetingLine: "I'm a square!",
        idleAnimation: 'pulse',
        idleParams: { scaleAmount: 0.02, duration: 2000 },
        signatureMove: 'pulse',
    },
    5: {
        name: 'Five',
        catchphrases: ['Hi-five!', 'I feel alive!'],
        hintTemplate: 'Need a {n}?',
        greetingLine: 'Hi-five!',
        idleAnimation: 'sway',
        idleParams: { angle: 1.5, duration: 2000 },
        signatureMove: 'rhythm',
    },
    6: {
        name: 'Six',
        catchphrases: ['Roll the dice!', 'Rectangles!'],
        hintTemplate: 'Need a {n}?',
        greetingLine: 'Roll the dice!',
        idleAnimation: 'tilt',
        idleParams: { angle: 2, duration: 2400 },
        signatureMove: 'tilt',
    },
    7: {
        name: 'Seven',
        catchphrases: ['Lucky Seven!', 'Rainbow!'],
        hintTemplate: 'Need a {n}?',
        greetingLine: 'Lucky Seven!',
        idleAnimation: 'shimmer',
        idleParams: { alphaMin: 0.92, duration: 1600 },
        signatureMove: 'shimmer',
    },
    8: {
        name: 'Eight',
        catchphrases: ['Octoblock!', "I'm 2x2x2!"],
        hintTemplate: 'Need a {n}?',
        greetingLine: 'Octoblock!',
        idleAnimation: 'flex',
        idleParams: { widthAmount: 0.02, duration: 2000 },
        signatureMove: 'flex',
    },
    9: {
        name: 'Nine',
        catchphrases: ['Ah-choo!', "I'm a square too!"],
        hintTemplate: 'Need a {n}?',
        greetingLine: 'Ah-choo!',
        idleAnimation: 'shake',
        idleParams: { amount: 1, duration: 3500, shakeAt: 2800 },
        signatureMove: 'shake',
    },
    10: {
        name: 'Ten',
        catchphrases: ['Blast off!', 'Touchdown!'],
        hintTemplate: 'Need a {n}?',
        greetingLine: 'Blast off!',
        idleAnimation: 'countdown',
        idleParams: { swayAngle: 1.5, duration: 2400 },
        signatureMove: 'countdown',
    },
};
