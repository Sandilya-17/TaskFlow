const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs/promises');

const Attachment = require('../models/Attachment');
const Task = require('../models/Task');
const Project = require('../models/Project');

const { authenticate } = require('../middleware/auth');
const { upload, directory } = require('../middleware/upload');
const { getProjectRole } = require('../utils/permissions');

const router = express.Router({ mergeParams: true });

router.use(authenticate);

router.use(async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.taskId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid task ID'
      });
    }

    const task = await Task.findById(req.params.taskId);

    if (!task) {
      return res.status(404).json({
        success: false,
        error: 'Task not found'
      });
    }

    const project = await Project.findById(task.project);
    const role = await getProjectRole(project, req.user.id);

    if (!['owner','admin','member','viewer'].includes(role)) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }

    req.task = task;
    req.projectRole = role;
    next();
  } catch (error) {
    next(error);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const attachments = await Attachment.find({
      task: req.task._id
    })
      .select('-storageName')
      .populate('uploadedBy', 'username')
      .sort({ createdAt: -1 });

    res.json({ success: true, attachments });
  } catch (error) {
    next(error);
  }
});

router.post('/', (req, res, next) => {
  if (!['owner','admin','member'].includes(req.projectRole)) {
    return res.status(403).json({
      success: false,
      error: 'Upload permission denied'
    });
  }

  next();
}, upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No file selected'
      });
    }

    const attachment = await Attachment.create({
      task: req.task._id,
      uploadedBy: req.user.id,
      originalName: path.basename(req.file.originalname),
      storageName: req.file.filename,
      mimeType: req.file.mimetype,
      size: req.file.size
    });

    const result = attachment.toObject();
    delete result.storageName;

    res.status(201).json({
      success: true,
      attachment: result
    });
  } catch (error) {
    if (req.file) {
      await fs.unlink(req.file.path).catch(console.error);
    }
    next(error);
  }
});

router.param('id', (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid attachment ID'
    });
  }
  next();
});

router.get('/:id/download', async (req, res, next) => {
  try {
    const attachment = await Attachment.findOne({
      _id: req.params.id,
      task: req.task._id
    });

    if (!attachment) {
      return res.status(404).json({
        success: false,
        error: 'Attachment not found'
      });
    }

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Content-Type', 'application/octet-stream');

    res.download(
      attachment.storageName,
      attachment.originalName,
      { root: directory },
      error => {
        if (error && !res.headersSent) next(error);
      }
    );
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const attachment = await Attachment.findOne({
      _id: req.params.id,
      task: req.task._id
    });

    if (!attachment) {
      return res.status(404).json({
        success: false,
        error: 'Attachment not found'
      });
    }

    const own = String(attachment.uploadedBy) ===
      String(req.user.id);

    const allowed =
      ['owner','admin'].includes(req.projectRole) ||
      (req.projectRole === 'member' && own);

    if (!allowed) {
      return res.status(403).json({
        success: false,
        error: 'Delete permission denied'
      });
    }

    await fs.unlink(
      path.join(directory, attachment.storageName)
    ).catch(error => {
      if (error.code !== 'ENOENT') throw error;
    });

    await attachment.deleteOne();

    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
