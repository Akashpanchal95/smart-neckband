import { Router } from 'express';
import { pool } from '../db';
import { debugLog } from '../utils/debugLog';

const router = Router();

// GET /api/devices - List all unique devices
router.get('/', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM devices ORDER BY id LIMIT 200');
        res.json(result.rows.map(r => ({ ...r })));
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// GET /api/devices/available - List devices not yet assigned to a dog
router.get('/available', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT * FROM devices 
            WHERE id NOT IN (SELECT device_id FROM dogs WHERE device_id IS NOT NULL)
            ORDER BY id LIMIT 200
        `);
        res.json(result.rows.map(r => ({ ...r })));
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// GET /api/devices/:id/data - Get recent data for a device (capped to reduce memory)
const MAX_DEVICE_DATA_LIMIT = 30;
router.get('/:id/data', async (req, res) => {
    const { id } = req.params;
    const requested = parseInt(req.query.limit as string) || 20;
    const limit = Math.min(Math.max(1, requested), MAX_DEVICE_DATA_LIMIT);

    try {
        // #region agent log
        const heapBeforeMB = Math.round(process.memoryUsage().heapUsed / 1024 / 1024);
        const payloadBefore = { location: 'deviceRoutes.ts:GET/:id/data', message: 'before_query', data: { id, limit, heapUsedMB: heapBeforeMB }, timestamp: Date.now(), sessionId: 'debug-session', hypothesisId: 'H2' };
        debugLog(payloadBefore);
        // #endregion
        const result = await pool.query(
            'SELECT id, dog_id, device_id, heart_rate, temperature, latitude, longitude, activity_type, battery_level, timestamp FROM device_data WHERE device_id = $1 ORDER BY timestamp DESC LIMIT $2',
            [id, limit]
        );
        // Send a copy so pg result can be GC'd and we don't retain internal buffers
        const rows = result.rows.map(r => ({ ...r }));
        // #region agent log
        const heapAfterMB = Math.round(process.memoryUsage().heapUsed / 1024 / 1024);
        const payloadAfter = { location: 'deviceRoutes.ts:GET/:id/data', message: 'after_copy', data: { rowCount: result.rows.length, heapUsedMB: heapAfterMB }, timestamp: Date.now(), sessionId: 'debug-session', hypothesisId: 'H2' };
        debugLog(payloadAfter);
        // #endregion
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// GET /api/analytics/realtime - Get aggregated stats (e.g., avg heart rate per device in last 5 min)
router.get('/analytics/realtime', async (req, res) => {
    try {
        // Realtime: last 200 records to limit memory
        const query = `
            SELECT 
                device_id, 
                AVG(heart_rate) as avg_heart_rate,
                AVG(temperature) as avg_temp,
                MAX(timestamp) as last_seen
            FROM (
                SELECT device_id, heart_rate, temperature, timestamp FROM device_data ORDER BY timestamp DESC LIMIT 200
            ) as recent
            GROUP BY device_id
        `;
        const result = await pool.query(query);
        res.json(result.rows.map(r => ({ ...r })));
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

export default router;
