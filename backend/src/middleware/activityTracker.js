const { logActivity } = require('../services/activityService');
const mongoose = require('mongoose');

module.exports = function activityTracker(entityType) {
  return (req, res, next) => {
    const actions = {
      POST: 'created',
      PUT: 'updated',
      PATCH: 'updated',
      DELETE: 'deleted'
    };

    const action = actions[req.method];

    if (!action) return next();

    const originalJson = res.json;

    res.json = function (body) {
      if (
        res.statusCode >= 200 &&
        res.statusCode < 300 &&
        body?.success === true &&
        req.user?.id
      ) {
        const isComment = Boolean(req.params.taskId);
        const type = isComment ? 'comment' : entityType;
        const entity = body[type];

        const id = entity?._id ||
          entity?.id ||
          req.params.commentId ||
          req.params.id;

        logActivity({
          actor: req.user.id,
          action,
          entityType: type,
          entityId: mongoose.isValidObjectId(id)
            ? id : undefined,
          description: `${type} ${action}`
        }).catch(console.error);
      }

      return originalJson.call(this, body);
    };

    next();
  };
};
