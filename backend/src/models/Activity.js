const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema({
  actor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  action: {
    type: String,
    required: true
  },
  entityType: {
    type: String,
    enum: ['project', 'task', 'team', 'comment', 'user'],
    required: true
  },
  entityId: {
    type: mongoose.Schema.Types.ObjectId
  },
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project'
  },
  team: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Team'
  },
  description: {
    type: String,
    required: true
  }
}, { timestamps: true });

activitySchema.index({ actor: 1, createdAt: -1 });
activitySchema.index({ project: 1, createdAt: -1 });
activitySchema.index({ team: 1, createdAt: -1 });

module.exports = mongoose.model('Activity', activitySchema);
