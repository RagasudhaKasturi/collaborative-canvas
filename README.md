Real-Time Collaborative Drawing Canvas
A high-performance, real-time whiteboard application built with Node.js, Socket.io, and the raw HTML5 Canvas API. It supports multiple users drawing simultaneously in isolated rooms with global state management, user identity tracking, and mobile support.

Key Features
Real-Time Synchronization: Zero-lag drawing using optimized WebSocket events.

Raw Canvas Implementation: No external drawing libraries used; pure native API logic for optimized path rendering.

Global Undo/Redo: Collaborative history management where one user can undo another's action to maintain a consistent state.

Mobile Support: Full touch support for phones and tablets with scroll prevention.

Save & Load: Download your artwork as a PNG or save the session state as a JSON file to resume later.

Extra Tools: Rectangle shape tool and Eraser.

User Identity: Sequential names (User 1, User 2) and unique colors for every user.

Installation & Setup
Clone the repository or unzip the project folder.

Open your terminal in the project folder.

Install the dependencies: npm install

Start the Server: npm start

The terminal should say: Server running on http://localhost:3000

How to Access
On Laptop/Desktop: Open http://localhost:3000 in your browser.

On Mobile (Same Wi-Fi):

Find your computer's IP address (run ipconfig on Windows or ifconfig on Mac).

Enter that IP on your phone's browser, e.g., http://192.168.1.5:3000

Usability Guide
Drawing Tools:

Pencil: Freehand drawing.

Rectangle: Drag to create a shape, release to commit.

Eraser: Removes parts of the drawing.

Saving & Loading:

Click the Floppy Disk icon to download the current view as a PNG image.

Click the Folder icon to load a previously saved .json session file. This will sync the loaded drawing to everyone in the room.

Room Isolation:

To join a private room, add ?room=NAME to the URL.

Example: http://localhost:3000/?room=design-team

Users in different rooms cannot see each other's drawings.

Network Stats:

The "Ping" counter in the toolbar shows your current network latency to the server in milliseconds.

Project Structure
client/

index.html: Main UI and toolbar structure.

style.css: Styling for the toolbar, canvas, and cursors.

canvas.js: Handles all drawing logic, mouse/touch inputs, and rendering.

websocket.js: Manages Socket.io events (sending/receiving data).

main.js:Connects the UI buttons to the logic.

server/

server.js: Entry point, handles HTTP serving and Socket routing.

rooms.js: Manages Room IDs, User counts, and isolation logic.

drawing-state.js: Data structure for managing the Undo/Redo history stack.

Tech Stack
Frontend: HTML5 Canvas, JavaScript (ES6), CSS3.

Backend: Node.js, Express.

Real-Time Engine: Socket.io.