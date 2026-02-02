import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { pool } from '../db';

const SECRET_KEY = process.env.JWT_SECRET || 'super_secret_key_change_me';

interface AuthRequest extends Request {
    user?: any;
}

export const authenticateAdmin = async (req: AuthRequest, res: Response, next: NextFunction) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.sendStatus(401);

    try {
        const decoded: any = jwt.verify(token, SECRET_KEY);

        // Verify user role from DB to ensure it's still current
        const result = await pool.query('SELECT role FROM users WHERE id = $1', [decoded.id]);

        if (result.rows.length === 0) {
            return res.sendStatus(403);
        }

        const userRole = String(result.rows[0].role || '').toLowerCase();

        if (userRole === 'admin' || userRole === 'super_admin') {
            req.user = decoded;
            next();
        } else {
            return res.sendStatus(403); // Forbidden for non-admins
        }
    } catch (err) {
        return res.sendStatus(403);
    }
};
