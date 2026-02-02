/**
 * Proactive memory handling: trigger GC when heap is high to reduce OOM risk.
 * Run with: node --expose-gc ... so that global.gc is available (see package.json start/dev scripts).
 */

const HEAP_GC_THRESHOLD_MB = 1200;

/**
 * If heap is above threshold and global.gc is available (--expose-gc), run GC to reclaim memory.
 * Logs "Auto memory clean" to console when GC runs so you can see it is active.
 * Call this periodically (e.g. every 30s) and from middleware when heap is high.
 */
export function tryReclaimMemory(): void {
    try {
        const heapUsed = process.memoryUsage().heapUsed;
        const heapMB = Math.round(heapUsed / 1024 / 1024);
        if (heapMB < HEAP_GC_THRESHOLD_MB) return;
        if (typeof global.gc !== 'function') return;
        const beforeMB = heapMB;
        global.gc();
        const afterMB = Math.round(process.memoryUsage().heapUsed / 1024 / 1024);
        console.log(`[Auto memory clean] GC ran. Heap ${beforeMB} MB → ${afterMB} MB`);
    } catch (_) {
        // ignore
    }
}

/**
 * Returns true if --expose-gc was passed (GC can be triggered).
 */
export function canTriggerGC(): boolean {
    return typeof global.gc === 'function';
}
