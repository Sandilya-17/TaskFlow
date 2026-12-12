const express = require('express');
const router = express.Router();

router.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

router.use('/auth', require('./authRoutes'));
router.use('/projects', require('./projectRoutes'));
router.use('/tasks/:taskId/attachments', require('./attachmentRoutes'));

router.use('/tasks', require('./taskRoutes'));

router.use('/teams', require('./teamRoutes'));

router.use('/activity', require('./activityRoutes'));

router.use('/notifications', require('./notificationRoutes'));

router.use('/recurring', require('./recurringRoutes'));

module.exports = router;