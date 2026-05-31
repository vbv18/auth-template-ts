import { Router } from "express";

import { UserAuthMiddleware } from "../../middlewares/auth.middleware.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import * as userController from "./user.controller.js";

const userRouter = Router();


// GET /api/user/me
userRouter.get("/me", UserAuthMiddleware, asyncHandler(userController.getMe));


export default userRouter;