const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const roomManager = require('./rooms');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
    cors: { origin: "*" },
    maxHttpBufferSize: 1e7 // Allow up to 10MB for JSON files
});

app.use(express.static(path.join(__dirname, '../client')));

const users = {};

const getRandomColor = () => {
    const letters = '0123456789ABCDEF';
    let color = '#';
    for (let i = 0; i < 6; i++) {
        color += letters[Math.floor(Math.random() * 16)];
    }
    return color;
};

io.on('connection', (socket) => {
    const roomId = socket.handshake.query.room || 'general';
    socket.join(roomId);

    const { room, assignedNumber } = roomManager.joinRoom(roomId, socket.id);
    const roomState = room.state;
    const friendlyName = `User ${assignedNumber}`;
    
    users[socket.id] = { 
        id: socket.id, 
        color: getRandomColor(),
        room: roomId,
        name: friendlyName
    };

    console.log(`${friendlyName} (${socket.id}) joined ${roomId}`);

    const roomUsers = Object.values(users).filter(u => u.room === roomId);
    socket.emit('init', {
        id: socket.id,
        users: roomUsers,
        history: roomState.getHistory()
    });

    socket.to(roomId).emit('user_joined', users[socket.id]);

    socket.on('ping', (callback) => {
        if (typeof callback === 'function') callback();
    });

    // --- EVENTS ---

    socket.on('draw_point', (data) => {
        socket.to(roomId).emit('draw_point', data);
    });

    socket.on('draw_end', (pathData) => {
        roomState.addPath(pathData);
    });

    // NEW: Handle Global Load Session
    socket.on('load_history', (newHistory) => {
        if (roomState.setHistory(newHistory)) {
            // Broadcast the NEW history to everyone in the room
            io.to(roomId).emit('history_sync', newHistory);
        }
    });

    socket.on('cursor_move', (pos) => {
        socket.to(roomId).emit('cursor_update', { id: socket.id, x: pos.x, y: pos.y });
    });

    socket.on('undo', () => {
        if (roomState.undo()) {
            io.to(roomId).emit('history_sync', roomState.getHistory());
        }
    });

    socket.on('redo', () => {
        if (roomState.redo()) {
            io.to(roomId).emit('history_sync', roomState.getHistory());
        }
    });

    socket.on('disconnect', () => {
        roomManager.leaveRoom(roomId, socket.id);
        delete users[socket.id];
        io.to(roomId).emit('user_left', socket.id);
        console.log(`${friendlyName} left ${roomId}`);
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});