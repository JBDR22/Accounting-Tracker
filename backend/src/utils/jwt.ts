import jwt from 'jsonwebtoken';

// --- Startup guard ---
// Fail loudly at boot time if JWT_SECRET is not configured.
if (!process.env.JWT_SECRET) {
    throw new Error(
        '[jwt.ts] JWT_SECRET is not defined. ' +
        'Please add JWT_SECRET to your .env file before starting the server.'
    );
}

const JWT_SECRET: string = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = '24h';

export interface JwtPayload {
    id: number;
    email: string;
    role: string;
}

export const jwtUtils = {
    generateToken(payload: JwtPayload): string {
        return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
    },
};
