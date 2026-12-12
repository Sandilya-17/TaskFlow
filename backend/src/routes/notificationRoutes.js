const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const Notification = require('../models/Notification');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

router.get('/', async (req, res, next) => {
  try {
    const filter = { recipient: req.user.id };

    const [notifications, unread] = await Promise.all([
      Notification.find(filter)
        .populate('sender', 'username')
        .sort({ createdAt: -1 })
        .limit(100),
      Notification.countDocuments({
        ...filter,
        read: false
      })
    ]);

    res.json({
      success: true,
      notifications,
      unread
    });
  } catch (error) {
    next(error);
  }
});

router.get('/unread-count', async (req, res, next) => {
  try {
    const unread = await Notification.countDocuments({
      recipient: req.user.id,
      read: false
    });

    res.json({ success: true, unread });
  } catch (error) {
    next(error);
  }
});

router.put('/read-all', async (req, res, next) => {
  try {
    await Notification.updateMany({
      recipient: req.user.id,
      read: false
    }, {
      $set: { read: true }
    });

    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

router.param('id', (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid notification ID'
    });
  }

  next();
});

router.put('/:id/read', async (req, res, next) => {
  try {
    const notification =
      await Notification.findOneAndUpdate({
        _id: req.params.id,
        recipient: req.user.id
      }, {
        $set: { read: true }
      }, { new: true });

    if (!notification) {
      return res.status(404).json({
        success: false,
        error: 'Notification not found'
      });
    }

    res.json({ success: true, notification });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const notification =
      await Notification.findOneAndDelete({
        _id: req.params.id,
        recipient: req.user.id
      });

    if (!notification) {
      return res.status(404).json({
        success: false,
        error: 'Notification not found'
      });
    }

    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
