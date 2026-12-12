const Task = require('../models/Task');
const Project = require('../models/Project');
const { notify } = require('../services/notificationService');
const { getProjectRole } = require('../utils/permissions');
const mongoose = require('mongoose');

module.exports = async function assignmentNotifier(req, res, next) {
  try {
    if (!['POST', 'PUT', 'PATCH'].includes(req.method)) {
      return next();
    }

    let previousAssignee = null;

    if (mongoose.isValidObjectId(req.params.id)) {
      const previous = await Task.findById(req.params.id);
      previousAssignee = previous?.assignee;
    }

    const originalJson = res.json;

    res.json = function (body) {
      if (
        res.statusCode >= 200 &&
        res.statusCode < 300 &&
        body?.success === true
      ) {
        const taskId = body.task?._id ||
          body.task?.id || req.params.id;

        if (mongoose.isValidObjectId(taskId)) {
          sendAssignment(taskId, previousAssignee, req.user.id)
            .catch(err => console.error(err.message));
        }
      }

      return originalJson.call(this, body);
    };

    next();
  } catch (error) {
    next(error);
  }
};

async function sendAssignment(taskId, previousAssignee, actor) {
  const task = await Task.findById(taskId);

  if (!task?.assignee) return;

  if (String(task.assignee) === String(previousAssignee)) {
    return;
  }

  const project = await Project.findById(task.project);

  if (!(await getProjectRole(project, task.assignee))) {
    return;
  }

  await notify({
    recipient: task.assignee,
    sender: actor,
    type: 'assignment',
    title: 'New task assigned',
    message: `You have been assigned: ${task.title}`,
    link: `/projects/${task.project}`
  });
}
