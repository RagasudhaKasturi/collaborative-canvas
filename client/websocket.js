class SocketManager {
    constructor(canvasManager) {
        const urlParams = new URLSearchParams(window.location.search);
        const roomId = urlParams.get('room') || 'general';
        
        console.log(`Connecting to room: ${roomId}`);

        this.socket = io({
            query: { room: roomId }
        });
        
        this.canvas = canvasManager;
        this.myId = null;
        this.users = {}; 
        this.cursors = {}; 
        
        this.setupEvents();
    }

    setupEvents() {
        this.socket.on('init', (data) => {
            this.myId = data.id;
            data.users.forEach(user => {
                this.users[user.id] = user;
            });
            this.updateUserList();
            window.app.history = data.history;
            this.canvas.redrawCanvas(data.history);
        });

        this.socket.on('user_joined', (user) => {
             this.users[user.id] = user;
             this.updateUserList();
        });

        this.socket.on('user_left', (id) => {
            delete this.users[id];
            this.updateUserList();
            if (this.cursors[id]) {
                this.cursors[id].remove();
                delete this.cursors[id];
            }
        });

        this.socket.on('draw_point', (data) => {
            const ctx = this.canvas.ctx;
            ctx.beginPath();
            ctx.lineWidth = data.size;
            ctx.lineCap = 'round';
            ctx.strokeStyle = data.color;
            ctx.moveTo(data.lastX, data.lastY);
            ctx.lineTo(data.x, data.y);
            ctx.stroke();
            ctx.closePath();
        });

        this.socket.on('history_sync', (history) => {
            window.app.history = history;
            this.canvas.redrawCanvas(history);
        });

        this.socket.on('cursor_update', (data) => {
            this.updateCursor(data.id, data.x, data.y);
        });
    }

    emitDrawPoint(x, y, lastX, lastY, color, size) {
        this.socket.emit('draw_point', { x, y, lastX, lastY, color, size });
    }

    emitDrawEnd(pathData) {
        this.socket.emit('draw_end', pathData);
    }
    
    // NEW: Send loaded history to server
    emitLoadHistory(history) {
        this.socket.emit('load_history', history);
    }

    emitCursorMove(x, y) {
        this.socket.emit('cursor_move', { x, y });
    }

    emitUndo() { this.socket.emit('undo'); }
    emitRedo() { this.socket.emit('redo'); }

    updateUserList() {
        const countEl = document.getElementById('userCount');
        const listEl = document.getElementById('user-list');
        const userIds = Object.keys(this.users);
        
        if (countEl) countEl.innerText = `${userIds.length}`;

        if (listEl) {
            listEl.innerHTML = '';
            userIds.forEach(id => {
                const user = this.users[id];
                const dot = document.createElement('div');
                dot.className = 'user-dot';
                dot.style.backgroundColor = user.color;
                dot.title = user.name || "User"; 
                if (id === this.myId) dot.style.border = "2px solid #000";
                listEl.appendChild(dot);
            });
        }
    }

    updateCursor(id, x, y) {
        if (!this.cursors[id]) {
            const cursor = document.createElement('div');
            cursor.className = 'user-cursor';
            const user = this.users[id];
            const userColor = user ? user.color : 'red';
            const userName = user ? user.name : 'User';

            cursor.innerHTML = `
                <svg width="20" height="20" viewBox="0 0 20 20" style="fill: ${userColor};">
                    <path d="M0,0 L0,15 L5,10 L12,12 L0,0 Z" />
                </svg>
                <span class="cursor-label" style="background-color: ${userColor}">
                    ${userName}
                </span>
            `;
            document.getElementById('cursor-layer').appendChild(cursor);
            this.cursors[id] = cursor;
        }
        this.cursors[id].style.transform = `translate(${x}px, ${y}px)`;
    }
}