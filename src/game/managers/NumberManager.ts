/**
 * Pure math logic for combine/split operations.
 * Zero Phaser dependency -- all methods are stateless computations.
 */
export class NumberManager {
    combine(a: number, b: number): number {
        return a + b;
    }

    canCombine(a: number, b: number): boolean {
        return a + b <= 20;
    }

    /**
     * Returns all decomposition pairs for the split chooser.
     * Each pair is [smaller, larger] ordered.
     * If n < 2, returns empty (cannot split).
     */
    getDecompositions(n: number): [number, number][] {
        if (n < 2) return [];

        const allPairs: [number, number][] = [];
        for (let i = 1; i <= Math.floor(n / 2); i++) {
            allPairs.push([i, n - i]);
        }

        return allPairs;
    }
}
