import * as fs from 'fs';
import * as path from 'path';

// Use __dirname so logs always land in the project that contains dist/ (regardless of cwd when starting)
const LOG_PATH = path.join(__dirname, '..', '..', '.cursor', 'debug.log');
const MAX_DEBUG_LOG_BYTES = 5 * 1024 * 1024; // 5MB cap

export function debugLog(payload: Record<string, unknown>): void {
    try {
        const dir = path.dirname(LOG_PATH);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        if (fs.existsSync(LOG_PATH)) {
            const stat = fs.statSync(LOG_PATH);
            if (stat.size >= MAX_DEBUG_LOG_BYTES) fs.writeFileSync(LOG_PATH, '', 'utf8');
        }
        fs.appendFileSync(LOG_PATH, JSON.stringify({ ...payload, timestamp: payload.timestamp ?? Date.now() }) + '\n', 'utf8');
    } catch (e) {
        console.error('[debugLog] write failed', LOG_PATH, e);
    }
}
