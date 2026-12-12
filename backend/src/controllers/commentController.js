const { emitDiscussionUpdate } = require('../realtime/discussions');
const { processMentions } = require('../services/mentionService');
const Comment = require('../models/Comment');
const Task = require('../models/Task');
const Project = require('../models/Project');
const { canAccessProject } = require('../utils/permissions');
const { z } = require('zod');

const schema = z.object({
  content: z.string().trim().min(1).max(5000)
});

async function getProject(taskId) {
  const task = await Task.findById(taskId);
  return task ? Project.findById(task.project) : null;
}

function denied(res) {
  return res.status(403).json({
    success: false,
    error: 'Access denied'
  });
}

exports.getComments = async (req, res, next) => {
  try {
    const project = await getProject(req.params.taskId);

    if (!(await canAccessProject(project, req.user.id, 'read'))) {
      return denied(res);
    }

    const comments = await Comment.find({
      task: req.params.taskId
    })
    .populate('author', 'username')
    .sort({ createdAt: -1 })
    .limit(100);

    res.json({ success: true, comments });
  } catch (err) {
    next(err);
  }
};

exports.createComment = async (req, res, next) => {
  try {
    const { content } = schema.parse(req.body);
    const project = await getProject(req.params.taskId);

    if (!(await canAccessProject(project, req.user.id, 'write'))) {
      return denied(res);
    }

    const comment = await Comment.create({
      task: req.params.taskId,
      author: req.user.id,
      content
    });

    await comment.populate('author', 'username');

    processMentions({
      content,
      taskId: req.params.taskId,
      sender: req.user.id
    }).catch(error => {
      console.error('Mention notification failed:', error.message);
    });


    
    emitDiscussionUpdate(req.params.taskId).catch(error => {
      console.error('[Discussion update]', error.message);
    });

    res.status(201).json({ success: true, comment });
  } catch (err) {
    next(err);
  }
};

exports.updateComment = async (req, res, next) => {
  try {
    const { content } = schema.parse(req.body);
    const project = await getProject(req.params.taskId);

    if (!(await canAccessProject(project, req.user.id, 'write'))) {
      return denied(res);
    }

    const comment = await Comment.findOneAndUpdate({
      _id: req.params.commentId,
      task: req.params.taskId,
      author: req.user.id
    }, {
      $set: { content, edited: true }
    }, {
      new: true,
      runValidators: true
    }).populate('author', 'username');

    if (!comment) return denied(res);

    
    emitDiscussionUpdate(req.params.taskId).catch(error => {
      console.error('[Discussion update]', error.message);
    });

    res.json({ success: true, comment });
  } catch (err) {
    next(err);
  }
};

exports.deleteComment = async (req, res, next) => {
  try {
    const project = await getProject(req.params.taskId);

    if (!(await canAccessProject(project, req.user.id, 'write'))) {
      return denied(res);
    }

    const filter = {
      _id: req.params.commentId,
      task: req.params.taskId
    };

    if (!(await canAccessProject(project, req.user.id, 'manage'))) {
      filter.author = req.user.id;
    }

    const comment = await Comment.findOneAndDelete(filter);

    if (!comment) return denied(res);
        
    emitDiscussionUpdate(req.params.taskId).catch(error => {
      console.error('[Discussion update]', error.message);
    });

    
    res.json({
      success: true,
      message: 'Comment deleted'
    });
  } catch (err) {
    next(err);
  }
};
