const express = require('express');
const mongoose = require('mongoose');
const { z } = require('zod');

const RecurringTask = require('../models/RecurringTask');
const Project = require('../models/Project');
const { authenticate } = require('../middleware/auth');
const { getProjectRole } = require('../utils/permissions');
const { nextOccurrence } = require('../utils/recurrence');

const router = express.Router();

router.use(authenticate);

const objectId = z.string().regex(/^[a-fA-F0-9]{24}$/);

const schema = z.object({
  project: objectId,
  template: z.object({
    title: z.string().trim().min(1).max(200),
    description: z.string().max(10000).optional(),
    priority: z.enum(['low','medium','high']).default('medium'),
    assignee: objectId.nullable().optional(),
    labels: z.array(z.string().max(80)).max(20).optional(),
    estimatedHours: z.number().min(0).max(100000).optional()
  }),
  frequency: z.enum(['daily','weekly','monthly']),
  interval: z.number().int().min(1).max(365).default(1),
  nextRun: z.string().datetime(),
  endDate: z.string().datetime().nullable().optional()
});

const writers = ['owner','admin','member'];
const managers = ['owner','admin'];

router.get('/', async (req, res, next) => {
  try {
    const schedules = await RecurringTask.find({
      createdBy: req.user.id
    }).sort({ nextRun: 1 });

    const visible = [];

    for (const schedule of schedules) {
      const project = await Project.findById(schedule.project);
      const role = await getProjectRole(project, req.user.id);

      if (role) visible.push(schedule);
    }

    res.json({ success: true, schedules: visible });
  } catch (error) {
    next(error);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const parsed = schema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: 'Invalid schedule',
        details: parsed.error.issues
      });
    }

    const data = parsed.data;
    const project = await Project.findById(data.project);
    const role = await getProjectRole(project, req.user.id);

    if (!writers.includes(role)) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }

    if (new Date(data.nextRun) <= new Date() ||
        (data.endDate &&
         new Date(data.endDate) < new Date(data.nextRun))) {
      return res.status(400).json({
        success: false,
        error: 'Invalid schedule dates'
      });
    }

    if (data.template.assignee) {
      const assignedRole = await getProjectRole(
        project, data.template.assignee
      );

      if (!writers.includes(assignedRole)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid assignee'
        });
      }
    }

    const schedule = await RecurringTask.create({
      ...data,
      createdBy: req.user.id
    });

    res.status(201).json({ success: true, schedule });
  } catch (error) {
    next(error);
  }
});

router.param('id', async (req, res, next, id) => {
  try {
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid schedule ID'
      });
    }

    const schedule = await RecurringTask.findById(id);

    if (!schedule) {
      return res.status(404).json({
        success: false,
        error: 'Schedule not found'
      });
    }

    const project = await Project.findById(schedule.project);
    const role = await getProjectRole(project, req.user.id);

    const own = String(schedule.createdBy) === String(req.user.id);

    if (!managers.includes(role) &&
        !(writers.includes(role) && own)) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }

    req.schedule = schedule;
    next();
  } catch (error) {
    next(error);
  }
});

router.put('/:id/pause', async (req, res, next) => {
  try {
    req.schedule.active = false;
    await req.schedule.save();

    res.json({ success: true, schedule: req.schedule });
  } catch (error) {
    next(error);
  }
});

router.put('/:id/resume', async (req, res, next) => {
  try {
    const schedule = req.schedule;
    const now = new Date();

    let nextRun = schedule.nextRun;

    if (nextRun <= now) {
      nextRun = nextOccurrence(
        now, schedule.frequency, schedule.interval
      );
    }

    if (schedule.endDate && nextRun > schedule.endDate) {
      return res.status(400).json({
        success: false,
        error: 'Schedule has expired'
      });
    }

    schedule.nextRun = nextRun;
    schedule.active = true;

    await schedule.save();

    res.json({ success: true, schedule });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    await req.schedule.deleteOne();

    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
