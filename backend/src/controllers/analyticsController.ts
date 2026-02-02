import { Request, Response } from 'express';
import { pool } from '../db';

export class AnalyticsController {
    static async getTrends(req: Request, res: Response) {
        const { dogId } = req.params;
        const result = await pool.query(
            `SELECT heart_rate, temperature, timestamp 
             FROM (
                SELECT heart_rate, temperature, timestamp 
                FROM device_data 
                WHERE dog_id = $1 
                ORDER BY timestamp DESC 
                LIMIT 100
             ) sub
             ORDER BY timestamp ASC`,
            [dogId]
        );
        res.json(result.rows);
    }

    static async getBenchmarks(req: Request, res: Response) {
        const { breed } = req.params;
        const result = await pool.query(
            `SELECT AVG(heart_rate) as avg_heart_rate, AVG(temperature) as avg_temperature, MAX(heart_rate) as max_heart_rate, MIN(heart_rate) as min_heart_rate
             FROM (
                SELECT dd.heart_rate, dd.temperature FROM device_data dd
                JOIN dogs d ON dd.dog_id = d.id
                WHERE d.breed ILIKE $1 AND dd.timestamp > NOW() - INTERVAL '30 days'
                ORDER BY dd.timestamp DESC LIMIT 2000
             ) as recent_data`,
            [`%${breed}%`]
        );

        if (!result.rows[0].avg_heart_rate) {
            const globalResult = await pool.query(
                `SELECT AVG(heart_rate) as avg_heart_rate, AVG(temperature) as avg_temperature
                 FROM (
                    SELECT heart_rate, temperature FROM device_data
                    WHERE timestamp > NOW() - INTERVAL '30 days'
                    ORDER BY timestamp DESC LIMIT 2000
                 ) as recent_data`
            );
            return res.json({ ...globalResult.rows[0], note: 'Global averages used' });
        }
        res.json(result.rows[0]);
    }

    static async getSummary(req: Request, res: Response) {
        const { dogId } = req.params;
        const days = Math.min(parseInt(req.query.days as string) || 7, 30);

        const statsQuery = `
            SELECT COUNT(*)::int as total_readings, AVG(heart_rate)::numeric as avg_heart_rate, MIN(heart_rate)::int as min_heart_rate, MAX(heart_rate)::int as max_heart_rate,
                   AVG(temperature)::numeric as avg_temperature, MIN(temperature)::numeric as min_temperature, MAX(temperature)::numeric as max_temperature, COUNT(DISTINCT DATE(timestamp))::int as active_days
            FROM (SELECT heart_rate, temperature, timestamp FROM device_data WHERE dog_id = $1 AND timestamp > NOW() - INTERVAL '${days} days' ORDER BY timestamp DESC LIMIT 5000) as recent_data`;

        const activityQuery = `
            SELECT activity_type as name, COUNT(*)::int as count, ROUND(COUNT(*) * 100.0 / NULLIF(SUM(COUNT(*)) OVER (), 0), 1)::numeric as percentage
            FROM (SELECT activity_type FROM device_data WHERE dog_id = $1 AND timestamp > NOW() - INTERVAL '${days} days' AND activity_type IS NOT NULL ORDER BY timestamp DESC LIMIT 5000) as recent_data
            GROUP BY activity_type ORDER BY count DESC`;

        const hourlyQuery = `
            SELECT EXTRACT(HOUR FROM timestamp)::int as hour, AVG(heart_rate)::numeric as avg_hr, AVG(temperature)::numeric as avg_temp
            FROM (SELECT timestamp, heart_rate, temperature FROM device_data WHERE dog_id = $1 AND timestamp > NOW() - INTERVAL '${days} days' ORDER BY timestamp DESC LIMIT 5000) as recent_data
            GROUP BY hour ORDER BY hour`;

        const [statsRes, activityRes, hourlyRes] = await Promise.all([
            pool.query(statsQuery, [dogId]),
            pool.query(activityQuery, [dogId]),
            pool.query(hourlyQuery, [dogId])
        ]);

        const row = statsRes.rows[0];
        const stats = row ? {
            ...row,
            total_readings: parseInt(row.total_readings) || 0,
            active_days: parseInt(row.active_days) || 0,
            avg_heart_rate: row.avg_heart_rate ? parseFloat(parseFloat(row.avg_heart_rate).toFixed(1)) : 0,
            avg_temperature: row.avg_temperature ? parseFloat(parseFloat(row.avg_temperature).toFixed(1)) : 0,
        } : {};

        res.json({
            period_days: days,
            stats,
            activity_distribution: activityRes.rows,
            hourly_patterns: hourlyRes.rows.map(r => ({
                hour: r.hour,
                avg_hr: Math.round(parseFloat(r.avg_hr)),
                avg_temp: parseFloat(parseFloat(r.avg_temp).toFixed(1))
            }))
        });
    }

    static async getComparison(req: Request, res: Response) {
        const { dogId } = req.params;
        const days = Math.min(parseInt(req.query.period as string) || 7, 30);

        const currentQuery = `SELECT AVG(heart_rate) as avg_hr, AVG(temperature) as avg_temp FROM (SELECT heart_rate, temperature FROM device_data WHERE dog_id = $1 AND timestamp > NOW() - INTERVAL '${days} days' ORDER BY timestamp DESC LIMIT 2000) as d`;
        const previousQuery = `SELECT AVG(heart_rate) as avg_hr, AVG(temperature) as avg_temp FROM (SELECT heart_rate, temperature FROM device_data WHERE dog_id = $1 AND timestamp > NOW() - INTERVAL '${days * 2} days' AND timestamp <= NOW() - INTERVAL '${days} days' ORDER BY timestamp DESC LIMIT 2000) as d`;

        const [currentRes, previousRes] = await Promise.all([
            pool.query(currentQuery, [dogId]),
            pool.query(previousQuery, [dogId])
        ]);

        const current = currentRes.rows[0];
        const previous = previousRes.rows[0];

        res.json({
            current_period: current,
            previous_period: previous,
            changes: {
                heart_rate_change: current.avg_hr && previous.avg_hr ? parseFloat((((current.avg_hr - previous.avg_hr) / previous.avg_hr) * 100).toFixed(2)) : null,
                temperature_change: current.avg_temp && previous.avg_temp ? parseFloat((((current.avg_temp - previous.avg_temp) / previous.avg_temp) * 100).toFixed(2)) : null
            }
        });
    }
}
