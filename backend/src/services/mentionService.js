const User = require('../models/User');
const Project = require('../models/Project');
const Task = require('../models/Task');
const { notify } = require('./notificationService');
const { getProjectRole } = require('../utils/permissions');

exports.processMentions = async ({
  content,
  taskId,
  sender
}) => {
  if (!content || typeof content !== 'string') return;

  const matches = content.matchAll(
    /@([a-zA-Z0-9_.-]{1,50})/g
  );

  const usernames = [...new Set(
    [...matches].map(match => match[1])
  )].slice(0, 20);

  if (!usernames.length) return;

  const task = await Task.findById(taskId);
  if (!task) return;

  const project = await Project.findById(task.project);
  if (!project) return;

  const users = await User.find({
    username: { $in: usernames }
  }).select('_id username');

  for (const user of users) {
    if (!(await getProjectRole(project, user._id))) {
      continue;
    }

    await notify({
      recipient: user._id,
      sender,
      type: 'mention',
      title: 'You were mentioned',
      message: `You were mentioned in a comment on ${task.title}`,
      link: `/projects/${project._id}`
    });
  }
};
