const Team = require('../models/Team');
const User = require('../models/User');
const { notify } = require('../services/notificationService');

module.exports = function teamNotifier(req, res, next) {
  const originalJson = res.json;

  res.json = function (body) {
    if (
      res.statusCode >= 200 &&
      res.statusCode < 300 &&
      body?.success === true
    ) {
      sendTeamAlert(req).catch(error => {
        console.error('Team notification failed:', error.message);
      });
    }

    return originalJson.call(this, body);
  };

  next();
};

async function sendTeamAlert(req) {
  const team = await Team.findById(req.params.id);
  if (!team) return;

  let recipient = req.params.userId;

  if (req.method === 'POST' && req.body.email) {
    const user = await User.findOne({
      email: String(req.body.email).trim().toLowerCase()
    });

    recipient = user?._id;
  }

  if (!recipient) return;

  const titles = {
    POST: 'You joined a team',
    PUT: 'Your team role changed',
    DELETE: 'Team membership removed'
  };

  await notify({
    recipient,
    sender: req.user.id,
    type: 'team',
    title: titles[req.method] || 'Team updated',
    message: `Your membership in ${team.name} has been updated.`,
    link: req.method === 'DELETE' ? '' : '/teams'
  });
}
