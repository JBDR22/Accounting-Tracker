import express, { Application, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import authRouter from './routes/auth.routes';
import prRouter from './routes/pr.routes';

dotenv.config();

const app: Application = express();

// Middleware
app.use(cors());
app.use(express.json());

// Prisma Client
const prisma = new PrismaClient();

// Routes
app.get('/', (req: Request, res: Response) => {
    res.json({ status: 'Backend is running' });
});

// Auth routes
app.use('/api/auth', authRouter);

// Purchase Request routes
app.use('/api/purchase-requests', prRouter);


app.get('/api/health/database', async (req: Request, res: Response) => {
    try {
        await prisma.$queryRaw`SELECT 1`;
        res.json({ status: 'connected' });
    } catch (error: any) {
        res.status(500).json({ status: 'failed', error: error.message });
    }
});

// Basic Error Handling
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Something went wrong!' });
});

export default app;
