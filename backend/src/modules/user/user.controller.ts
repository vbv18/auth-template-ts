import express from "express";
import type { LeanUserDocument } from "../../models/user.model.js";


// GET /api/user/me
export async function getMe(req: express.Request, res: express.Response) {
    const user = req.user as LeanUserDocument;

    return res.status(200).json({
        username: user.username,
        email: user.email
    });
}