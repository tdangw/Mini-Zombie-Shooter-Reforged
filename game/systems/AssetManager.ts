
export class AssetManager {
    // Kept empty or minimal for future needs (e.g. sound)
    // Currently, we don't load images anymore.

    static load(key: string, relativePath: string) {
        // No-op
        console.log(`[AssetManager] Skipped loading ${key}. Using code generation.`);
    }

    static getDebugInfo() {
        return {
            status: "Code Generated Graphics Mode"
        };
    }
}
