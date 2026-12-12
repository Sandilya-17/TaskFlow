import { useEffect, useRef, useState } from 'react';
import {
  socket,
  connectRealtime
} from '../services/realtime';

export default function useLiveDiscussion(taskId, refresh) {
  const callback = useRef(refresh);
  callback.current = refresh;

  const [typing, setTyping] = useState(false);
  const timer = useRef(null);
  const lastSent = useRef(0);

  useEffect(() => {
    if (!taskId) return;

    const id = String(taskId);
    let active = true;

    function join() {
      socket.emit('discussion:join', id, result => {
        if (active && result?.success) callback.current();
      });
    }

    function updated(event) {
      if (String(event.taskId) === id) {
        callback.current();
      }
    }

    function incoming(event) {
      if (String(event.taskId) !== id) return;

      setTyping(true);
      clearTimeout(timer.current);

      timer.current = setTimeout(() => {
        setTyping(false);
      }, 3500);
    }

    function disconnected() {
      clearTimeout(timer.current);
      setTyping(false);
    }

    socket.on('connect', join);
    socket.on('disconnect', disconnected);
    socket.on('discussion:updated', updated);
    socket.on('discussion:typing', incoming);

    if (socket.connected) join();
    else connectRealtime();

    return () => {
      active = false;
      clearTimeout(timer.current);

      socket.off('connect', join);
      socket.off('disconnect', disconnected);
      socket.off('discussion:updated', updated);
      socket.off('discussion:typing', incoming);

      if (socket.connected) {
        socket.emit('discussion:leave', id);
      }
    };
  }, [taskId]);

  function sendTyping() {
    if (!socket.connected || !taskId) return;
    if (Date.now() - lastSent.current < 1600) return;

    lastSent.current = Date.now();
    socket.emit('discussion:typing', String(taskId));
  }

  return { typing, sendTyping };
}
