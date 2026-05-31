import express from "express";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import ms, { type StringValue } from "ms";

import { ENV } from "../../config/config.js";
import SessionModel from "../../models/session.model.js";
import * as authTypes from "./auth.types.js";


// Session Helpers
export async function enforceSessionCap(userId: string): Promise<void> {
    const sessions = await SessionModel.find({
        userId,
        revoked: false
    }).sort({ createdAt: 1 }).select("_id").lean();

    if (sessions.length >= ENV.MAX_SESSIONS_PER_USER) {
        const oldestSession = sessions[0];

        if (oldestSession) {
            await SessionModel.deleteOne({
                _id: oldestSession._id
            });
        }
    }
}

// Token Heplers
export const REFRESH_TOKEN_TTL_MS = ms(ENV.REFRESH_TOKEN_TTL as StringValue);

export function signAccessToken(payload: authTypes.JWTPayload): string {
    return jwt.sign(
        payload,
        ENV.ACCESS_TOKEN_SECRET,
        {
            expiresIn: (ENV.ACCESS_TOKEN_TTL as StringValue)
        }
    );
}

export function signRefreshToken(payload: authTypes.JWTPayload): string {
    return jwt.sign(
        payload,
        ENV.REFRESH_TOKEN_SECRET,
        {
            expiresIn: (ENV.REFRESH_TOKEN_TTL as StringValue)
        }
    );
}

// // Throws JsonWebTokenError / TokenExpiredError on failure.
export function verifyRefreshToken(refreshToken: string): authTypes.JWTPayload {
    return jwt.verify(
        refreshToken,
        ENV.REFRESH_TOKEN_SECRET
    ) as authTypes.JWTPayload;
}

export function verifyAccessToken(accessToken: string): authTypes.JWTPayload {
    return jwt.verify(
        accessToken,
        ENV.ACCESS_TOKEN_SECRET
    ) as authTypes.JWTPayload;
}

// // SHA-256 hash of a token.
export function hashToken(token: string): string {
    return crypto.createHash("sha256").update(token).digest("hex");
}


// Cookie Helpers
export function setRefreshCookie(res: express.Response, token: string): void {
    res.cookie("refreshToken", token, {
        httpOnly: true,
        secure: ENV.NODE_ENV === "production",   // HTTPS only in production
        sameSite: "strict",
        maxAge: REFRESH_TOKEN_TTL_MS,
    });
}

export function clearRefreshCookie(res: express.Response): void {
    res.clearCookie("refreshToken", {
        httpOnly: true,
        secure: ENV.NODE_ENV === "production",
        sameSite: "strict",
    });
}