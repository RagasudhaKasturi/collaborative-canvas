class CanvasManager {
    constructor() {
        this.canvas = document.getElementById('drawingCanvas');
        this.ctx = this.canvas.getContext('2d');
        
        this.resize();
        window.addEventListener('resize', () => this.resize());

        // Settings
        this.color = '#000000';
        this.size = 5;
        this.tool = 'brush'; // Options: 'brush', 'eraser', 'rectangle'
        
        // State
        this.isDrawing = false;
        this.startX = 0;
        this.startY = 0;
        this.currentPath = []; 
    }

    resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        if (window.app && window.app.history) {
            this.redrawCanvas(window.app.history);
        }
    }

    // --- Helper to get X/Y from both Mouse and Touch events ---
    getPos(e) {
        if (e.touches && e.touches.length > 0) {
            return { x: e.touches[0].clientX, y: e.touches[0].clientY };
        }
        // Handle 'touchend' where touches list is empty but changedTouches has data
        if (e.changedTouches && e.changedTouches.length > 0) {
            return { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
        }
        return { x: e.clientX, y: e.clientY };
    }

    startDrawing(e) {
        const pos = this.getPos(e);
        this.isDrawing = true;
        this.startX = pos.x;
        this.startY = pos.y;
        
        if (this.tool === 'brush' || this.tool === 'eraser') {
            this.currentPath = [{ x: pos.x, y: pos.y }];
            this.ctx.beginPath();
            this.ctx.moveTo(pos.x, pos.y);
        }
    }

    moveDrawing(e, isRemote = false, remoteData = null) {
        // Handle Remote Drawing (Brush Only for now)
        if (isRemote && remoteData) {
            this.drawBrushLine(remoteData.lastX, remoteData.lastY, remoteData.x, remoteData.y, remoteData.color, remoteData.size);
            return;
        }

        // Handle Local Drawing
        if (!this.isDrawing) return;
        const pos = this.getPos(e);

        if (this.tool === 'brush' || this.tool === 'eraser') {
            const color = this.tool === 'eraser' ? '#ffffff' : this.color;
            this.drawBrushLine(this.startX, this.startY, pos.x, pos.y, color, this.size);
            
            this.currentPath.push({ x: pos.x, y: pos.y });
            this.startX = pos.x;
            this.startY = pos.y;
        } 
        else if (this.tool === 'rectangle') {
            // For shapes, we must clear and redraw history + current preview
            this.redrawCanvas(window.app.history); 
            this.drawRect(this.startX, this.startY, pos.x - this.startX, pos.y - this.startY, this.color, this.size);
        }
    }

    stopDrawing() {
        if (!this.isDrawing) return null;
        this.isDrawing = false;
        this.ctx.closePath();
        
        // Return data for Brush/Eraser
        if (this.tool === 'brush' || this.tool === 'eraser') {
            return {
                type: 'path',
                color: this.tool === 'eraser' ? '#ffffff' : this.color,
                size: this.size,
                points: [...this.currentPath]
            };
        } 
        // Rectangles are handled in main.js
        return null;
    }

    // --- Drawing Primitives ---

    drawBrushLine(x1, y1, x2, y2, color, size) {
        this.ctx.beginPath();
        this.ctx.lineWidth = size;
        this.ctx.lineCap = 'round';
        this.ctx.strokeStyle = color;
        this.ctx.moveTo(x1, y1);
        this.ctx.lineTo(x2, y2);
        this.ctx.stroke();
        this.ctx.closePath();
    }

    drawRect(x, y, w, h, color, size) {
        this.ctx.beginPath();
        this.ctx.lineWidth = size;
        this.ctx.strokeStyle = color;
        this.ctx.rect(x, y, w, h);
        this.ctx.stroke();
        this.ctx.closePath();
    }

    clear() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }

    redrawCanvas(history) {
        this.clear();
        history.forEach(action => {
            if (action.type === 'rect') {
                this.drawRect(action.x, action.y, action.w, action.h, action.color, action.size);
            } else {
                // Default to path (Brush)
                if (!action.points || action.points.length < 2) return;
                this.ctx.beginPath();
                this.ctx.lineWidth = action.size;
                this.ctx.lineCap = 'round';
                this.ctx.strokeStyle = action.color;
                this.ctx.moveTo(action.points[0].x, action.points[0].y);
                for (let i = 1; i < action.points.length; i++) {
                    this.ctx.lineTo(action.points[i].x, action.points[i].y);
                }
                this.ctx.stroke();
                this.ctx.closePath();
            }
        });
    }
}