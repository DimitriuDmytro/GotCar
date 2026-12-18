import { io, Socket } from 'socket.io-client';

// Без окремого сервера сокетів (наприклад, на Vercel) чат працює через звичайні запити.
const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || '';

let socket: Socket | null = null;

export function getSocket(token?: string): Socket | null {
  if (!SOCKET_URL) return null;
  if (!socket || !socket.connected) {
    const authToken = token || (typeof window !== 'undefined' ? localStorage.getItem('godcar_token') : null);

    socket = io(SOCKET_URL, {
      auth: { token: authToken },
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

  }

  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
