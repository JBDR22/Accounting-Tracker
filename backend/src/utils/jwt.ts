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

    verifyToken(token: string): JwtPayload {
        try {
            const decoded = jwt.verify(token, JWT_SECRET);

            // --- Payload shape validation ---
            // Guard against tokens with missing or wrongly-typed fields.
            if (
                typeof decoded !== 'object' ||
                decoded === null ||
                typeof (decoded as Record<string, unknown>).id !== 'number' ||
                typeof (decoded as Record<string, unknown>).email !== 'string' ||
                typeof (decoded as Record<string, unknown>).role !== 'string'
            ) {
                throw new Error('TOKEN_INVALID');
            }

            return decoded as JwtPayload;
        } catch (error) {
            if (error instanceof jwt.TokenExpiredError) {
                throw new Error('TOKEN_EXPIRED');
            }
            // Re-throw TOKEN_INVALID from the shape check above,
            // or convert any other jwt error (JsonWebTokenError, etc.) to TOKEN_INVALID.
            if (error instanceof Error && error.message === 'TOKEN_INVALID') {
                throw error;
            }
            throw new Error('TOKEN_INVALID');
        }
    },
};
