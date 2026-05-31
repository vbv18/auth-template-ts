import express from "express";


type AsyncRouteHandler = (
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
) => Promise<unknown>;


export function asyncHandler(fn: AsyncRouteHandler) {
    return (
        req: express.Request,
        res: express.Response,
        next: express.NextFunction
    ) => {
        Promise.resolve(fn(req, res, next))
            .catch(next);
    };
}