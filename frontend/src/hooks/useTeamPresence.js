import { useEffect, useState } from 'react';
import {
  socket,
  connectRealtime
} from '../services/realtime';

export default function useTeamPresence(teamId) {
  const [online, setOnline] = useState(null);

  useEffect(() => {
    setOnline(null);

    if (!teamId) return;

    let active = true;
    let pending = false;
    let generation = 0;

    function refresh() {
      if (!socket.connected || pending) return;

      pending = true;
      const request = ++generation;

      socket.timeout(5000).emit(
        'team:presence',
        String(teamId),
        (error, result) => {
          if (!active || request !== generation) return;

          pending = false;

          setOnline(
            !error && result?.success
              ? result.online
              : null
          );
        }
      );
    }

    function disconnected() {
      generation++;
      pending = false;
      setOnline(null);
    }

    socket.on('connect', refresh);
    socket.on('disconnect', disconnected);

    connectRealtime();
    refresh();

    const timer = setInterval(refresh, 10000);

    return () => {
      active = false;
      clearInterval(timer);
      socket.off('connect', refresh);
      socket.off('disconnect', disconnected);
    };
  }, [teamId]);

  return online;
}
