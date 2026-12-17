const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });
const PORT = process.env.PORT || 3000;
app.use(express.static(path.join(__dirname, 'public')));
app.get('/health', (_req, res) => res.json({ ok: true, game: 'NEON STRIKE', studio: 'ARYA INTERACTIVE' }));
const players = new Map();
const crystalSpots = [
  [-18, -15], [-8, -25], [12, -20], [24, -8], [-25, 8], [-8, 18], [14, 15], [28, 22], [0, 30], [-30, -28], [34, -26], [4, -4]
];
const collected = new Set();
function publicPlayers() {
  return [...players.values()].map(p => ({ id:p.id, name:p.name, x:p.x, z:p.z, yaw:p.yaw, score:p.score, color:p.color }));
}
io.on('connection', socket => {
  const name = `Explorer ${String(socket.id).slice(0,4)}`;
  players.set(socket.id, { id:socket.id, name, x:0, z:0, yaw:0, score:0, color:Math.floor(Math.random()*0xffffff) });
  socket.emit('welcome', { id:socket.id, players:publicPlayers(), collected:[...collected], crystalSpots });
  socket.broadcast.emit('playerJoined', players.get(socket.id));
  socket.on('setName', value => {
    const p=players.get(socket.id); if(!p) return;
    p.name=String(value||'Explorer').replace(/[^a-zA-Z0-9 _-]/g,'').slice(0,16)||'Explorer';
    io.emit('players', publicPlayers());
  });
  socket.on('move', data => {
    const p=players.get(socket.id); if(!p || !data) return;
    p.x=Math.max(-48,Math.min(48,Number(data.x)||0));
    p.z=Math.max(-48,Math.min(48,Number(data.z)||0));
    p.yaw=Number(data.yaw)||0;
    socket.broadcast.emit('playerMoved', {id:p.id,x:p.x,z:p.z,yaw:p.yaw});
  });
  socket.on('collect', index => {
    const i=Number(index); const p=players.get(socket.id); if(!p || !Number.isInteger(i) || i<0 || i>=crystalSpots.length || collected.has(i)) return;
    const [x,z]=crystalSpots[i];
    if(Math.hypot(p.x-x,p.z-z)>4.2) return;
    collected.add(i); p.score += 1;
    io.emit('crystalCollected', {index:i, players:publicPlayers(), collected:[...collected]});
  });
  socket.on('disconnect', () => { players.delete(socket.id); io.emit('playerLeft', socket.id); io.emit('players', publicPlayers()); });
});
server.listen(PORT, () => console.log(`NEON STRIKE AR listening on ${PORT}`));
