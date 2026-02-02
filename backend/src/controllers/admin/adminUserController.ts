import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { pool } from '../../db';
import { logger } from '../../utils/logger';

export class AdminUserController {
    static async getUsers(req: Request, res: Response) {
        const limit = parseInt(req.query.limit as string) || 100;
        const maxLimit = Math.min(limit, 500);
        const result = await pool.query(
            "SELECT id, email, full_name, phone_number, role, is_active, created_at FROM users WHERE role = 'user' ORDER BY created_at DESC LIMIT $1",
            [maxLimit]
        );
        res.json(result.rows);
    }

    static async createUser(req: Request, res: Response) {
        const { email, password, fullName, phoneNumber, role } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const result = await pool.query(
            'INSERT INTO users (email, password_hash, full_name, phone_number, role) VALUES ($1, $2, $3, $4, $5) RETURNING id, email, full_name, role',
            [email, hashedPassword, fullName || 'New User', phoneNumber || null, role || 'user']
        );

        const adminEmail = (req as any).user.email;
        await pool.query(
            'INSERT INTO audit_logs (admin_email, action, details) VALUES ($1, $2, $3)',
            [adminEmail, 'CREATE_USER', `Admin created user: ${email}`]
        );

        res.status(201).json(result.rows[0]);
    }

    static async updateUserStatus(req: Request, res: Response) {
        const { id } = req.params;
        const { role, is_active } = req.body;

        if (role !== undefined) {
            await pool.query('UPDATE users SET role = $1 WHERE id = $2', [role, id]);
        }
        if (is_active !== undefined) {
            await pool.query('UPDATE users SET is_active = $1 WHERE id = $2', [is_active, id]);
        }

        const adminEmail = (req as any).user.email;
        await pool.query(
            'INSERT INTO audit_logs (admin_email, action, details) VALUES ($1, $2, $3)',
            [adminEmail, 'UPDATE_USER_STATUS', `Updated user ${id}: Role=${role ?? 'no change'}, Active=${is_active ?? 'no change'}`]
        );

        res.json({ message: 'User updated successfully' });
    }

    static async updateUser(req: Request, res: Response) {
        const { id } = req.params;
        const { full_name, email, phone_number, role, is_active } = req.body;

        const result = await pool.query(
            `UPDATE users SET 
                full_name = COALESCE($1, full_name),
                email = COALESCE($2, email),
                phone_number = COALESCE($3, phone_number),
                role = COALESCE($4, role),
                is_active = COALESCE($5, is_active)
             WHERE id = $6 RETURNING *`,
            [full_name, email, phone_number, role, is_active, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        const adminEmail = (req as any).user.email;
        await pool.query(
            'INSERT INTO audit_logs (admin_email, action, details) VALUES ($1, $2, $3)',
            [adminEmail, 'EDIT_USER', `Admin edited user ${id} details`]
        );

        res.json(result.rows[0]);
    }

    static async deleteUser(req: Request, res: Response) {
        const { id } = req.params;

        await pool.query('DELETE FROM alerts WHERE dog_id IN (SELECT id FROM dogs WHERE owner_id = $1)', [id]);
        await pool.query('DELETE FROM device_data WHERE device_id IN (SELECT device_id FROM dogs WHERE owner_id = $1)', [id]);
        await pool.query('DELETE FROM dogs WHERE owner_id = $1', [id]);
        const result = await pool.query('DELETE FROM users WHERE id = $1 RETURNING email', [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        const userEmail = result.rows[0].email;
        const adminEmail = (req as any).user.email;

        await pool.query(
            'INSERT INTO audit_logs (admin_email, action, details) VALUES ($1, $2, $3)',
            [adminEmail, 'DELETE_USER', `Deleted user ${userEmail} (ID: ${id})`]
        );

        res.json({ message: 'User and associated data deleted successfully' });
    }
}
