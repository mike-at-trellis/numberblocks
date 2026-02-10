export interface GameAction {
    type: 'combine' | 'split';
    playerBefore: number;
    playerAfter: number;
    npcNumber: number;
    npcX: number;
    npcY: number;
}

interface InitialState {
    playerNumber: number;
    npcs: { n: number; x: number; y: number }[];
}

/**
 * Command pattern undo/reset stack for game actions.
 * Stores a linear history of combine/split operations and
 * snapshots the room's starting state for full reset.
 */
export class ActionStack {
    private actions: GameAction[] = [];
    private initialState: InitialState | null = null;

    setInitialState(playerNumber: number, npcs: { n: number; x: number; y: number }[]): void {
        this.initialState = { playerNumber, npcs: [...npcs] };
    }

    getInitialState(): InitialState | null {
        return this.initialState;
    }

    push(action: GameAction): void {
        this.actions.push(action);
    }

    pop(): GameAction | undefined {
        return this.actions.pop();
    }

    clear(): void {
        this.actions = [];
    }

    get canUndo(): boolean {
        return this.actions.length > 0;
    }
}
