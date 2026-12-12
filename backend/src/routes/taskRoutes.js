const taskUpdates = require('../realtime/taskUpdates');
const assignmentNotifier = require('../middleware/assignmentNotifier');
const activityTracker = require('../middleware/activityTracker');
const comments = require('../controllers/commentController');
const mongoose = require('mongoose');
const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const controller = require('../controllers/taskController');
const { validate } = require('../middleware/validate');
const { createTaskSchema, updateTaskSchema } = require('../utils/validators');

router.use(authenticate);
router.use(activityTracker('task'));

router.post('/', taskUpdates, assignmentNotifier, controller.createTask);
router.get('/', controller.getAllTasks);
router.get('/:id', controller.getTask);
router.put('/:id', taskUpdates, assignmentNotifier, controller.updateTask);
router.delete('/:id', taskUpdates, controller.deleteTask);


for (const param of ['taskId', 'commentId']) {
  router.param(param, (req, res, next, id) => {
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid ID'
      });
    }
    next();
  });
}

router.get('/:taskId/comments', comments.getComments);
router.post('/:taskId/comments', taskUpdates, comments.createComment);
router.put('/:taskId/comments/:commentId', taskUpdates, comments.updateComment);
router.delete('/:taskId/comments/:commentId', taskUpdates, comments.deleteComment);

module.exports = router;