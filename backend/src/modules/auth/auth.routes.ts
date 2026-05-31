import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import * as authController from "./auth.controller.js";

const authRouter = Router();


// POST /api/auth/register
authRouter.post("/register", asyncHandler(authController.register));

// POST /api/auth/login
authRouter.post("/login", asyncHandler(authController.login));

// GET /api/auth/refresh-token
authRouter.post("/refresh-token", asyncHandler(authController.refreshToken));

// POST /api/auth/logout
authRouter.post("/logout", asyncHandler(authController.logout));

// POST /api/auth/logout-all
authRouter.post("/logout-all", asyncHandler(authController.logoutAll));


export default authRouter;