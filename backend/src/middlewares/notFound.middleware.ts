import express from "express";
import { AppError } from "../utils/AppError.js";


// Catch - all for unmatched routes
export function notFoundHandler(req: express.Request, res: express.Response, next: express.NextFunction) {
    next(
        new AppError(
            404,
            `Route ${req.method} ${req.originalUrl} not found.`
        )
    );
}