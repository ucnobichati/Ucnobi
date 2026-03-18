const express = require("express");
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    maxHttpBufferSize: 1e7
});

app.use(express.static(__dirname));
app.use(express.json({ limit: "15mb" }));

const adminsFile = path.join(__dirname, "admins.json");
const bannedIpsFile = path.join(__dirname, "banned-ips.json");

let onlineUsers = 0;
let waitingUser = null;
let matchingEnabled = true;

const pairs = new Map();
const users = new Map();

function normalizeIp(rawIp) {
    if (!rawIp) return "unknown";
    let ip = Array.isArray(rawIp) ? rawIp[0] : String(rawIp).split(",")[0].trim();
    return ip.replace("::ffff:", "");
}

function removePair(socketId) {
    const pair = pairs.get(socketId);
    if (!pair) return null;

    const partnerId = pair.partnerId;
    pairs.delete(socketId);
    pairs.delete(partnerId);

    return partnerId;
}

function startFinding(socket) {
    if (!matchingEnabled) return;

    if (waitingUser && waitingUser.id !== socket.id) {
        const roomId = "room_" + waitingUser.id + "_" + socket.id;

        socket.join(roomId);
        waitingUser.join(roomId);

        pairs.set(socket.id, { roomId, partnerId: waitingUser.id });
        pairs.set(waitingUser.id, { roomId, partnerId: socket.id });

        io.to(roomId).emit("partner found");
        waitingUser = null;
    } else {
        waitingUser = socket;
        socket.emit("waiting");
    }
}

io.on("connection", (socket) => {
    const ip = normalizeIp(
        socket.handshake.headers["x-forwarded-for"] ||
        socket.handshake.address
    );

    onlineUsers++;
    users.set(socket.id, { ip });

    io.emit("online count", onlineUsers);

    // ================= CHAT =================

    socket.on("find partner", () => {
        if (waitingUser && waitingUser.id === socket.id) return;
        startFinding(socket);
    });

    socket.on("chat message", (data) => {
        const pair = pairs.get(socket.id);
        if (!pair) return;

        io.to(pair.roomId).emit("chat message", {
            senderId: socket.id,
            name: data.name,
            message: data.message
        });
    });

    socket.on("image message", (data) => {
        const pair = pairs.get(socket.id);
        if (!pair) return;

        io.to(pair.roomId).emit("image message", {
            senderId: socket.id,
            name: data.name,
            image: data.image
        });
    });

    socket.on("typing", () => {
        const pair = pairs.get(socket.id);
        if (!pair) return;

        socket.to(pair.roomId).emit("typing");
    });

    socket.on("skip partner", () => {
        if (waitingUser && waitingUser.id === socket.id) {
            waitingUser = null;
        }

        const partnerId = removePair(socket.id);

        if (partnerId) {
            const partner = io.sockets.sockets.get(partnerId);
            if (partner) partner.emit("partner skipped");
        }

        startFinding(socket);
    });

    socket.on("stop finding", () => {
        if (waitingUser && waitingUser.id === socket.id) {
            waitingUser = null;
        }

        const partnerId = removePair(socket.id);

        if (partnerId) {
            const partner = io.sockets.sockets.get(partnerId);
            if (partner) partner.emit("partner left");
        }

        socket.emit("stopped finding");
    });

    socket.on("disconnect", () => {
        onlineUsers = Math.max(0, onlineUsers - 1);
        users.delete(socket.id);

        io.emit("online count", onlineUsers);

        if (waitingUser && waitingUser.id === socket.id) {
            waitingUser = null;
        }

        const partnerId = removePair(socket.id);

        if (partnerId) {
            const partner = io.sockets.sockets.get(partnerId);
            if (partner) partner.emit("partner left");
        }
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log("Server running on http://localhost:" + PORT);
});