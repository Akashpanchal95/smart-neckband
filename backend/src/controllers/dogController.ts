import { Request, Response } from 'express';
import { pool } from '../db';

export class DogController {
    static async getSelection(req: Request, res: Response) {
        const limit = Math.min(parseInt(req.query.limit as string) || 100, 500);
        const search = (req.query.search as string)?.trim() || null;
        let result;
        if (search) {
            const pattern = `%${search}%`;
            result = await pool.query(
                'SELECT id, name, breed FROM dogs WHERE name ILIKE $1 OR breed ILIKE $2 ORDER BY name ASC LIMIT $3',
                [pattern, pattern, limit]
            );
        } else {
            result = await pool.query(
                'SELECT id, name, breed FROM dogs ORDER BY created_at DESC LIMIT $1',
                [limit]
            );
        }
        res.json(result.rows);
    }

    static async listDogs(req: Request, res: Response) {
        const page = Math.max(1, parseInt(req.query.page as string) || 1);
        const limit = Math.min(Math.max(1, parseInt(req.query.limit as string) || 20), 100);
        const search = (req.query.search as string)?.trim() || null;
        const offset = (page - 1) * limit;

        const whereClause = search ? 'WHERE name ILIKE $1 OR breed ILIKE $1' : '';
        const pattern = search ? `%${search}%` : null;
        const countParams = pattern ? [pattern] : [];
        const listParams = pattern ? [pattern, limit, offset] : [limit, offset];

        const countResult = await pool.query(`SELECT COUNT(*)::int as total FROM dogs ${whereClause}`, countParams);
        const total = countResult.rows[0]?.total ?? 0;
        const totalPages = Math.max(1, Math.ceil(total / limit));

        const listQuery = search
            ? 'SELECT * FROM dogs WHERE name ILIKE $1 OR breed ILIKE $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3'
            : 'SELECT * FROM dogs ORDER BY created_at DESC LIMIT $1 OFFSET $2';
        const result = await pool.query(listQuery, listParams);

        res.json({ dogs: result.rows, total, page, limit, totalPages });
    }

    static async registerDog(req: Request, res: Response) {
        const { name, breed, device_id } = req.body;
        if (!name || !breed) return res.status(400).json({ error: 'Name and breed are required' });

        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            if (device_id) {
                const checkRes = await client.query('SELECT id FROM dogs WHERE device_id = $1', [device_id]);
                if (checkRes.rowCount && checkRes.rowCount > 0) {
                    await client.query('ROLLBACK');
                    return res.status(400).json({ error: 'cannot be saved, due to device already mapped' });
                }
                await client.query("INSERT INTO devices (id, status) VALUES ($1, 'active') ON CONFLICT (id) DO NOTHING", [device_id]);
            }
            const result = await client.query('INSERT INTO dogs (name, breed, device_id) VALUES ($1, $2, $3) RETURNING *', [name, breed, device_id || null]);
            await client.query('COMMIT');
            res.status(201).json(result.rows[0]);
        } catch (err) {
            await client.query('ROLLBACK');
            throw err;
        } finally {
            client.release();
        }
    }

    static async getTelemetry(req: Request, res: Response) {
        const { id } = req.params;
        const limit = Math.min(Math.max(1, parseInt(req.query.limit as string) || 20), 30);
        const result = await pool.query(
            'SELECT id, dog_id, device_id, heart_rate, temperature, latitude, longitude, activity_type, battery_level, timestamp FROM device_data WHERE dog_id = $1 ORDER BY timestamp DESC LIMIT $2',
            [id, limit]
        );
        res.json(result.rows);
    }

    static async updateDog(req: Request, res: Response) {
        const { id } = req.params;
        const { name, breed, device_id } = req.body;
        if (!name || !breed) return res.status(400).json({ error: 'Name and breed are required' });

        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            if (device_id) {
                const checkRes = await client.query('SELECT id FROM dogs WHERE device_id = $1 AND id != $2', [device_id, id]);
                if (checkRes.rowCount && checkRes.rowCount > 0) {
                    await client.query('ROLLBACK');
                    return res.status(400).json({ error: 'cannot be saved, due to device already mapped' });
                }
                await client.query("INSERT INTO devices (id, status) VALUES ($1, 'active') ON CONFLICT (id) DO NOTHING", [device_id]);
            }
            const result = await client.query('UPDATE dogs SET name = $1, breed = $2, device_id = $3 WHERE id = $4 RETURNING *', [name, breed, device_id || null, id]);
            if (result.rowCount === 0) {
                await client.query('ROLLBACK');
                return res.status(404).json({ error: 'Dog not found' });
            }
            await client.query('COMMIT');
            res.json(result.rows[0]);
        } catch (err) {
            await client.query('ROLLBACK');
            throw err;
        } finally {
            client.release();
        }
    }

    static async deleteDog(req: Request, res: Response) {
        const { id } = req.params;
        const result = await pool.query('DELETE FROM dogs WHERE id = $1 RETURNING *', [id]);
        if (result.rowCount === 0) return res.status(404).json({ error: 'Dog not found' });
        res.json({ message: 'Dog deleted successfully', dog: result.rows[0] });
    }

    static async updateStatus(req: Request, res: Response) {
        const { id } = req.params;
        const { is_lost } = req.body;
        if (typeof is_lost !== 'boolean') return res.status(400).json({ error: 'is_lost must be a boolean' });

        const result = await pool.query('UPDATE dogs SET is_lost = $1 WHERE id = $2 RETURNING *', [is_lost, id]);
        if (result.rowCount === 0) return res.status(404).json({ error: 'Dog not found' });
        res.json(result.rows[0]);
    }
}
