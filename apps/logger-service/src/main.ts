import express from 'express';
import * as path from 'path';
import { WebSocketServer, WebSocket } from 'ws';
import { consumeKafkaMessages } from './logger.consumer';

const app = express();

app.use(express.json());
app.use('/assets', express.static(path.join(__dirname, 'assets')));

app.get('/api', (req, res) => {
  res.send({ message: 'Welcome to logger-service!' });
});

const PORT = Number(process.env.PORT) || 6008;

const wss = new WebSocketServer({ noServer: true });
export const clients = new Set<WebSocket>();

wss.on('connection', (ws: WebSocket) => {
  console.log('New logger client connected');
  clients.add(ws);

  ws.on('close', () => {
    console.log('Logger client disconnected');
    clients.delete(ws);
  });

  ws.on('error', (err) => {
    console.error('WebSocket client error:', err);
    clients.delete(ws);
  });
});

const server = app.listen(PORT, async () => {
  console.log(`Listening at http://localhost:${PORT}/api`);
  console.log(`WebSocket server ready on ws://localhost:${PORT}`);
  await consumeKafkaMessages();
});

server.on('upgrade', (request, socket, head) => {
  wss.handleUpgrade(request, socket, head, (ws) => {
    wss.emit('connection', ws, request);
  });
});

server.on('error', console.error);