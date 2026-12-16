
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;
const players = new Map();

app.use(express.static("public"));

app.get("/health", (req, res) => {
  res.json({
    ok: true,
    game: "NEON STRIKE",
    studio: "ARYA INTERACTIVE"
  });
});

io.on("connection", (socket) => {
  const player = {
    id: socket.id,
    x: 0,
    z: 0,
    rotation: 0,
    name: "Explorer"
  };

  players.set(socket.id, player);

  socket.emit("welcome", {
    id: socket.id,
    players: Array.from(players.values())
  });

  socket.broadcast.emit("playerJoined", player);
  io.emit("playerCount", players.size);

  socket.on("move", (data) => {
    if (
      !data ||
      !Number.isFinite(data.x) ||
      !Number.isFinite(data.z)
    ) return;

    const current = players.get(socket.id);
    if (!current) return;

    current.x = Math.max(-90, Math.min(90, data.x));
    current.z = Math.max(-90, Math.min(90, data.z));
    current.rotation = Number.isFinite(data.rotation)
      ? data.rotation
      : 0;

    socket.broadcast.emit("playerMoved", {
      id: socket.id,
      x: current.x,
      z: current.z,
      rotation: current.rotation
    });
  });

  socket.on("disconnect", () => {
    players.delete(socket.id);
    socket.broadcast.emit("playerLeft", socket.id);
    io.emit("playerCount", players.size);
  });
});

server.listen(PORT, () => {
  console.log(`NEON STRIKE running on port ${PORT}`);
});
