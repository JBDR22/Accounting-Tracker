import bcrypt from 'bcrypt';
import prisma from '../lib/prisma';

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

        if (password.length < 8) {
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

        return user;
    },
};
