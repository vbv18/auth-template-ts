import express from "express";
import bcrypt from "bcrypt";

import UserModel from "../../models/user.model.js";
import SessionModel from "../../models/session.model.js";
import { ENV } from "../../config/config.js";
import { enforceSessionCap, REFRESH_TOKEN_TTL_MS, signAccessToken, signRefreshToken, verifyRefreshToken, hashToken, setRefreshCookie, clearRefreshCookie } from "./auth.utils.js";
import { AppError } from "../../utils/AppError.js";
import * as authValidator from "./auth.validation.js";
import * as authTypes from "./auth.types.js";


// POST /api/auth/login
export async function register(req: express.Request, res: express.Response) {

    const parsedBody = authValidator.registerSchema.safeParse(req.body);

    if (!parsedBody.success) {
        throw new AppError(400, "Register validation failed", parsedBody.error.flatten().fieldErrors);
    }

    const { username, email, password } = parsedBody.data;

    const existing = await UserModel.findOne({ $or: [{ username }, { email }] }).lean();

    if (existing) {
        throw new AppError(409, "Username or email already exists.");
    }

    const passwordHash = await bcrypt.hash(password, ENV.SALT_ROUNDS);

    const user = await UserModel.create({
        username: username,
        email: email,
        passwordHash: passwordHash
    });

    const payload: authTypes.JWTPayload = {
        id: user._id.toString(),
        email: user.email
    }

    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken(payload)

    const sessionData: authTypes.SessionData = {
        userId: user._id,
        refreshTokenHash: hashToken(refreshToken),
        ip: req.ip ?? "unknown",
        userAgent: req.headers["user-agent"] ?? "unknown",
        expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS)
    };

    await SessionModel.create(sessionData);

    setRefreshCookie(res, refreshToken);

    return res.status(201).json({
        message: "User registered successfully",
        user: {
            username: username,
            email: email
        },
        accessToken: accessToken
    });
};


// POST /api/auth/login
export async function login(req: express.Request, res: express.Response) {

    const parsedBody = authValidator.loginSchema.safeParse(req.body);

    if (!parsedBody.success) {
        throw new AppError(400, "Login validation failed", parsedBody.error.flatten().fieldErrors);
    }

    // identifier : username or email
    const { identifier, password } = parsedBody.data;

    const user = await UserModel.findOne({
        $or: [
            { username: identifier },
            { email: identifier.toLowerCase() }
        ]
    }).lean();

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
        throw new AppError(401, "Invalid credentials");
    }

    const payload: authTypes.JWTPayload = {
        id: user._id.toString(),
        email: user.email
    };

    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken(payload);

    await enforceSessionCap(user._id.toString());

    const sessionData: authTypes.SessionData = {
        userId: user._id,
        refreshTokenHash: hashToken(refreshToken),
        ip: req.ip ?? "unknown",
        userAgent: req.headers["user-agent"] ?? "unknown",
        expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS)
    }

    await SessionModel.create(sessionData);

    setRefreshCookie(res, refreshToken);

    return res.status(200).json({
        message: "User logged in successfully",
        user: {
            username: user.username,
            email: user.email
        },
        accessToken: accessToken
    });
};


// POST /api/auth/refresh-token
export async function refreshToken(req: express.Request, res: express.Response) {

    const refreshToken: string = req.cookies.refreshToken;

    if (!refreshToken) {
        throw new AppError(401, "Unauthorized Acess");
    }

    const decodedData = verifyRefreshToken(refreshToken);

    // READY FOR ATOMIC ROTATION OF REFRESH TOKEN ;)
    //
    // // for checking if recieved Refresh Token is revoked
    const refreshTokenHash = hashToken(refreshToken);

    const payload: authTypes.JWTPayload = {
        id: decodedData.id,
        email: decodedData.email
    }

    const newAccessToken = signAccessToken(payload);
    const newRefreshToken = signRefreshToken(payload);
    const newRefreshTokenHash = hashToken(newRefreshToken);

    // // ATOMIC SWAP
    const session = await SessionModel.findOneAndUpdate(
        {
            refreshTokenHash: refreshTokenHash,
            revoked: false
        },
        {
            refreshTokenHash: newRefreshTokenHash,
            revoked: false,
            expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS)
        }
    )

    if (!session) {
        // The token passed JWT verification but has no matching live session.
        // This means either:
        //   (a) The token was already rotated (concurrent request won the race), OR
        //   (b) An attacker is replaying a previously stolen+rotated token.
        //
        // We can't distinguish (a) from (b), so we treat it as a potential theft:
        // revoke ALL sessions for this user (session family invalidation).

        await SessionModel.updateMany(
            {
                userId: decodedData.id
            },
            {
                revoked: true
            }
        );

        clearRefreshCookie(res);

        throw new AppError(401, "Alert! Token might have been compromised. \nAll sessions revoked. \nPlease login again.");
    }

    setRefreshCookie(res, newRefreshToken);

    return res.status(200).json({
        message: "Access Token refreshed successfully",
        accessToken: newAccessToken
    });
}


// POST /api/auth/logout
export async function logout(req: express.Request, res: express.Response) {

    const refreshToken: string = req.cookies.refreshToken;

    if (!refreshToken) {
        throw new AppError(400, "No active session.");
    }

    // Atomic Swap
    const session = await SessionModel.findOneAndUpdate(
        {
            refreshTokenHash: hashToken(refreshToken),
            revoked: false
        },
        {
            revoked: true
        }
    );

    // Now we have two possibilities -
    //     (a) Active session found --> revoke it,
    //     (b) Couldn't find a session or already revoked
    // Either case, we need to clear cookies
    clearRefreshCookie(res);

    if (!session) {
        throw new AppError(400, "Session not found or already logged out.");
    }

    return res.status(200).json({
        message: "Logged out successfully."
    });
}


// POST /api/auth/logout-all
export async function logoutAll(req: express.Request, res: express.Response) {

    const refreshToken: string = req.cookies.refreshToken;

    if (!refreshToken) {
        throw new AppError(400, "No active session.");
    }

    const decodedData = verifyRefreshToken(refreshToken);

    await SessionModel.updateMany(
        {
            userId: decodedData.id,
            revoked: false
        },
        {
            revoked: true
        }
    )

    clearRefreshCookie(res);

    return res.status(200).json({
        message: "Logged out from all devices."
    });
}