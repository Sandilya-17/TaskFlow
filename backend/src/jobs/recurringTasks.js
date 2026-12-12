const cron = require('node-cron');
const RecurringTask = require('../models/RecurringTask');
const Task = require('../models/Task');
const Project = require('../models/Project');
const { getProjectRole } = require('../utils/permissions');
const { nextOccurrence } = require('../utils/recurrence');

let running = false;
let scheduler = null;

async function generateRecurringTasks() {
  if (running) return;
  running = true;

  try {
    const now = new Date();

    const schedules = await RecurringTask.find({
      active: true,
      nextRun: { $lte: now }
    }).sort({ nextRun: 1 }).limit(100);

    for (const schedule of schedules) {
      try {
        const project = await Project.findById(schedule.project);

        const role = await getProjectRole(
          project, schedule.createdBy
        );

        if (!project ||
            !['owner','admin','member'].includes(role) ||
            (schedule.endDate &&
             schedule.nextRun > schedule.endDate)) {
          await RecurringTask.updateOne(
            { _id: schedule._id },
            { $set: { active: false } }
          );
          continue;
        }

        const scheduledAt = schedule.nextRun;

        const key = `${schedule._id}:${scheduledAt.toISOString()}`;

        let assignee = schedule.template.assignee;

        if (assignee) {
          const assignedRole = await getProjectRole(
            project, assignee
          );

          if (!['owner','admin','member'].includes(assignedRole)) {
            assignee = null;
          }
        }

        const data = {
          title: schedule.template.title,
          description: schedule.template.description,
          priority: schedule.template.priority,
          labels: schedule.template.labels || [],
          estimatedHours: schedule.template.estimatedHours || 0,
          loggedHours: 0,
          status: 'todo',
          project: project._id,
          assignee,
          dueDate: scheduledAt,
          recurrenceKey: key
        };

        try {
          await Task.updateOne(
            { recurrenceKey: key },
            { $setOnInsert: data },
            { upsert: true, runValidators: true }
          );
        } catch (error) {
          if (error.code !== 11000) throw error;
        }

        const nextRun = nextOccurrence(
          scheduledAt,
          schedule.frequency,
          schedule.interval
        );

        await RecurringTask.updateOne(
          {
            _id: schedule._id,
            nextRun: scheduledAt,
            active: true
          },
          {
            $set: {
              lastRun: scheduledAt,
              nextRun,
              active: !schedule.endDate ||
                nextRun <= schedule.endDate
            },
            $inc: { generatedCount: 1 }
          }
        );

      } catch (error) {
        console.error(
          '[Recurring task error]',
          String(schedule._id),
          error.message
        );
      }
    }
  } finally {
    running = false;
  }
}

async function startRecurringScheduler() {
  if (scheduler) return scheduler;

  await Task.createIndexes();

  scheduler = cron.schedule('* * * * *', () => {
    generateRecurringTasks().catch(error => {
      console.error('[Scheduler]', error.message);
    });
  }, {
    timezone: 'UTC',
    noOverlap: true
  });

  console.log('[TaskFlow] Recurring scheduler started');

  return scheduler;
}

module.exports = {
  generateRecurringTasks,
  startRecurringScheduler
};
