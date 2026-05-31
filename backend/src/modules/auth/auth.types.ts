import { Types } from "mongoose";


export type JWTPayload = {
    id: string,
    email: string
};

export type SessionData = {
    userId: Types.ObjectId,
    refreshTokenHash: string,
    ip: string,
    userAgent: string,
    expiresAt: Date,
    revoked?: boolean
}