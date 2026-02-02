import * as dotenv from 'dotenv';
dotenv.config();

import * as fs from 'fs';
import * as path from 'path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import deviceRoutes from './routes/deviceRoutes';
import authRoutes from './routes/authRoutes';
import dogRoutes from './routes/dogRoutes';
import aiRoutes from './routes/aiRoutes';
import aiChatRoutes from './routes/aiChatRoutes';
import analyticsRoutes from './routes/analyticsRoutes';
import adminRoutes from './routes/adminRoutes';
import vetRoutes from './routes/vetRoutes';
import healthRoutes from './routes/healthRoutes';
import reminderRoutes from './routes/reminderRoutes';
import voiceRoutes from './routes/voiceRoutes';
import { authenticateToken } from './middleware/auth';
import { logger } from './utils/logger';
import { debugLog } from './utils/debugLog';
import { tryReclaimMemory, canTriggerGC } from './utils/memoryHelper';

const app = express();
const PORT = process.env.PORT || 3001;

// Log every request from 8081 / login / ping to console AND file so we can confirm they reach this server
app.use((req, res, next) => {
    const origin = req.get('origin') ?? '';
    if (origin.includes('8081') || req.originalUrl.includes('login') || req.originalUrl.includes('ping')) {
        const msg = `[REQ] ${req.method} ${req.originalUrl} origin=${origin || 'none'}`;
        console.log(msg);
        debugLog({ location: 'server.ts:req_log', message: 'req_from_8081_or_login_or_ping', data: { method: req.method, url: req.originalUrl, origin: origin || 'none' }, timestamp: Date.now(), sessionId: 'debug-session', hypothesisId: 'H_REQ' });
    }
    next();
});

app.use(helmet({
    crossOriginResourcePolicy: false, // Essential for Expo web / cross-origin assets
}));
app.use(compression());
app.use(cors({
    origin: true,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json({ limit: '500kb' }));

// Request logger: sample 1 in 20 to avoid heap pressure (every request was allocating)
let requestCount = 0;
app.use('/api', (req, res, next) => {
    requestCount++;
    const origin = req.get('origin') ?? 'none';
    // Log every /api request to console so we can confirm 8081 requests reach this server
    if (origin.includes('8081') || /\/auth\/login|\/admin\/login|\/ping/.test(req.originalUrl)) {
        console.log(`[API] ${req.method} ${req.originalUrl} origin=${origin}`);
    }
    // #region agent log
    const isLogin = /\/auth\/login|\/admin\/login/.test(req.originalUrl);
    if (isLogin || req.method === 'OPTIONS') {
        debugLog({ location: 'server.ts:middleware', message: 'api_request_login_or_options', data: { method: req.method, url: req.originalUrl, origin }, timestamp: Date.now(), sessionId: 'debug-session', hypothesisId: 'H_REQ' });
    }
    if (requestCount % 10 === 0) {
        const heapMB = Math.round(process.memoryUsage().heapUsed / 1024 / 1024);
        const payload = { location: 'server.ts:middleware', message: 'api_request', data: { path: req.url, method: req.method, requestCount, heapUsedMB: heapMB }, timestamp: Date.now(), sessionId: 'debug-session', hypothesisId: 'H1' };
        debugLog(payload);
        // Trigger GC when heap is high so we don't wait for the next 30s tick
        if (heapMB >= 1500) tryReclaimMemory();
    }
    // #endregion
    if (requestCount % 20 === 0) {
        logger.info(`API Request (sampled): ${req.method} ${req.url}`);
    }
    next();
});

// Routes
app.use('/api/auth', authRoutes);

// Mount admin routes BEFORE global auth (they have their own auth logic)
app.use('/api/admin', adminRoutes);

// Public ping (no auth) so mobile/web can confirm they hit this server
app.get('/api/ping', (req, res) => {
    res.json({ ok: true, message: 'smart-neckband-api', cors: 'allow-all' });
});

// Apply authentication to all other /api routes
app.use('/api', authenticateToken);

// Mount resource routes
app.use('/api/devices', deviceRoutes);
app.use('/api/dogs', dogRoutes);
app.use('/api/dogs', aiRoutes);
app.use('/api/ai', aiChatRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/vets', vetRoutes);
app.use('/api/health', healthRoutes);
app.use('/api/reminders', reminderRoutes);
app.use('/api/voice', voiceRoutes);


// Catch-all 404 for /api
app.use('/api', (req, res) => {
    logger.warn(`404: No route matched for ${req.method} ${req.originalUrl}`);
    res.status(404).json({ error: 'Route not found' });
});

// Global error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || 'Internal Server Error';

    logger.error(`[Global Error] ${req.method} ${req.originalUrl}: ${message}`, {
        stack: err.stack,
        user: (req as any).user?.id
    });

    res.status(status).json({
        error: message,
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    });
});

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date() });
});

app.listen(PORT, () => {
    // Use __dirname so sentinel is always in project root (dist/server.js -> project/.cursor)
    const sentinel = path.join(__dirname, '..', '.cursor', 'server_started.json');
    try {
        const dir = path.dirname(sentinel);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(sentinel, JSON.stringify({
            port: PORT,
            pid: process.pid,
            time: new Date().toISOString(),
            build: 'smart-neckband-api',
        }), 'utf8');
    } catch (_) { }
    // #region agent log
    debugLog({ location: 'server.ts:listen', message: 'server_started', data: { port: PORT, pid: process.pid, heapUsedMB: Math.round(process.memoryUsage().heapUsed / 1024 / 1024) }, timestamp: Date.now(), sessionId: 'debug-session', hypothesisId: 'H0' });
    // #endregion
    logger.info(`Server started on http://localhost:${PORT}`);
    console.log(`[smart-neckband] API on http://localhost:${PORT} | CORS: allow-all | Helmet: cross-origin (Expo web OK)`);
    console.log(`[smart-neckband] Expo web login: use npm run dev (this process). Test: http://localhost:${PORT}/api/ping`);
    console.log(`[smart-neckband] Sentinel: ${sentinel}`);
    logger.info(`Node.js version: ${process.version}`);
    logger.info(`Memory limit: ${Math.round(require('v8').getHeapStatistics().heap_size_limit / 1024 / 1024)}MB`);
    if (canTriggerGC()) {
        logger.info('Auto memory clean: enabled (GC will run when heap > 1200 MB, every 30s and after heavy requests)');
    } else {
        logger.warn('Auto memory clean: disabled. Start with node --expose-gc (e.g. npm run dev / npm run start) to enable.');
    }

    // Periodic memory check and proactive GC every 30 seconds (was 60s)
    const MEMORY_CHECK_INTERVAL_MS = 30000;
    setInterval(() => {
        // #region agent log
        const heapMB = Math.round(process.memoryUsage().heapUsed / 1024 / 1024);
        const payload = { location: 'server.ts:setInterval', message: 'periodic_heap', data: { heapUsedMB: heapMB }, timestamp: Date.now(), sessionId: 'debug-session', hypothesisId: 'H5' };
        debugLog(payload);
        // #endregion
        logger.memoryCheck();
        tryReclaimMemory();
    }, MEMORY_CHECK_INTERVAL_MS);

    // Log memory on process events
    process.on('warning', (warning) => {
        logger.warn(`Process warning: ${warning.name} - ${warning.message}`, { stack: warning.stack });
    });

    process.on('uncaughtException', (error) => {
        logger.error(`Uncaught exception: ${error.message}`, { stack: error.stack });
    });

    process.on('unhandledRejection', (reason, promise) => {
        logger.error(`Unhandled rejection`, { reason, promise });
    });
});
