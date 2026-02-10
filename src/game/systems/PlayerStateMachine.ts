export type PlayerState = 'IDLE' | 'WALKING' | 'COMBINING' | 'SPLITTING' | 'CHOOSING_SPLIT' | 'JUMPING_TO_COMBINE';

const TRANSITIONS: Record<PlayerState, PlayerState[]> = {
    IDLE:               ['WALKING', 'COMBINING', 'CHOOSING_SPLIT', 'JUMPING_TO_COMBINE'],
    WALKING:            ['IDLE', 'COMBINING', 'CHOOSING_SPLIT', 'JUMPING_TO_COMBINE'],
    COMBINING:          ['IDLE'],
    SPLITTING:          ['IDLE'],
    CHOOSING_SPLIT:     ['SPLITTING', 'IDLE'],
    JUMPING_TO_COMBINE: ['COMBINING', 'IDLE'],
};

export class PlayerStateMachine {
    private state: PlayerState = 'IDLE';

    get current(): PlayerState {
        return this.state;
    }

    get isLocked(): boolean {
        return this.state === 'COMBINING' || this.state === 'SPLITTING' || this.state === 'CHOOSING_SPLIT' || this.state === 'JUMPING_TO_COMBINE';
    }

    canTransition(to: PlayerState): boolean {
        return TRANSITIONS[this.state].includes(to);
    }

    transition(to: PlayerState): boolean {
        if (!this.canTransition(to)) {
            return false;
        }
        this.state = to;
        return true;
    }
}
