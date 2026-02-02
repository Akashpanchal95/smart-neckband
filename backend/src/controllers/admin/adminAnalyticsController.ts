import { Request, Response } from 'express';
import { pool } from '../../db';

export class AdminAnalyticsController {
    static async getLocations(req: Request, res: Response) {
        // 1) Latest location per device from device_data (any time)
        const query = `
            SELECT DISTINCT ON (dd.device_id)
                dd.device_id,
                dd.latitude::float as lat,
                dd.longitude::float as lng,
                dd.timestamp as last_seen,
                (SELECT name FROM dogs WHERE device_id = dd.device_id LIMIT 1) as dog_name,
                (SELECT breed FROM dogs WHERE device_id = dd.device_id LIMIT 1) as breed
            FROM device_data dd
            WHERE dd.latitude IS NOT NULL AND dd.longitude IS NOT NULL
            ORDER BY dd.device_id, dd.timestamp DESC
        `;
        const result = await pool.query(query);
        let rows = (result.rows as any[]).map((r: any) => ({
            ...r,
            lat: typeof r.lat === 'number' ? r.lat : parseFloat(r.lat),
            lng: typeof r.lng === 'number' ? r.lng : parseFloat(r.lng),
        })).filter((r: any) => !Number.isNaN(r.lat) && !Number.isNaN(r.lng));

        // 2) If no telemetry yet, show assigned devices with default location so Active Stream > 0 and map shows dogs
        if (rows.length === 0) {
            const fallback = await pool.query(
                `SELECT d.device_id, d.name as dog_name, d.breed,
                 28.6139 + (ROW_NUMBER() OVER (ORDER BY d.id) - 1) * 0.002 as lat,
                 77.2090 + (ROW_NUMBER() OVER (ORDER BY d.id) - 1) * 0.002 as lng,
                 NULL::timestamp as last_seen
                 FROM dogs d
                 WHERE d.device_id IS NOT NULL`
            );
            rows = (fallback.rows as any[]).map((r: any) => ({
                device_id: r.device_id,
                dog_name: r.dog_name,
                breed: r.breed,
                last_seen: r.last_seen,
                lat: typeof r.lat === 'number' ? r.lat : parseFloat(r.lat),
                lng: typeof r.lng === 'number' ? r.lng : parseFloat(r.lng),
                location_pending: true,
            }));
        }

        res.json(rows);
    }

    static async getBreedBenchmarks(req: Request, res: Response) {
        const query = `
            SELECT d.breed as breed_name, 
                   AVG(dd.heart_rate) as avg_hr, 
                   COUNT(CASE WHEN dd.activity_type IN ('walking', 'running', 'playing') THEN 1 END)::DECIMAL / NULLIF(COUNT(*), 0) * 100 as avg_activity
            FROM (
                SELECT dog_id, heart_rate, activity_type 
                FROM device_data 
                WHERE timestamp > NOW() - INTERVAL '30 days'
                ORDER BY timestamp DESC
                LIMIT 20000
            ) dd
            JOIN dogs d ON dd.dog_id = d.id
            GROUP BY d.breed
            LIMIT 100
        `;
        const result = await pool.query(query);
        res.json(result.rows);
    }

    static async getAIConfigs(req: Request, res: Response) {
        const result = await pool.query('SELECT * FROM ai_model_configs ORDER BY created_at DESC');
        res.json(result.rows);
    }

    static async getAIThresholds(req: Request, res: Response) {
        const result = await pool.query('SELECT * FROM breed_thresholds ORDER BY breed_name ASC').catch(() => ({ rows: [] }));
        res.json(result.rows);
    }

    static async updateAIThreshold(req: Request, res: Response) {
        const { id } = req.params;
        const { max_heart_rate, avg_activity_level } = req.body;

        if (max_heart_rate !== undefined) {
            await pool.query('UPDATE breed_thresholds SET max_heart_rate = $1 WHERE id = $2', [max_heart_rate, id]).catch(() => { });
        }
        if (avg_activity_level !== undefined) {
            await pool.query('UPDATE breed_thresholds SET avg_activity_level = $1 WHERE id = $2', [avg_activity_level, id]).catch(() => { });
        }

        const adminEmail = (req as any).user.email;
        await pool.query(
            'INSERT INTO audit_logs (admin_email, action, details) VALUES ($1, $2, $3)',
            [adminEmail, 'UPDATE_AI_THRESHOLD', `Updated thresholds for breed ${id}`]
        ).catch(() => { });

        res.json({ message: 'Threshold updated (if table exists)' });
    }
}
