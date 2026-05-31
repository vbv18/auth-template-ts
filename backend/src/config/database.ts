import mongoose from "mongoose";

import { ENV } from "./config.js";


export async function connectToDB(): Promise<void> {
    try {
        await mongoose.connect(ENV.DB_CONNECTION_STRING);
        console.log("MongoDB connected");
    } catch (err) {
        console.error("MongoDB connection failed:", err);
        process.exit(1);
    }
}

export async function disconnectFromDB(): Promise<void> {
    try {
        await mongoose.connection.close();
        console.log("MongoDB disconnected");
    } catch (err) {
        console.error("Error disconnecting MongoDB:", err);
    }
}

export async function clearDatabase(): Promise<void> {
    try {
        if (!mongoose.connection.db) {
            throw new Error("Database connection not established");
        }

        await mongoose.connection.db.dropDatabase();

        console.log(
            `Database "${mongoose.connection.name}" cleared successfully`
        );

    }
    catch (err) {

        console.error("Error clearing database:", err);
        throw err;
    }
}