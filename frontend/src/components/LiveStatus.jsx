import { useEffect, useState } from 'react';
import {
  socket,
  connectRealtime
} from '../services/realtime';

export default function LiveStatus() {
  const [connected, setConnected] = useState(socket.connected);

  useEffect(() => {
    const online = () => setConnected(true);
    const offline = () => setConnected(false);

    socket.on('connect', online);
    socket.on('disconnect', offline);
    socket.on('connect_error', offline);

    connectRealtime();
    setConnected(socket.connected);

    return () => {
      socket.off('connect', online);
      socket.off('disconnect', offline);
      socket.off('connect_error', offline);
    };
  }, []);

  return (
    <div role="status" style={{
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      padding: '10px 16px',
      fontSize: 12,
      fontWeight: 600,
      color: connected ? '#16a34a' : '#d97706'
    }}>
      <span style={{
        width: 8,
        height: 8,
        borderRadius: '50%',
        background: 'currentColor'
      }}/>
      {connected ? 'Live connection' : 'Disconnected'}
    </div>
  );
}
