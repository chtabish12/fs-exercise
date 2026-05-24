import type { Server as HttpServer } from 'http';
import { Server as IoServer } from 'socket.io';
import { getUserByToken } from './seed';
import { JobUpdatePayload } from './types';
import { log } from './logger';

export interface SocketLayer {
  io: IoServer;
  emit: (userId: string, payload: JobUpdatePayload) => void;
}

export const buildSocketServer = (
  httpServer: HttpServer,
  corsOrigin: string,
): SocketLayer => {
  const io = new IoServer(httpServer, {
    path: '/socket.io/',
    cors: {
      origin: corsOrigin,
      credentials: false,
    },
  });

  io.use((socket, next) => {
    const token = String(socket.handshake.query?.token ?? '');
    if (!token) return next(new Error('Unauthorized'));
    const user = getUserByToken(token);
    if (!user) return next(new Error('Unauthorized'));
    socket.data.userId = user.user_id;
    return next();
  });

  io.on('connection', (socket) => {
    const userId = socket.data.userId as string;
    socket.join(`user:${userId}`);
    log('info', 'socket.connected', { user_id: userId, sid: socket.id });
    socket.on('disconnect', (reason) => {
      log('info', 'socket.disconnected', { user_id: userId, sid: socket.id, reason });
    });
  });

  const emit = (userId: string, payload: JobUpdatePayload): void => {
    io.to(`user:${userId}`).emit('job_update', payload);
  };

  return { io, emit };
};
