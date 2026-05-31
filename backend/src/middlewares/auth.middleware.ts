import express from "express";
import type { Model } from "mongoose";

import UserModel from "../models/user.model.js";
import { verifyAccessToken } from "../modules/auth/auth.utils.js"
import { AppError } from "../utils/AppError.js";


// Express middleware should be passed to the route chain,
// not called manually inside asyncHandler.
//
// Middleware relies on Express + next() flow:
//
// router.get("/", authMiddleware, asyncHandler(handler))
//
// NOT:
// router.get("/", asyncHandler(authMiddleware), asyncHandler(handler))   // avoid
//
// asyncHandler only wraps route handlers, not middleware. An uncaught throw here
// bypasses Express error handling and causes the request to hang.

// Reason:
// - Generally most middlewares doesn't return a Promise.
// - await won't actually wait. It will instantly move to next(), which will cause the request to hang.
// - next() flow and error handling are managed by Express.
// - Can lead to race conditions or duplicate responses.
// Though, authMiddleware do return a Promise but still it's not recommended.



function CreateAuthMiddleware(Model: Model<unknown>) {

    return async (req: express.Request, res: express.Response, next: express.NextFunction) => {

        try {
            const authorization = req.headers.authorization?.split(" ");

            if (!authorization || authorization[0] !== "Bearer" || !authorization[1]) {
                throw new AppError(401, "Unauthorized Access");
            }

            const accessToken = authorization[1];

            const decodedData = verifyAccessToken(accessToken);

            const user = await Model.findById(decodedData.id).lean();

            if (!user) {
                throw new AppError(401, "Unauthorized Access");
            }

            req.user = user as any;    // cast needed because Model<unknown> loses type info

            next();
        }
        catch (err) {
            next(err);
        }
    }
}

export const UserAuthMiddleware = CreateAuthMiddleware(UserModel)