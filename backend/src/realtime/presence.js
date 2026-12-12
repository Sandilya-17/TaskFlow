const Team = require('../models/Team');
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config/env');

module.exports = function registerPresence(io, socket) {
  let lastRequest = 0;

  socket.on('team:presence', async (teamId, ack) => {
    if (typeof ack !== 'function') return;

    try {
      jwt.verify(socket.data.token, JWT_SECRET);

      if (Date.now() - lastRequest < 2000) {
        return ack({ success: false });
      }

      lastRequest = Date.now();

      if (
        typeof teamId !== 'string' ||
        !/^[a-f0-9]{24}$/i.test(teamId)
      ) {
        return ack({ success: false });
      }

      const userId = String(socket.data.userId);

      const team = await Team.findOne({
        _id: teamId,
        $or: [
          { owner: userId },
          { 'members.user': userId }
        ]
      }).lean();

      if (!team) {
        return ack({
          success: false,
          error: 'Access denied'
        });
      }

      const members = new Set([
        String(team.owner),
        ...team.members.map(m => String(m.user))
      ]);

      const connections = await io.fetchSockets();
      const online = new Set();

      for (const connection of connections) {
        const id = String(connection.data.userId);

        if (!members.has(id)) continue;

        try {
          jwt.verify(connection.data.token, JWT_SECRET);
          online.add(id);
        } catch {}
      }

      ack({
        success: true,
        online: [...online],
        total: members.size
      });

    } catch {
      ack({
        success: false,
        error: 'Presence unavailable'
      });
    }
  });
};
