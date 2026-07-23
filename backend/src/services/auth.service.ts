import bcrypt from 'bcrypt';
import prisma from '../lib/prisma';
import { jwtUtils, JwtPayload } from '../utils/jwt';

const SALT_ROUNDS = 10;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const authService = {
    async registerUser(fullName: string, email: string, password: string) {
        // --- Normalize inputs ---
        const normalizedFullName = fullName?.trim();
        const normalizedEmail = email?.trim().toLowerCase();

        // --- Validation ---
        if (!normalizedFullName) {
            throw new Error('VALIDATION_FULL_NAME_REQUIRED');
        }

        if (!normalizedEmail) {
            throw new Error('VALIDATION_EMAIL_REQUIRED');
        }

        if (!EMAIL_REGEX.test(normalizedEmail)) {
            throw new Error('VALIDATION_EMAIL_INVALID');
        }

        if (!password) {
            throw new Error('VALIDATION_PASSWORD_REQUIRED');
        }

        if (password.length < 6) {
            throw new Error('VALIDATION_PASSWORD_TOO_SHORT');
        }

        // --- Duplicate email check ---
        const existingUser = await prisma.user.findUnique({
            where: { email: normalizedEmail },
        });

        if (existingUser) {
            throw new Error('EMAIL_ALREADY_EXISTS');
        }

        // --- Create user ---
        const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

        const user = await prisma.user.create({
            data: {
                fullName: normalizedFullName,
                email: normalizedEmail,
                password: hashedPassword,
            },
            select: {
                id: true,
                fullName: true,
                email: true,
                role: true,
                createdAt: true,
                // password intentionally excluded
            },
        });

        const payload: JwtPayload = {
            id: user.id,
            email: user.email,
            role: user.role,
        };

        const token = jwtUtils.generateToken(payload);

        return { token, user };
    },

    async loginUser(email: string, password: string) {
        // --- Normalize inputs ---
        const normalizedEmail = email?.trim().toLowerCase();

        // --- Validation ---
        if (!normalizedEmail) {
            throw new Error('VALIDATION_EMAIL_REQUIRED');
        }

        if (!password) {
            throw new Error('VALIDATION_PASSWORD_REQUIRED');
        }

        // --- Find user ---
        const user = await prisma.user.findUnique({
            where: { email: normalizedEmail },
        });

        if (!user) {
            // Distinct code for internal logging; client receives a generic 401
            throw new Error('USER_NOT_FOUND');
        }

        // --- Verify password ---
        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            throw new Error('INVALID_CREDENTIALS');
        }

        // --- Return safe user (password intentionally excluded) ---
        const safeUser = {
            id: user.id,
            fullName: user.fullName,
            email: user.email,
            role: user.role,
            createdAt: user.createdAt,
        };

        // --- Generate JWT ---
        const payload: JwtPayload = {
            id: user.id,
            email: user.email,
            role: user.role,
        };

        const token = jwtUtils.generateToken(payload);

        return { token, user: safeUser };
    },

    async getMe(id: number) {
        // --- Fetch latest user data from DB ---
        const user = await prisma.user.findUnique({
            where: { id },
            select: {
                id: true,
                fullName: true,
                email: true,
                role: true,
                createdAt: true,
                // password intentionally excluded
            },
        });

        if (!user) {
            // User was deleted after the JWT was issued
            throw new Error('USER_NOT_FOUND');
        }

        return user;
    },
};
