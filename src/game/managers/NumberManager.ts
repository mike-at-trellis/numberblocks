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
     * Returns decomposition pairs for the split chooser.
     * Each pair is [smaller, larger] ordered.
     * If n < 2, returns empty (cannot split).
     * If total pairs <= maxOptions, returns all; otherwise picks evenly spaced subset.
     */
    getDecompositions(n: number, maxOptions: number = 3): [number, number][] {
        if (n < 2) return [];

        const allPairs: [number, number][] = [];
        for (let i = 1; i <= Math.floor(n / 2); i++) {
            allPairs.push([i, n - i]);
        }

        if (allPairs.length <= maxOptions) {
            return allPairs;
        }

        // Pick evenly spaced subset
        const result: [number, number][] = [];
        for (let i = 0; i < maxOptions; i++) {
            const index = Math.round(i * (allPairs.length - 1) / (maxOptions - 1));
            result.push(allPairs[index]);
        }

        return result;
    }
}
