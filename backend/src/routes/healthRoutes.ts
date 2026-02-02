import { Router } from 'express';
import { StressAnalysisService } from '../services/stressAnalysisService';
import { ActivityClassificationService } from '../services/activityClassificationService';
import { SleepDetectionService } from '../services/sleepDetectionService';

const router = Router();

// ========== STRESS ANALYSIS ROUTES ==========

/**
 * GET /api/health/stress/:dogId/analyze
 * Analyze current stress level for a dog
 */
router.get('/stress/:dogId/analyze', async (req, res) => {
    const { dogId } = req.params;

    try {
        const stressEvent = await StressAnalysisService.analyzeStress(Number(dogId));
        res.json(stressEvent);
    } catch (err: any) {
        const errorMessage = err.message || 'Internal Server Error';
        const isInsufficientData = typeof errorMessage === 'string' &&
            (errorMessage.includes('Insufficient data') || errorMessage.includes('No recent telemetry'));

        if (isInsufficientData) {
            // Not an error - no recent data is a valid state; return 200 so frontend can show "no data" UI
            return res.status(200).json({
                noData: true,
                message: errorMessage
            });
        }

        const errorStack = err.stack || '';
        console.error(`[GET /api/health/stress/${dogId}/analyze] Error:`, errorMessage);
        console.error(`[GET /api/health/stress/${dogId}/analyze] Stack:`, errorStack);

        try {
            const { logger } = require('../utils/logger');
            logger.error(`Stress analysis failed for dog ${dogId}: ${errorMessage}`, {
                dogId,
                error: errorMessage,
                stack: errorStack
            });
        } catch (logErr) {
            // Logger not available, continue
        }

        res.status(500).json({
            error: errorMessage,
            details: process.env.NODE_ENV === 'development' ? errorStack : undefined
        });
    }
});

/**
 * GET /api/health/stress/:dogId/trend
 * Get stress trend history
 */
router.get('/stress/:dogId/trend', async (req, res) => {
    const { dogId } = req.params;
    const days = parseInt(req.query.days as string) || 7;

    try {
        const trend = await StressAnalysisService.getStressTrend(Number(dogId), days);
        res.json(trend);
    } catch (err: any) {
        console.error(`[GET /api/health/stress/${dogId}/trend] Error:`, err);
        res.status(500).json({ error: err.message || 'Internal Server Error' });
    }
});

/**
 * GET /api/health/stress/:dogId/baseline
 * Get or calculate baseline for a dog
 */
router.get('/stress/:dogId/baseline', async (req, res) => {
    const { dogId } = req.params;

    try {
        const baseline = await StressAnalysisService.getDogBaseline(Number(dogId));
        res.json(baseline);
    } catch (err: any) {
        console.error(`[GET /api/health/stress/${dogId}/baseline] Error:`, err);
        res.status(500).json({ error: err.message || 'Internal Server Error' });
    }
});

// ========== ACTIVITY CLASSIFICATION ROUTES ==========

/**
 * POST /api/health/activity/classify
 * Classify activity from motion sensor data window
 */
router.post('/activity/classify', async (req, res) => {
    const { dogId, deviceId, motionWindow } = req.body;

    if (!dogId || !deviceId || !motionWindow) {
        return res.status(400).json({ error: 'dogId, deviceId, and motionWindow are required' });
    }

    try {
        const classification = await ActivityClassificationService.classifyActivity(
            Number(dogId),
            deviceId,
            motionWindow
        );
        res.json(classification);
    } catch (err: any) {
        console.error('[POST /api/health/activity/classify] Error:', err);
        res.status(500).json({ error: err.message || 'Internal Server Error' });
    }
});

const emptyActivitySummary = () => ({
    date: new Date().toISOString().split('T')[0],
    total_duration_minutes: 0,
    activities: [] as { label: string; duration_minutes: number; percentage: number }[],
    behavior_change_detected: false
});

/**
 * GET /api/health/activity/:dogId/summary
 * Get daily activity summary (returns empty summary on error so UI always loads)
 */
router.get('/activity/:dogId/summary', async (req, res) => {
    const { dogId } = req.params;
    const date = req.query.date ? new Date(req.query.date as string) : undefined;

    try {
        const summary = await ActivityClassificationService.getDailyActivitySummary(Number(dogId), date);
        res.json(summary);
    } catch (err: any) {
        console.error(`[GET /api/health/activity/${dogId}/summary] Error:`, err);
        res.status(200).json(emptyActivitySummary());
    }
});

// ========== SLEEP DETECTION ROUTES ==========

/**
 * POST /api/health/sleep/:dogId/detect
 * Detect and record sleep session
 */
router.post('/sleep/:dogId/detect', async (req, res) => {
    const { dogId } = req.params;

    try {
        const session = await SleepDetectionService.detectSleepSession(Number(dogId));
        if (!session) {
            return res.status(404).json({ error: 'No sleep session detected in recent data' });
        }
        res.json(session);
    } catch (err: any) {
        console.error(`[POST /api/health/sleep/${dogId}/detect] Error:`, err);
        res.status(500).json({ error: err.message || 'Internal Server Error' });
    }
});

/**
 * GET /api/health/sleep/:dogId/history
 * Get sleep history
 */
router.get('/sleep/:dogId/history', async (req, res) => {
    const { dogId } = req.params;
    const days = parseInt(req.query.days as string) || 7;

    try {
        const history = await SleepDetectionService.getSleepHistory(Number(dogId), days);
        res.json(history);
    } catch (err: any) {
        console.error(`[GET /api/health/sleep/${dogId}/history] Error:`, err);
        res.status(500).json({ error: err.message || 'Internal Server Error' });
    }
});

/**
 * GET /api/health/sleep/:dogId/stats
 * Get sleep statistics
 */
router.get('/sleep/:dogId/stats', async (req, res) => {
    const { dogId } = req.params;
    const days = parseInt(req.query.days as string) || 7;

    try {
        const stats = await SleepDetectionService.getSleepStats(Number(dogId), days);
        res.json(stats);
    } catch (err: any) {
        console.error(`[GET /api/health/sleep/${dogId}/stats] Error:`, err);
        res.status(500).json({ error: err.message || 'Internal Server Error' });
    }
});

export default router;
