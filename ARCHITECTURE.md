System Architecture

1. High-Level Overview
The Real-Time Collaborative Canvas is a full-stack application designed for low-latency multi-user interaction. It uses a Client-Server model where the server acts as the centralized Source of Truth for drawing state, while clients handle rendering and input capture.

Technology Stack
Frontend: HTML5 Canvas API (Raw), JavaScript (ES6+), CSS3.

Backend: Node.js, Express.

Communication: WebSockets (Socket.io) for full-duplex real-time events.

2. Data Flow & Synchronization
The application relies on a Vector-Based History model rather than sending pixel data (bitmaps). This allows for infinite scalability of resolution and enables features like global undo/redo.

2.1 Live Drawing (The Hot Path)
To ensure zero perceived latency for the user drawing:

Local Rendering: As the user drags the mouse/finger, pixels are drawn immediately on their own canvas.

Broadcasting: Simultaneously, draw_point events (containing coordinates x, y and lastX, lastY) are emitted to the server.

Remote Rendering: The server broadcasts these points to other users in the same room, who render them instantly. Note: These points are ephemeral and strictly for visual feedback. They are not saved to the permanent database.

2.2 State Commitment (The Cold Path)
When a stroke is completed (mouseup or touchend):

The client compiles the entire stroke into a Path Object (Array of points, Color, Size, Tool Type).

This object is sent via draw_end to the server.

The server pushes this object into the Room History.

2.3 Global Undo/Redo
Since state is vector-based, Undo is a logical operation, not a pixel operation.

Trigger: Client emits undo.

Server Action: Pops the last object from the history stack and moves it to redoStack.

Sync: The server emits history_sync with the entire updated history.

Client Action: Clears the canvas (ctx.clearRect) and redraws every path in the received array.

3. Room & User Management
The system supports strict isolation between groups of users using Socket.io Rooms.

Room Manager (rooms.js)
Dynamic Creation: Rooms are created on-demand when a user joins /?room=name.

State Isolation: Each room has its own instance of the DrawingState class. A drawing in Room A never affects Room B.

User Identity:

The server maintains a counter (nextUserNumber) for each room.

Users are assigned sequential names (User 1, User 2) and random unique colors upon joining.

Mobile Support
Touch Events: The CanvasManager normalizes mousedown/mousemove and touchstart/touchmove into a single coordinate system.

Scroll Prevention: touch-action: none in CSS prevents the browser from scrolling while the user draws.

4. WebSocket Protocol Reference
init Direction: Server to Client Payload: { id, users, history } Description: Sent immediately on connection. Contains the full room state and user list.

draw_point Direction: Bi-directional Payload: { x, y, lastX, lastY, color } Description: Real-time vector data for live rendering.

draw_end Direction: Client to Server Payload: { type, points/rect, color, size } Description: Sent on stroke completion (mouseup) to save the action to history.

load_history Direction: Client to Server Payload: [Path, Path...] Description: Uploads a JSON session file to replace the current room history.

history_sync Direction: Server to Client Payload: [Path, Path...] Description: Sent after Undo, Redo, or Load events to force a full canvas re-render.

cursor_move Direction: Client to Server Payload: { x, y } Description: Updates the user's pointer location for other clients.

user_joined Direction: Server to Client Payload: { id, name, color } Description: Notifies the room that a new user has entered.

ping Direction: Client to Server Payload: null Description: Used to calculate network latency (RTT).

5. Module Breakdown
Client Side
CanvasManager (canvas.js): The graphics engine. Handles:

Context 2D operations (moveTo, lineTo, stroke).

Input normalization (Mouse vs Touch).

Tool Logic (Brush vs Rectangle vs Eraser).

SocketManager (websocket.js): The network layer. Handles:

Emitting events.

Listening for updates and delegating rendering tasks to CanvasManager.

main.js: The controller. Connects UI buttons (Toolbar) to logic.

Server Side
server.js: Entry point. Handles HTTP serving and Socket routing.

rooms.js: A Singleton manager that maps RoomID -> RoomData.

drawing-state.js: Data structure class.

history: Array of completed actions.

redoStack: Array of undone actions.

setHistory(): Helper for loading external sessions.

6. Performance Considerations
Event Throttling: While currently raw, production versions would throttle cursor_move events to 30ms to save bandwidth.

Redraw Strategy: Full canvas redraws are used for Undo/Redo. This is efficient for typical sessions (< 5000 paths). For massive datasets, an OffscreenCanvas buffer would be required to cache the bitmap.

Binary Data: Currently uses JSON. For extreme performance, payloads could be converted to ArrayBuffers.