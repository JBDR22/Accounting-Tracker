import { Request, Response } from 'express';
import { authService } from '../services/auth.service';

export const authController = {
    async register(req: Request, res: Response): Promise<void> {
        const { fullName, email, password } = req.body;

        try {
            const { token, user } = await authService.registerUser(fullName, email, password);
            res.status(201).json({
                message: 'User registered successfully.',
                token,
                user,
            });
        } catch (error: any) {
            switch (error.message) {
                case 'VALIDATION_FULL_NAME_REQUIRED':
                    res.status(400).json({ error: 'fullName is required.' });
                    return;
                case 'VALIDATION_EMAIL_REQUIRED':
                    res.status(400).json({ error: 'email is required.' });
                    return;
                case 'VALIDATION_EMAIL_INVALID':
                    res.status(400).json({ error: 'email format is invalid.' });
                    return;
                case 'VALIDATION_PASSWORD_REQUIRED':
                    res.status(400).json({ error: 'password is required.' });
                    return;
                case 'VALIDATION_PASSWORD_TOO_SHORT':
                    res.status(400).json({ error: 'password must be at least 6 characters.' });
                    return;
                case 'EMAIL_ALREADY_EXISTS':
                    res.status(409).json({ error: 'Email is already in use.' });
                    return;
                default:
                    console.error('[register]', error);
                    res.status(500).json({ error: 'Internal server error.' });
            }
        }
    },

    async login(req: Request, res: Response): Promise<void> {
        const { email, password } = req.body;

        try {
            const { token, user } = await authService.loginUser(email, password);
            res.status(200).json({
                message: 'Login successful.',
                token,
                user,
            });
        } catch (error: any) {
            switch (error.message) {
                case 'VALIDATION_EMAIL_REQUIRED':
                    res.status(400).json({ error: 'email is required.' });
                    return;
                case 'VALIDATION_PASSWORD_REQUIRED':
                    res.status(400).json({ error: 'password is required.' });
                    return;
                case 'USER_NOT_FOUND':
                    // Intentionally same response as INVALID_CREDENTIALS
                    console.warn('[login] USER_NOT_FOUND for:', email);
                    res.status(401).json({ error: 'Invalid email or password.' });
                    return;
                case 'INVALID_CREDENTIALS':
                    res.status(401).json({ error: 'Invalid email or password.' });
                    return;
                default:
                    console.error('[login]', error);
                    res.status(500).json({ error: 'Internal server error.' });
            }
        }
    },

    async me(req: Request, res: Response): Promise<void> {
        // --- Guard: req.user should always be set by authMiddleware ---
        // This check defends against accidental route misconfiguration.
        if (!req.user) {
            res.status(401).json({ error: 'Unauthorized.' });
            return;
        }

        try {
            const user = await authService.getMe(req.user.id);
            res.status(200).json({ user });
        } catch (error: any) {
            switch (error.message) {
                case 'USER_NOT_FOUND':
                    res.status(404).json({ error: 'User not found.' });
                    return;
                default:
                    console.error('[me]', error);
                    res.status(500).json({ error: 'Internal server error.' });
            }
        }
    },
};
