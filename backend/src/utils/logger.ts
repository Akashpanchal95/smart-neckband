import * as fs from 'fs';
import * as path from 'path';

interface LogEntry {
    timestamp: string;
    level: 'INFO' | 'WARN' | 'ERROR' | 'DEBUG';
    message: string;
    data?: any;
    memory: {
        heapUsed: number;
        heapTotal: number;
        external: number;
        rss: number;
    };
}

class Logger {
    private logFile: string;
    private maxLogSize: number = 10 * 1024 * 1024; // 10MB
    private maxLogFiles: number = 5;

    constructor() {
        const logDir = path.join(process.cwd(), 'logs');
        if (!fs.existsSync(logDir)) {
            fs.mkdirSync(logDir, { recursive: true });
        }
        this.logFile = path.join(logDir, `server-${new Date().toISOString().split('T')[0]}.log`);
    }

    private getMemoryUsage() {
        const usage = process.memoryUsage();
        return {
            heapUsed: Math.round(usage.heapUsed / 1024 / 1024), // MB
            heapTotal: Math.round(usage.heapTotal / 1024 / 1024), // MB
            external: Math.round(usage.external / 1024 / 1024), // MB
            rss: Math.round(usage.rss / 1024 / 1024) // MB
        };
    }

    private rotateLogs() {
        try {
            if (fs.existsSync(this.logFile)) {
                const stats = fs.statSync(this.logFile);
                if (stats.size > this.maxLogSize) {
                    // Archive old log
                    const archiveName = `${this.logFile}.${Date.now()}`;
                    fs.renameSync(this.logFile, archiveName);

                    // Clean up old logs (keep only maxLogFiles)
                    const logDir = path.dirname(this.logFile);
                    const logFiles = fs.readdirSync(logDir)
                        .filter(f => f.startsWith('server-') && f.endsWith('.log'))
                        .map(f => ({
                            name: f,
                            path: path.join(logDir, f),
                            time: fs.statSync(path.join(logDir, f)).mtime.getTime()
                        }))
                        .sort((a, b) => b.time - a.time);

                    // Delete old logs beyond maxLogFiles
                    logFiles.slice(this.maxLogFiles).forEach(file => {
                        try {
                            fs.unlinkSync(file.path);
                        } catch (err) {
                            console.error(`Failed to delete old log file: ${file.path}`, err);
                        }
                    });
                }
            }
        } catch (err) {
            console.error('Error rotating logs:', err);
        }
    }

    private truncateData(data: any): any {
        if (!data) return data;
        try {
            const str = JSON.stringify(data);
            if (str.length > 5000) {
                return { _truncated: true, _originalSize: str.length, _sample: str.substring(0, 1000) + '...' };
            }
            return data;
        } catch (e) {
            return '[Unserializable Data]';
        }
    }

    private writeLog(entry: LogEntry) {
        try {
            this.rotateLogs();
            // Safeguard: Ensure data isn't huge before stringifying
            if (entry.data) {
                entry.data = this.truncateData(entry.data);
            }
            const logLine = JSON.stringify(entry) + '\n';
            fs.appendFileSync(this.logFile, logLine, 'utf8');
        } catch (err) {
            console.error('Error writing to log file:', err);
        }
    }

    private log(level: LogEntry['level'], message: string, data?: any) {
        const memory = this.getMemoryUsage();
        const entry: LogEntry = {
            timestamp: new Date().toISOString(),
            level,
            message,
            data,
            memory
        };

        // Console output
        const memInfo = `[Heap: ${memory.heapUsed}/${memory.heapTotal}MB, RSS: ${memory.rss}MB]`;
        console.log(`[${entry.timestamp}] [${level}] ${message} ${memInfo}`);

        // File output
        this.writeLog(entry);

        // Warn if memory usage is high
        if (memory.heapUsed > 3500) {
            const warning: LogEntry = {
                ...entry,
                level: 'WARN',
                message: `HIGH MEMORY USAGE: ${memory.heapUsed}MB / ${memory.heapTotal}MB`
            };
            this.writeLog(warning);
        }
    }

    info(message: string, data?: any) {
        this.log('INFO', message, data);
    }

    warn(message: string, data?: any) {
        this.log('WARN', message, data);
    }

    error(message: string, data?: any) {
        this.log('ERROR', message, data);
    }

    debug(message: string, data?: any) {
        this.log('DEBUG', message, data);
    }

    memoryCheck() {
        const mem = this.getMemoryUsage();
        if (mem.heapUsed > 2500) {
            this.warn(`Memory usage high: ${mem.heapUsed}MB / ${mem.heapTotal}MB`, {
                heapUsed: mem.heapUsed,
                heapTotal: mem.heapTotal,
                rss: mem.rss
            });
            try {
                const { tryReclaimMemory } = require('./memoryHelper');
                tryReclaimMemory();
            } catch (_) {
                // ignore
            }
        }
    }
}

export const logger = new Logger();
