import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { debugLog } from '../utils/debugLog';

const SECRET_KEY = process.env.JWT_SECRET || 'super_secret_key_change_me';

export interface AuthRequest extends Request {
    user?: any;
}

export const authenticateToken = (req: AuthRequest, res: Response, next: NextFunction) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.sendStatus(401);

    jwt.verify(token, SECRET_KEY, (err: any, user: any) => {
        if (err) {
            // #region agent log
            debugLog({ location: 'auth.ts:authenticateToken', message: 'auth_401_invalid_token', data: { method: req.method, url: req.originalUrl, hasToken: !!token }, timestamp: Date.now(), sessionId: 'debug-session', hypothesisId: 'H_AUTH' });
            // #endregion
            // 401 Unauthorized = invalid/expired token (correct semantics; 403 is for valid-but-forbidden)
            return res.sendStatus(401);
        }
        req.user = user;
        next();
    });
};
