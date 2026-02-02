import { Request, Response } from 'express';
import { pool } from '../../db';

export class AdminDeviceController {
    static async getDevices(req: Request, res: Response) {
        const query = `
            SELECT d.id, d.status, dog.name as dog_name, 
            (SELECT timestamp FROM device_data WHERE device_id = d.id ORDER BY timestamp DESC LIMIT 1) as last_seen
            FROM devices d
            LEFT JOIN dogs dog ON d.id = dog.device_id
            ORDER BY d.created_at DESC
            LIMIT 500
        `;
        const result = await pool.query(query);
        const devices = result.rows.map((d: any) => ({
            ...d,
            error_state: null,
            battery_level: 85,
            firmware_version: '1.2.4'
        }));
        res.json(devices);
    }

    static async assignDevice(req: Request, res: Response) {
        const { id } = req.params;
        const { dog_id } = req.body;

        if (dog_id === null) {
            await pool.query('UPDATE dogs SET device_id = NULL WHERE device_id = $1', [id]);
        } else {
            const dogCheck = await pool.query('SELECT owner_id FROM dogs WHERE id = $1', [dog_id]);
            if (dogCheck.rows.length === 0) return res.status(404).json({ error: 'Dog not found' });

            await pool.query('UPDATE dogs SET device_id = NULL WHERE device_id = $1', [id]);
            await pool.query('UPDATE dogs SET device_id = $1 WHERE id = $2', [id, dog_id]);
        }

        const adminEmail = (req as any).user.email;
        await pool.query(
            'INSERT INTO audit_logs (admin_email, action, details) VALUES ($1, $2, $3)',
            [adminEmail, 'DEVICE_ASSIGNMENT', `Device ${id} assigned to dog ${dog_id}`]
        );

        res.json({ message: 'Device assignment updated' });
    }

    static async getLostPets(req: Request, res: Response) {
        const query = `
            SELECT d.id, d.name, d.breed, d.device_id, d.created_at as lost_since,
                   (SELECT latitude FROM device_data WHERE dog_id = d.id ORDER BY timestamp DESC LIMIT 1) as last_lat,
                   (SELECT longitude FROM device_data WHERE dog_id = d.id ORDER BY timestamp DESC LIMIT 1) as last_lng
            FROM dogs d
            WHERE d.is_lost = true
        `;
        const result = await pool.query(query);
        res.json(result.rows);
    }

    static async getLostPetRoute(req: Request, res: Response) {
        const { id } = req.params;
        const query = `
            SELECT latitude, longitude, timestamp 
            FROM device_data 
            WHERE dog_id = $1 AND timestamp > NOW() - INTERVAL '24 hours'
            ORDER BY timestamp ASC
            LIMIT 500
        `;
        const result = await pool.query(query, [id]);
        res.json(result.rows);
    }
}
