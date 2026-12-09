import { io, type Socket } from 'socket.io-client';
import axiosInstance, { API_BASE_URL } from '../api/axiosInstance';
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || new URL(API_BASE_URL, window.location.origin).origin;
let socket: Socket | null = null;
let owner: string | null = null;
let disposeTokenListener: (()=>void)|null = null;
const subscribers = new Set<(socket: Socket) => void>();
export const connectSocket = (userId: string): Socket => {
  if (socket && owner === userId) return socket;
  disconnectSocket();
  owner = userId;
  const current = io(SOCKET_URL, {
    autoConnect: false,
    auth: callback => callback({ token: localStorage.getItem('accessToken') }),
    reconnection: true, reconnectionAttempts: 10, reconnectionDelay: 1000,
  });
  socket = current;
  let refreshing = false;
  let lastRefresh = 0;
  const recover = async () => {
    if (socket !== current || refreshing || Date.now()-lastRefresh < 5000) return;
    refreshing = true; lastRefresh = Date.now();
    try {
      // Reuse the existing HTTP token-refresh interceptor; no second refresh implementation.
      await axiosInstance.get('/auth/me');
      if (socket === current && localStorage.getItem('accessToken') && !current.connected && !current.active) current.connect();
    } catch { /* HTTP authentication handles expired or invalid sessions. */ }
    finally { refreshing = false; }
  };
  const onToken = () => {if(socket===current && !current.connected && !current.active) current.connect();};
  window.addEventListener('access-token-refreshed',onToken);
  disposeTokenListener=()=>window.removeEventListener('access-token-refreshed',onToken);
  current.on('connect_error', err => { if(err.message==='TOKEN_EXPIRED') void recover(); });
  current.on('disconnect', reason => { if(reason==='io server disconnect') void recover(); });
  subscribers.forEach(cb => cb(current));
  current.connect();
  return current;
};
export const disconnectSocket = () => {
  const previous = socket; socket = null; owner = null;
  disposeTokenListener?.();disposeTokenListener=null;
  if(previous){previous.removeAllListeners();previous.disconnect();}
};
export const getSocket = () => socket;
// Attach once even while connecting; Socket.IO retains handlers across reconnects.
export const onSocketReady = (cb: (socket: Socket) => void): (()=>void) => {
  subscribers.add(cb);
  if(socket) cb(socket);
  return () => { subscribers.delete(cb); };
};
export const requestOnlineUsers = () => { if(socket?.connected) socket.emit('users:get_online'); };
