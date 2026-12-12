import toast from 'react-hot-toast';
import { io } from 'socket.io-client';

const BASE = (
  import.meta.env.VITE_API_URL ||
  'http://localhost:3000'
).replace(/\/+$/, '').replace(/\/api$/, '');

export const socket = io(BASE, {
  autoConnect: false,
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,
  auth: callback => {
    callback({
      token: localStorage.getItem('token')
    });
  }
});

export function connectRealtime() {
  if (localStorage.getItem('token') && !socket.connected) {
    socket.connect();
  }
}

export function disconnectRealtime() {
  socket.disconnect();
}

export function subscribeProject(projectId, onUpdate) {
  const id = String(projectId);

  function join() {
    socket.emit('project:join', id, result => {
      if (!result?.success) {
        console.warn('Project subscription denied');
      }
    });
  }

  function update(event) {
    if (String(event.projectId) === id) {
      onUpdate(event);
    }
  }

  socket.on('connect', join);
  socket.on('project:updated', update);

  if (socket.connected) join();
  else connectRealtime();

  return () => {
    socket.off('connect', join);
    socket.off('project:updated', update);

    if (socket.connected) {
      socket.emit('project:leave', id);
    }
  };
}


function enableLiveNotifications() {
  socket.on('notification:new', notification => {
    if (!localStorage.getItem('token')) return;

    window.dispatchEvent(new Event('tf-notifications'));

    toast(notification.title || 'New notification', {
      id: `notification-${notification.id}`,
      icon: '🔔',
      duration: 4500
    });
  });

  socket.on('connect', () => {
    window.dispatchEvent(new Event('tf-notifications'));
  });
}

enableLiveNotifications();
