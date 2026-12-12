const Task = require('../models/Task');
const mongoose = require('mongoose');
const { emitProjectUpdate } = require('./socket');

async function taskUpdates(req, res, next) {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    return next();
  }

  const projects = new Set();

  try {
    if (mongoose.isValidObjectId(req.params.id)) {
      const task = await Task.findById(req.params.id)
        .select('project');

      if (task) projects.add(String(task.project));
    }

    if (mongoose.isValidObjectId(req.body?.project)) {
      projects.add(String(req.body.project));
    }
  } catch (error) {
    console.error('[Realtime lookup]', error.message);
  }

  res.once('finish', () => {
    if (res.statusCode >= 200 && res.statusCode < 300) {
      for (const projectId of projects) {
        emitProjectUpdate(projectId).catch(error => {
          console.error('[Realtime update]', error.message);
        });
      }
    }
  });

  next();
}

module.exports = taskUpdates;
