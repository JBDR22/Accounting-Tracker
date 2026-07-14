import { Request, Response, NextFunction } from 'express';

// Placeholder — JWT validation middleware will be implemented in a future milestone.
export const authMiddleware = (req: Request, res: Response, next: NextFunction): void => {
    next();
};
