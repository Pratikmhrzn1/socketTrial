import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from "dotenv";

dotenv.config();
const port = process.env.PORT || 3000;
const app = express();
const server = http.createServer(app);
const io = new Server(server);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log(__dirname);

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Track online users
let onlineUsers = new Map(); // Map of socket.id -> username

// Helper function to get online user count
function getOnlineCount() {
  return onlineUsers.size;
}

// Connection established
io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  // New user joins
  socket.on("new user", (username) => {
    socket.username = username;
    onlineUsers.set(socket.id, username);
    
    // Broadcast user joined message
    io.emit("chat message", {
      username: "System",
      message: `${username} joined the chat`,
      time: new Date().toLocaleTimeString()
    });
    
    // Send updated online count to all clients
    io.emit("online count", getOnlineCount());
    
    console.log(`${username} joined. Online users: ${getOnlineCount()}`);
  });

  // Chat message
  socket.on('chat message', (msg) => {
    const messageData = {
      username: socket.username,
      message: msg,
      time: new Date().toLocaleTimeString()
    };
    io.emit('chat message', messageData);
    console.log(`${socket.username}: ${msg}`);
  });

  // Typing indicator
  socket.on("typing", () => {
    socket.broadcast.emit("typing", socket.username);
  });

  // Disconnect
  socket.on("disconnect", () => {
    if (socket.username) {
      onlineUsers.delete(socket.id);
      
      io.emit("chat message", {
        username: "System",
        message: `${socket.username} left the chat`,
        time: new Date().toLocaleTimeString()
      });
      
      // Send updated online count to all clients
      io.emit("online count", getOnlineCount());
      
      console.log(`${socket.username} disconnected. Online users: ${getOnlineCount()}`);
    }
    console.log("User disconnected:", socket.id);
  });
});

server.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});