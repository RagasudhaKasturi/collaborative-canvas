const canvasManager = new CanvasManager();
const socketManager = new SocketManager(canvasManager);
const canvasEl = document.getElementById('drawingCanvas');

window.app = { history: [] };

// --- Touch & Mouse Logic ---

function handleStart(e) {
    // FIX: preventDefault is crucial for mobile to stop scrolling
    if (e.cancelable) e.preventDefault();
    canvasManager.startDrawing(e);
}

function handleMove(e) {
    if (e.cancelable) e.preventDefault(); 
    
    if (!canvasManager.isDrawing) {
        const pos = canvasManager.getPos(e);
        socketManager.emitCursorMove(pos.x, pos.y);
        return;
    }
    
    const lastX = canvasManager.startX;
    const lastY = canvasManager.startY;
    
    canvasManager.moveDrawing(e);
    
    if (canvasManager.tool !== 'rectangle') {
        const pos = canvasManager.getPos(e);
        socketManager.emitDrawPoint(
            pos.x, pos.y, lastX, lastY, 
            canvasManager.tool === 'eraser' ? '#ffffff' : canvasManager.color, 
            canvasManager.size
        );
    }
}

function handleEnd(e) {
    if (!canvasManager.isDrawing) return;
    
    // Rectangle Commit
    if (canvasManager.tool === 'rectangle') {
        const pos = canvasManager.getPos(e.changedTouches ? e.changedTouches[0] : e);
        const w = pos.x - canvasManager.startX;
        const h = pos.y - canvasManager.startY;
        
        if (Math.abs(w) > 5 || Math.abs(h) > 5) {
            const rectData = {
                type: 'rect',
                x: canvasManager.startX,
                y: canvasManager.startY,
                w: w, h: h,
                color: canvasManager.color,
                size: canvasManager.size
            };
            socketManager.emitDrawEnd(rectData);
            window.app.history.push(rectData);
        }
    } 
    // Brush Commit
    else {
        const pathData = canvasManager.stopDrawing();
        if (pathData) {
            socketManager.emitDrawEnd(pathData);
            window.app.history.push(pathData);
        }
    }
    
    canvasManager.isDrawing = false;
}

// Add Listeners (Use Passive: false to allow preventing default)
canvasEl.addEventListener('mousedown', handleStart);
canvasEl.addEventListener('touchstart', handleStart, { passive: false });

canvasEl.addEventListener('mousemove', handleMove);
canvasEl.addEventListener('touchmove', handleMove, { passive: false });

canvasEl.addEventListener('mouseup', handleEnd);
canvasEl.addEventListener('touchend', handleEnd);
canvasEl.addEventListener('mouseout', handleEnd);

// --- Toolbar Logic ---

function updateActiveButton(btn) {
    document.querySelectorAll('.group button').forEach(b => {
        if(b.id === 'brushBtn' || b.id === 'rectBtn' || b.id === 'eraserBtn') {
            b.classList.remove('active');
        }
    });
    btn.classList.add('active');
}

// Tool Switching
document.getElementById('brushBtn').addEventListener('click', (e) => {
    canvasManager.tool = 'brush';
    updateActiveButton(e.target);
});
document.getElementById('rectBtn').addEventListener('click', (e) => {
    canvasManager.tool = 'rectangle';
    updateActiveButton(e.target);
});
document.getElementById('eraserBtn').addEventListener('click', (e) => {
    canvasManager.tool = 'eraser';
    updateActiveButton(e.target);
});

// Settings
document.getElementById('colorPicker').addEventListener('input', (e) => {
    canvasManager.color = e.target.value;
    canvasManager.tool = 'brush';
    updateActiveButton(document.getElementById('brushBtn'));
});
document.getElementById('brushSize').addEventListener('input', (e) => canvasManager.size = e.target.value);

// Undo/Redo
document.getElementById('undoBtn').addEventListener('click', () => socketManager.emitUndo());
document.getElementById('redoBtn').addEventListener('click', () => socketManager.emitRedo());

// --- Extra Features ---

// 1. Save Image
document.getElementById('saveBtn').addEventListener('click', () => {
    const link = document.createElement('a');
    link.download = `canvas-${Date.now()}.png`;
    link.href = canvasEl.toDataURL();
    link.click();
});

// 2. Load/Save Session
document.getElementById('jsonLoadBtn').addEventListener('click', () => {
    document.getElementById('fileInput').click(); 
});

document.getElementById('fileInput').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
        try {
            const history = JSON.parse(event.target.result);
            // FIX: Emit to server so it syncs for everyone!
            socketManager.emitLoadHistory(history);
        } catch(err) {
            alert("Invalid File");
        }
    };
    reader.readAsText(file);
});

// 3. Latency Ping
setInterval(() => {
    const start = Date.now();
    if(socketManager.socket) {
        socketManager.socket.emit('ping', () => {
            const ms = Date.now() - start;
            const latEl = document.getElementById('latency');
            if(latEl) latEl.innerText = `Ping: ${ms}ms`;
        });
    }
}, 2000);