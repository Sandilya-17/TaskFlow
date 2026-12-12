const cron = require('node-cron');
const Task = require('../models/Task');
const Project = require('../models/Project');
const Reminder = require('../models/Reminder');
const { notify } = require('./notificationService');
const { getProjectRole } = require('../utils/permissions');

let running = false;
let scheduler = null;

async function checkDeadlines() {
  if (running) return;
  running = true;

  try {
    const now = new Date();
    const tomorrow = new Date(
      now.getTime() + 24 * 60 * 60 * 1000
    );

    const cursor = Task.find({
      status: { $ne: 'done' },
      dueDate: { $ne: null, $lte: tomorrow },
      assignee: { $ne: null }
    }).cursor();

    for await (const task of cursor) {
      try {
        const project = await Project.findById(task.project);

        if (!project) continue;

        if (!(await getProjectRole(project, task.assignee))) {
          continue;
        }

        const overdue = task.dueDate < now;
        const type = overdue ? 'overdue' : 'upcoming';

        const key = {
          task: task._id,
          recipient: task.assignee,
          type,
          dueDate: task.dueDate
        };

        let reminder;

        try {
          reminder = await Reminder.create(key);
        } catch (error) {
          if (error.code === 11000) continue;
          throw error;
        }

        try {
          await notify({
            recipient: task.assignee,
            type: 'deadline',
            title: overdue
              ? 'Task overdue'
              : 'Upcoming deadline',
            message: overdue
              ? `${task.title} has passed its deadline.`
              : `${task.title} is due within 24 hours.`,
            link: `/projects/${task.project}`
          });
        } catch (error) {
          await Reminder.deleteOne({ _id: reminder._id });
          throw error;
        }
      } catch (error) {
        console.error('Task reminder failed:', error.message);
      }
    }
  } catch (error) {
    console.error('Deadline check failed:', error.message);
  } finally {
    running = false;
  }
}

exports.startReminderScheduler = async () => {
  if (scheduler) return;

  await Reminder.init();

  scheduler = cron.schedule(
    '*/15 * * * *',
    checkDeadlines
  );

  checkDeadlines();

  console.log('Deadline reminder scheduler started');
};

exports.checkDeadlines = checkDeadlines;
