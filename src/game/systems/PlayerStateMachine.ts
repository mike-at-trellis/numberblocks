export type PlayerState = 'IDLE' | 'WALKING' | 'COMBINING' | 'SPLITTING' | 'CHOOSING_SPLIT';

const TRANSITIONS: Record<PlayerState, PlayerState[]> = {
    IDLE:           ['WALKING', 'COMBINING', 'CHOOSING_SPLIT'],
    WALKING:        ['IDLE', 'COMBINING', 'CHOOSING_SPLIT'],
    COMBINING:      ['IDLE'],
    SPLITTING:      ['IDLE'],
    CHOOSING_SPLIT: ['SPLITTING', 'IDLE'],
};

export class PlayerStateMachine {
    private state: PlayerState = 'IDLE';

    get current(): PlayerState {
        return this.state;
    }

    get isLocked(): boolean {
        return this.state === 'COMBINING' || this.state === 'SPLITTING' || this.state === 'CHOOSING_SPLIT';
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
