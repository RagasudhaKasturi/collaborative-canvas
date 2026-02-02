class DrawingState {
    constructor() {
        this.history = []; 
        this.redoStack = []; 
    }

    addPath(path) {
        this.history.push(path);
        this.redoStack = []; 
    }

    undo() {
        if (this.history.length === 0) return null;
        const action = this.history.pop();
        this.redoStack.push(action);
        return true;
    }

    redo() {
        if (this.redoStack.length === 0) return null;
        const action = this.redoStack.pop();
        this.history.push(action);
        return true;
    }

    getHistory() {
        return this.history;
    }

    // NEW: Overwrite history (for loading sessions)
    setHistory(newHistory) {
        if (Array.isArray(newHistory)) {
            this.history = newHistory;
            this.redoStack = []; 
            return true;
        }
        return false;
    }
}

module.exports = DrawingState;