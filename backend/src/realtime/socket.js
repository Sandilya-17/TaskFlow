const { registerDiscussions } = require('./discussions');
const registerPresence = require('./presence');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { JWT_SECRET } = require('../config/env');
const User = require('../models/User');
const Project = require('../models/Project');
const { canAccessProject } = require('../utils/permissions');

let io;

function initializeSocket(server) {
  if (io) return io;

  const origin = process.env.FRONTEND_URL ||
    'http://localhost:5173';

  io = new Server(server, {
    cors: {
      origin,
      methods: ['GET', 'POST']
    },
    allowRequest: (req, callback) => {
      callback(null, req.headers.origin === origin);
    },
    maxHttpBufferSize: 100000
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;

      if (!token) throw new Error();

      const user = jwt.verify(token, JWT_SECRET);

      if (!mongoose.isValidObjectId(user.id) ||
          !await User.exists({ _id: user.id })) {
        throw new Error();
      }

      socket.data.userId = String(user.id);
      socket.data.token = token;

      next();
    } catch {
      next(new Error('Authentication failed'));
    }
  });

  io.on('connection', socket => {
    registerPresence(io, socket);
    registerDiscussions(io, socket);

    socket.use((packet, next) => {
      try {
        jwt.verify(socket.data.token, JWT_SECRET);
        next();
      } catch {
        socket.disconnect(true);
        next(new Error('Session expired'));
      }
    });

    socket.join(`user:${socket.data.userId}`);

    socket.on('project:join', async (projectId, ack) => {
      const reply = typeof ack === 'function' ? ack : () => {};

      try {
        if (!mongoose.isValidObjectId(projectId)) {
          return reply({ success: false });
        }

        const project = await Project.findById(projectId);

        const allowed = await canAccessProject(
          project, socket.data.userId, 'read'
        );

        if (!allowed) {
          return reply({ success: false, error: 'Access denied' });
        }

        await socket.join(`project:${projectId}`);

        reply({ success: true });
      } catch {
        reply({ success: false, error: 'Unable to join project' });
      }
    });

    socket.on('project:leave', projectId => {
      if (typeof projectId === 'string') {
        socket.leave(`project:${projectId}`);
      }
    });
  });

  console.log('[TaskFlow] Socket.IO server initialized');

  return io;
}

async function emitProjectUpdate(projectId) {
  if (!io) return;

  const project = await Project.findById(projectId);
  const room = `project:${projectId}`;
  const sockets = await io.in(room).fetchSockets();

  for (const socket of sockets) {
    try {
      jwt.verify(socket.data.token, JWT_SECRET);

      const allowed = await canAccessProject(
        project, socket.data.userId, 'read'
      );

      if (!allowed) {
        await socket.leave(room);
        continue;
      }

      socket.emit('project:updated', {
        projectId: String(projectId)
      });
    } catch {
      socket.disconnect(true);
    }
  }
}


async function emitNotification(notification) {
  if (!io || !notification?.recipient) return;

  const userId = String(notification.recipient);
  const sockets = await io.in(`user:${userId}`).fetchSockets();

  for (const socket of sockets) {
    try {
      const user = jwt.verify(socket.data.token, JWT_SECRET);

      if (String(user.id) !== userId) continue;

      socket.emit('notification:new', {
        id: String(notification._id),
        title: notification.title,
        message: notification.message,
        type: notification.type
      });
    } catch {
      socket.disconnect(true);
    }
  }
}

async function emitActivityUpdate(actor) {
  if (!io || !actor) return;

  const userId = String(actor);
  const sockets = await io.in(`user:${userId}`).fetchSockets();

  for (const socket of sockets) {
    try {
      const user = jwt.verify(socket.data.token, JWT_SECRET);

      if (String(user.id) !== userId) continue;

      socket.emit('activity:new');
    } catch {
      socket.disconnect(true);
    }
  }
}

module.exports = {
  emitActivityUpdate,
  emitNotification,

  initializeSocket,
  emitProjectUpdate
};
