import Ably from 'ably';

let client = null;

export function initAbly(clientId) {
  const apiKey = import.meta.env.VITE_ABLY_API_KEY || 'Cy41QA.bnmN3Q:spevL0VugJv55hcuZmXMXrHtJI5mCYn46T4XIYM_52U';
  if (!apiKey) {
    console.error('❌ VITE_ABLY_API_KEY not set!');
  }
  client = new Ably.Realtime({
    key: apiKey,
    clientId: clientId,
    recover: (_, cb) => cb(true),
  });
  return client;
}

export function getClient() {
  return client;
}

export function getChannel(roomCode) {
  if (!client) throw new Error('Initialize Ably first');
  return client.channels.get(`lie-artist:${roomCode}`);
}

export function generateClientId() {
  return 'p_' + Math.random().toString(36).substring(2, 10);
}

export function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}
