const DrawingState = require('./drawing-state');

class RoomManager {
    constructor() {
        // Map: roomId -> { state, users, nextUserNumber }
        this.rooms = new Map();
    }

    joinRoom(roomId, socketId) {
        if (!this.rooms.has(roomId)) {
            this.rooms.set(roomId, {
                state: new DrawingState(),
                users: new Set(),
                nextUserNumber: 1 // Start counting from 1
            });
            console.log(`Created new room: ${roomId}`);
        }
        
        const room = this.rooms.get(roomId);
        room.users.add(socketId);
        
        // Assign the number and increment the counter
        const assignedNumber = room.nextUserNumber;
        room.nextUserNumber++; 
        
        return { room, assignedNumber };
    }

    leaveRoom(roomId, socketId) {
        if (this.rooms.has(roomId)) {
            const room = this.rooms.get(roomId);
            room.users.delete(socketId);
            
            if (room.users.size === 0) {
                this.rooms.delete(roomId);
                console.log(`Room empty, deleted: ${roomId}`);
            }
        }
    }
}

module.exports = new RoomManager();