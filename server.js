// --- Multiplayer WebSocket Server for Godot ---
import WebSocket, { WebSocketServer } from 'ws';
import { createServer } from 'http';

const PORT = process.env.PORT || 8080;
const clients = new Map();
const server = createServer();
const wss = new WebSocketServer({ server });

const genId = () => Math.random().toString(36).substring(2, 9);

wss.on("connection", (ws) => {
    const id = genId();
    clients.set(id, ws);
    console.log(`[JOIN] ${id} connected (${clients.size} online)`);

    // Send welcome message
    ws.send(JSON.stringify({ type: "welcome", id }));

    // Notify others a new player joined
    broadcast(JSON.stringify({ type: "new_player", id }), id);

    ws.on("message", (msg) => {
        try {
            const data = JSON.parse(msg.toString());
            data.id = id;
            // Broadcast movement updates
            if (data.type === "update") broadcast(JSON.stringify(data), id);
        } catch (err) {
            console.error("Invalid JSON:", err);
        }
    });

    ws.on("close", () => {
        clients.delete(id);
        broadcast(JSON.stringify({ type: "leave", id }));
        console.log(`[LEAVE] ${id} disconnected (${clients.size} left)`);
    });
});

function broadcast(msg, excludeId = null) {
    for (const [id, ws] of clients.entries()) {
        if (id !== excludeId && ws.readyState === WebSocket.OPEN) {
            ws.send(msg);
        }
    }
}

server.listen(PORT, () => console.log(`✅ Server running on ws://localhost:${PORT}`));
