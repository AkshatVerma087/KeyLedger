import mongoose from "mongoose";

export function getHealth(req, res) {
    const isConnected = mongoose.connection.readyState === 1;


    res.status(isConnected ? 200 : 503).json({
        status: isConnected ? "ok" : "unhealthy",
        database: isConnected ? "connected" : "disconnected",
    });
}

