import { Request, Response } from 'express';
import crypto from 'crypto';
import { pool } from '../../db';

export class AdminVetsController {
    static async getVets(req: Request, res: Response) {
        const result = await pool.query('SELECT * FROM vets ORDER BY is_verified ASC, created_at DESC');
        res.json(result.rows);
    }

    static async registerVet(req: Request, res: Response) {
        const { name, clinic_name, license_number, contact_email } = req.body;

        if (!name || !clinic_name || !license_number || !contact_email) {
            return res.status(400).json({ error: 'All fields are required' });
        }

        const result = await pool.query(
            'INSERT INTO vets (name, clinic_name, license_number, contact_email) VALUES ($1, $2, $3, $4) RETURNING *',
            [name, clinic_name, license_number, contact_email]
        );

        const adminEmail = (req as any).user.email;
        await pool.query(
            'INSERT INTO audit_logs (admin_email, action, details) VALUES ($1, $2, $3)',
            [adminEmail, 'VET_REGISTRATION', `Registered new clinic: ${clinic_name} (${contact_email})`]
        );

        res.status(201).json(result.rows[0]);
    }

    static async verifyVet(req: Request, res: Response) {
        const { id } = req.params;
        const { is_verified } = req.body;
        await pool.query('UPDATE vets SET is_verified = $1 WHERE id = $2', [is_verified, id]);

        const adminEmail = (req as any).user.email;
        await pool.query(
            'INSERT INTO audit_logs (admin_email, action, details) VALUES ($1, $2, $3)',
            [adminEmail, 'VET_VERIFICATION', `Vet ${id} verification set to ${is_verified}`]
        );

        res.json({ message: 'Vet status updated' });
    }

    static async getPartnerKeys(req: Request, res: Response) {
        const result = await pool.query('SELECT id, partner_name, permissions, created_at FROM partner_api_keys ORDER BY created_at DESC');
        res.json(result.rows);
    }

    static async createPartnerKey(req: Request, res: Response) {
        const { partner_name, permissions } = req.body;
        const rawKey = crypto.randomBytes(32).toString('hex');
        const keyHash = crypto.createHash('sha256').update(rawKey).digest('hex');

        await pool.query(
            'INSERT INTO partner_api_keys (partner_name, api_key_hash, permissions) VALUES ($1, $2, $3)',
            [partner_name, keyHash, JSON.stringify(permissions || {})]
        );

        const adminEmail = (req as any).user.email;
        await pool.query(
            'INSERT INTO audit_logs (admin_email, action, details) VALUES ($1, $2, $3)',
            [adminEmail, 'CREATE_API_KEY', `Created API key for partner: ${partner_name}`]
        );

        res.status(201).json({ partner_name, api_key: rawKey });
    }

    static async deletePartnerKey(req: Request, res: Response) {
        const { id } = req.params;
        await pool.query('DELETE FROM partner_api_keys WHERE id = $1', [id]);

        const adminEmail = (req as any).user.email;
        await pool.query(
            'INSERT INTO audit_logs (admin_email, action, details) VALUES ($1, $2, $3)',
            [adminEmail, 'REVOKE_API_KEY', `Revoked API key with ID: ${id}`]
        );

        res.json({ message: 'API Key revoked' });
    }
}
