


// isOperational = true, distinguishes these from unexpected programmer errors
// isOperational = false, which the error handler treats differently.


export class AppError extends Error {
    public readonly statusCode: number;
    public readonly isOperational: boolean;
    public readonly details?: unknown;

    constructor(statusCode: number, message: string, details?: unknown, isOperational = true) {
        super(message);

        this.statusCode = statusCode;
        this.details = details;
        this.isOperational = isOperational;

        Error.captureStackTrace(this, this.constructor);
    }
}