const Activity = require('../models/Activity');

exports.logActivity = async ({
  actor,
  action,
  entityType,
  entityId,
  project,
  team,
  description
}) => {
  try {
    const activity = await Activity.create({
      actor,
      action,
      entityType,
      entityId,
      project,
      team,
      description
    });

    try {
      const { emitActivityUpdate } = require('../realtime/socket');
      await emitActivityUpdate(actor);
    } catch (error) {
      console.error('Live activity update failed:', error.message);
    }

    return activity;
  } catch (error) {
    console.error('Activity logging failed:', error.message);
    return null;
  }
};
