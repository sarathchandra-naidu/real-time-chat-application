const http = require('http');
const WebSocket = require('ws');

const server = http.createServer();

const wss = new WebSocket.Server({ server });

const rooms = new Map();

wss.on('connection', (ws) => {
  console.log('New client connected');

  ws.on('message', (messageAsString) => {
    const data = JSON.parse(messageAsString);

    switch (data.type) {
      case 'join_room':
        if (!rooms.has(data.room)) {
          rooms.set(data.room, new Set());
        }
        rooms.get(data.room).add(ws);
        
        ws.roomId = data.room; 
        console.log(`Client joined room: ${data.room}`);
        break;

      case 'send_message':
      case 'typing':
        const roomClients = rooms.get(data.room);
        
        if (roomClients) {
          roomClients.forEach((client) => {
            if (client !== ws && client.readyState === WebSocket.OPEN) {
              client.send(JSON.stringify(data));
            }
          });
        }
        break;
    }
  });

  ws.on('close', () => {
    console.log('Client disconnected');
    if (ws.roomId && rooms.has(ws.roomId)) {
      const room = rooms.get(ws.roomId);
      room.delete(ws);
      if (room.size === 0) {
        rooms.delete(ws.roomId);
      }
    }
  });
});

server.listen(3001, () => {
  console.log("NATIVE WEBSOCKET SERVER RUNNING ON PORT 3001");
});