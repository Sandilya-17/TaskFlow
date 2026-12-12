const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config/env');
const Task = require('../models/Task');
const Project = require('../models/Project');
const { canAccessProject } = require('../utils/permissions');

let io;

const valid = id =>
  typeof id === 'string' && /^[a-f0-9]{24}$/i.test(id);

async function allowed(socket, taskId, action) {
  if (!valid(taskId)) return false;

  const user = jwt.verify(socket.data.token, JWT_SECRET);

  if (String(user.id) !== String(socket.data.userId)) {
    return false;
  }

  const task = await Task.findById(taskId).select('project');
  if (!task) return false;

  const project = await Project.findById(task.project);

  return canAccessProject(project, user.id, action);
}

async function broadcast(taskId, event, payload, exclude) {
  if (!io || !valid(taskId)) return;

  const room = `discussion:${taskId}`;
  const sockets = await io.in(room).fetchSockets();

  for (const client of sockets) {
    try {
      if (!await allowed(client, taskId, 'read')) {
        await client.leave(room);
        continue;
      }

      if (client.id !== exclude) {
        client.emit(event, { taskId, ...payload });
      }
    } catch {
      await client.leave(room);
    }
  }
}

function registerDiscussions(server, socket) {
  io = server;
  let lastTyping = 0;
  const subscriptions = new Set();

  socket.on('discussion:join', async (id, ack) => {
    const reply = typeof ack === 'function' ? ack : () => {};

    try {
      if (!valid(id) || subscriptions.size >= 20) {
        return reply({ success: false });
      }

      subscriptions.add(id);

      if (!await allowed(socket, id, 'read') ||
          !subscriptions.has(id) || !socket.connected) {
        subscriptions.delete(id);
        return reply({ success: false });
      }

      await socket.join(`discussion:${id}`);
      reply({ success: true });
    } catch {
      subscriptions.delete(id);
      reply({ success: false });
    }
  });

  socket.on('discussion:leave', id => {
    if (!valid(id)) return;
    subscriptions.delete(id);
    socket.leave(`discussion:${id}`);
  });

  socket.on('discussion:typing', async id => {
    if (!valid(id)) return;
    if (Date.now() - lastTyping < 1500) return;

    lastTyping = Date.now();

    try {
      if (!socket.rooms.has(`discussion:${id}`)) return;
      if (!await allowed(socket, id, 'write')) return;

      await broadcast(id, 'discussion:typing', {
        userId: socket.data.userId
      }, socket.id);
    } catch {}
  });

  socket.on('disconnect', () => subscriptions.clear());
}

async function emitDiscussionUpdate(taskId) {
  await broadcast(
    String(taskId),
    'discussion:updated',
    {}
  );
}

module.exports = {
  registerDiscussions,
  emitDiscussionUpdate
};
