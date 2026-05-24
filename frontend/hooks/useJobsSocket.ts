'use client';
import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { BACKEND_URL } from '@/lib/api';
import { JobUpdate } from '@/lib/types';

export const useJobsSocket = (
  token: string | null,
  onUpdate: (update: JobUpdate) => void,
): void => {
  const onUpdateRef = useRef(onUpdate);

  useEffect(() => {
    onUpdateRef.current = onUpdate;
  }, [onUpdate]);

  useEffect(() => {
    if (!token) return;
    const socket: Socket = io(BACKEND_URL, {
      path: '/socket.io/',
      query: { token },
      transports: ['websocket', 'polling'],
      autoConnect: true,
    });
    const handler = (update: JobUpdate): void => {
      onUpdateRef.current(update);
    };
    socket.on('job_update', handler);
    return () => {
      socket.off('job_update', handler);
      socket.disconnect();
    };
  }, [token]);
};
