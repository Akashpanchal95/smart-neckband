import { Request, Response } from 'express';
import { pool } from '../../db';

export class AdminDashboardController {
    static async getDashboardStats(req: Request, res: Response) {
        const userCount = await pool.query("SELECT COUNT(*) FROM users WHERE role = 'user'");
        const deviceCount = await pool.query("SELECT COUNT(*) FROM devices");
        const activeDevices = await pool.query("SELECT COUNT(*) FROM devices WHERE status = 'active'");
        const criticalAlerts = await pool.query("SELECT COUNT(*) FROM alerts WHERE severity = 'critical' AND timestamp > NOW() - INTERVAL '24 hours'");

        const activityQuery = `
            SELECT 
                TO_CHAR(timestamp, 'Dy') as name,
                COUNT(*) as active,
                EXTRACT(DOW FROM timestamp) as dow
            FROM (
                SELECT timestamp FROM device_data 
                WHERE timestamp > NOW() - INTERVAL '7 days'
                ORDER BY timestamp DESC
                LIMIT 10000
            ) as recent_data
            GROUP BY name, dow
            ORDER BY dow ASC
        `;
        const activityRes = await pool.query(activityQuery);

        res.json({
            totalUsers: parseInt(userCount.rows[0].count),
            totalDevices: parseInt(deviceCount.rows[0].count),
            onlineDevices: parseInt(activeDevices.rows[0].count),
            recentCriticalAlerts: parseInt(criticalAlerts.rows[0].count),
            weeklyActivity: activityRes.rows
        });
    }

    static async getAlerts(req: Request, res: Response) {
        const result = await pool.query(`
            SELECT a.*, d.name as dog_name 
            FROM alerts a 
            JOIN dogs d ON a.dog_id = d.id 
            ORDER BY a.timestamp DESC LIMIT 100`
        );
        res.json(result.rows);
    }

    static async getAuditLogs(req: Request, res: Response) {
        const result = await pool.query('SELECT * FROM audit_logs ORDER BY timestamp DESC LIMIT 100');
        res.json(result.rows);
    }

    static async getReliabilityIncidents(req: Request, res: Response) {
        const query = `
            (SELECT id, 'Critical Alert: ' || type as title, message as details, severity, timestamp 
             FROM alerts 
             WHERE severity = 'critical'
             ORDER BY timestamp DESC 
             LIMIT 50)
            UNION ALL
            (SELECT id, action as title, details, 'minor' as severity, timestamp 
             FROM audit_logs 
             WHERE action IN ('DELETE_USER', 'REVOKE_API_KEY')
             ORDER BY timestamp DESC 
             LIMIT 50)
            ORDER BY timestamp DESC 
            LIMIT 20
        `;
        const result = await pool.query(query);
        res.json(result.rows);
    }
}
