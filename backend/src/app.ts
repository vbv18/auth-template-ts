import express from "express";
import cors from "cors";
import morgan from "morgan";
import cookieParser from "cookie-parser";

import authRouter from "./modules/auth/auth.routes.js";
import userRouter from "./modules/user/user.routes.js";
import { errorHandler } from "./middlewares/error.middleware.js";
import { notFoundHandler } from "./middlewares/notFound.middleware.js"
import { ENV } from "./config/config.js";


const app = express();

app.use(cors({
    origin: ENV.ALLOWED_ORIGIN,
    credentials: true
}))

app.use(express.json());
app.use(morgan("dev"));
app.use(cookieParser());


app.use("/api/auth", authRouter);
app.use("/api/user", userRouter);


app.use(notFoundHandler);
app.use(errorHandler);

export default app;