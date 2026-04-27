// PaintBrawl — Socket.io Client Connection
import { io } from 'socket.io-client';

const SERVER_URL = import.meta.env.VITE_PAINTBRAWL_SERVER || 'http://localhost:3001';

let socket = null;

export function connectPaintBrawl() {
  if (socket && socket.connected) return socket;
  socket = io(`${SERVER_URL}/paintbrawl`, {
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 5,
  });
  return socket;
}

export function getSocket() {
  return socket;
}

export function disconnectPaintBrawl() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
