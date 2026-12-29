import mongoose from 'mongoose';
import { config } from '../config/config.js';
import { logger } from '../logger/logger.js';

mongoose.connection.on("disconnected", () => {
    logger.warn("MongoDB disconnected");
});

mongoose.connection.on("reconnected", () => {
    logger.info("MongoDB reconnected");
});

export async function connectDatabase() {
    await mongoose.connect(config.database.uri,
        {serverSelectionTimeoutMS: 5000}
    );
    logger.info("MongoDB connected");
};

export async function disconnectDatabase() {
    await mongoose.disconnect();
}