import mongoose, { Types } from "mongoose";

const Schema = mongoose.Schema;
const ObjectId = Schema.Types.ObjectId;


const SessionSchema = new Schema(
    {
        userId: {
            type: ObjectId,
            ref: "users",
            required: true,
            index: true
        },
        refreshTokenHash: {
            type: String,
            required: true,
            unique: true
        },
        ip: {
            type: String,
            required: true
        },
        userAgent: {
            type: String,
            required: true
        },
        revoked: {
            type: Boolean,
            default: false,
            index: true
        },
        // So that DB auto-deletes expired sessions so the collection doesn't grow unboundedly.
        expiresAt: {
            type: Date,
            required: true,
            index: { expires: 0 }
        }
    },
    {
        timestamps: true
    }
);

export type SessionDocument = {
    _id: Types.ObjectId;
    userId: Types.ObjectId;
    refreshTokenHash: string;
    ip: string;
    userAgent: string;
    revoked: boolean;
    expiresAt: Date;
};

const SessionModel = mongoose.model("sessions", SessionSchema);


export default SessionModel;