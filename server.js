import { WebSocketServer } from 'ws';
import { createServer } from 'http';

// --- Server Configuration ---
// Hosting providers like Render use the PORT environment variable.
// We default to 8080 for local testing.
const PORT = process.env.PORT || 8080; 

// A map to track unique player IDs and their corresponding WebSocket objects
const clients = new Map();

// Generate a simple unique ID for each client
const generateClientId = () => Math.random().toString(36).substring(2, 9);

// Create a basic HTTP server, which the WebSocket server will attach to
const server = createServer();
const wss = new WebSocketServer({ server });

wss.on('connection', (ws) => {
    // 1. Assign a unique ID and store the client
    const clientId = generateClientId();
    clients.set(clientId, ws);
    console.log(`[CONNECT] Client connected. ID: ${clientId}. Total clients: ${clients.size}`);

    // 2. Notify the new client of their assigned ID and the current game state
    const welcomeMessage = JSON.stringify({
        type: "welcome",
        id: clientId,
        message: "You have joined the server.",
        playerCount: clients.size
    });
    ws.send(welcomeMessage);

    // 3. Handle messages from the client
    ws.on('message', (message) => {
        try {
            const data = JSON.parse(message.toString());
            // Add the sender's ID to the data payload
            data.senderId = clientId;
            
            // Log the received message
            // console.log(`[MESSAGE] From ${clientId}:`, data);

            // Broadcast the message to all OTHER connected clients
            broadcast(JSON.stringify(data), clientId);

        } catch (error) {
            console.error(`Error parsing message from ${clientId}:`, error);
        }
    });

    // 4. Handle client disconnection
    ws.on('close', () => {
        clients.delete(clientId);
        console.log(`[DISCONNECT] Client disconnected. ID: ${clientId}. Total clients: ${clients.size}`);
        
        // Broadcast the disconnect event to remaining players
        const disconnectMessage = JSON.stringify({
            type: "disconnect",
            id: clientId,
            message: "Player left the game."
        });
        broadcast(disconnectMessage);
    });
});

/**
 * Sends a message to all connected clients, optionally excluding one.
 * @param {string} message - The JSON string message to send.
 * @param {string} [excludeId=null] - Optional ID of the client to exclude from the broadcast.
 */
function broadcast(message, excludeId = null) {
    clients.forEach((clientWs, id) => {
        if (id !== excludeId && clientWs.readyState === clientWs.OPEN) {
            clientWs.send(message);
        }
    });
}

// Start the HTTP server, which also starts the WebSocket server
server.listen(PORT, () => {
    console.log(`--- WebSocket Server is running on port ${PORT} ---`);
    console.log(`For local testing, use: ws://localhost:${PORT}`);
    console.log(`For public hosting (like Render), use the 'wss://' public URL.`);
});
