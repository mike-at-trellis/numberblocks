/**
 * SaveManager -- static utility wrapping localStorage for game progress persistence.
 * Stores completed levels, star counts per level, and tower completion state.
 */

const STORAGE_KEY = 'numberblocks-save';
const TOTAL_LEVELS = 5;

export interface SaveData {
    completedLevels: number[];
    starsByLevel: Record<number, number>;
    allComplete: boolean;
}

function defaultSave(): SaveData {
    return { completedLevels: [], starsByLevel: {}, allComplete: false };
}

export class SaveManager {
    /** Load save data from localStorage. Returns default if missing or corrupt. */
    static load(): SaveData {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return defaultSave();
            const parsed = JSON.parse(raw) as SaveData;
            // Sanity check
            if (!Array.isArray(parsed.completedLevels)) return defaultSave();
            if (typeof parsed.starsByLevel !== 'object' || parsed.starsByLevel === null) {
                parsed.starsByLevel = {};
            }
            parsed.allComplete = !!parsed.allComplete;
            return parsed;
        } catch {
            return defaultSave();
        }
    }

    /** Write save data to localStorage. */
    static save(data: SaveData): void {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        } catch {
            // localStorage might be full or unavailable -- silently fail
        }
    }

    /**
     * Mark a level as complete, update star count (keeps max), check tower completion.
     * Returns the updated save data.
     */
    static completeLevel(levelId: number, stars: number): SaveData {
        const data = SaveManager.load();

        if (!data.completedLevels.includes(levelId)) {
            data.completedLevels.push(levelId);
        }

        // Keep the max star count for this level
        const existing = data.starsByLevel[levelId] ?? 0;
        data.starsByLevel[levelId] = Math.max(existing, stars);

        // Check if all levels are complete
        let allDone = true;
        for (let i = 1; i <= TOTAL_LEVELS; i++) {
            if (!data.completedLevels.includes(i)) {
                allDone = false;
                break;
            }
        }
        data.allComplete = allDone;

        SaveManager.save(data);
        return data;
    }

    /** Remove save data entirely (for testing/debug). */
    static reset(): void {
        try {
            localStorage.removeItem(STORAGE_KEY);
        } catch {
            // ignore
        }
    }

    /** Check if a level is unlocked. Level 1 always unlocked. Level N requires N-1 complete. */
    static isLevelUnlocked(levelId: number, save: SaveData): boolean {
        if (save.allComplete) return true;
        if (levelId === 1) return true;
        return save.completedLevels.includes(levelId - 1);
    }
}
