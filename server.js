
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static("public"));

const players = {};

io.on("connection", (socket) => {
  console.log("Player connected:", socket.id);

  socket.emit("welcome", {
    id: socket.id,
    players
  });

  socket.broadcast.emit("playerJoined", {
    id: socket.id
  });

  socket.on("playerMoved", (data) => {
    players[socket.id] = {
      x: Math.max(-85, Math.min(85, data.x)),
      z: Math.max(-85, Math.min(85, data.z))
    };

    socket.broadcast.emit("playerMoved", {
      id: socket.id,
      ...players[socket.id]
    });
  });

  socket.on("disconnect", () => {
    delete players[socket.id];
    io.emit("playerLeft", socket.id);
    console.log("Player disconnected:", socket.id);
  });
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log("NEON STRIKE server running on port", PORT);
});
