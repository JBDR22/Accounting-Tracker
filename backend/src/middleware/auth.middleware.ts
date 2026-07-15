import { Request, Response, NextFunction } from 'express';
import { jwtUtils } from '../utils/jwt';

export const authMiddleware = (req: Request, res: Response, next: NextFunction): void => {
    const authHeader = req.headers['authorization'];

    // --- Reject: missing Authorization header ---
    if (!authHeader) {
        res.status(401).json({ error: 'Authorization header is missing.' });
        return;
    }

    // --- Reject: malformed Bearer token ---
    if (!authHeader.startsWith('Bearer ')) {
        res.status(401).json({ error: 'Authorization header must use Bearer scheme.' });
        return;
    }

    const token = authHeader.slice(7); // Strip "Bearer "

    try {
        const payload = jwtUtils.verifyToken(token);
        req.user = payload;
        next();
    } catch (error: any) {
        if (error.message === 'TOKEN_EXPIRED') {
            res.status(401).json({ error: 'Token has expired.' });
            return;
        }
        res.status(401).json({ error: 'Invalid token.' });
    }
};

