const Team = require('../models/Team');
const { canAccessProject, getProjectRole } = require('../utils/permissions');

const Task = require('../models/Task');
const Project = require('../models/Project');
const { validate } = require('../middleware/validate');
const { createTaskSchema, updateTaskSchema } = require('../utils/validators');
const { requireOwnership } = require('../middleware/auth');
const mongoose = require('mongoose');

// Helper to check if user owns a project
const getOwnedProject = async (projectId, userId) => {
  const project = await Project.findById(projectId);
  if (!(await canAccessProject(project, userId, 'write'))) {
    return null;
  }
  return project;
};

async function validateParentTask(parentId, projectId, taskId) {
  if (!parentId) return null;

  if (taskId && String(parentId) === String(taskId)) {
    return 'A task cannot be its own parent';
  }

  const parent = await Task.findById(parentId);

  if (!parent || String(parent.project) !== String(projectId)) {
    return 'Parent task must belong to the same project';
  }

  if (parent.parentTask) {
    return 'Nested subtasks are not supported';
  }

  if (taskId && await Task.exists({ parentTask: taskId })) {
    return 'A parent task cannot become a subtask';
  }

  return null;
}


async function validateDependencies(
  dependencies, projectId, taskId, status
) {
  const ids = [...new Set(
    (dependencies || []).map(id => String(id).toLowerCase())
  )];

  if (taskId && ids.includes(String(taskId))) {
    return 'A task cannot depend on itself';
  }

  const graph = await Task.find({
    project: projectId
  }).select('_id dependencies status').lean();

  const nodes = new Map(
    graph.map(t => [String(t._id), t])
  );

  const visited = new Set();
  const visiting = new Set();

  function hasCycle(id) {
    if (taskId && id === String(taskId)) return true;
    if (visiting.has(id)) return true;
    if (visited.has(id)) return false;

    const node = nodes.get(id);
    if (!node) return true;

    visiting.add(id);

    for (const dependency of node.dependencies || []) {
      if (hasCycle(String(dependency))) return true;
    }

    visiting.delete(id);
    visited.add(id);
    return false;
  }

  for (const id of ids) {
    if (!nodes.has(id)) {
      return 'Dependencies must belong to the same project';
    }

    if (hasCycle(id)) {
      return 'Circular or invalid dependency detected';
    }

    if (status !== 'todo' &&
        nodes.get(id).status !== 'done') {
      return 'Complete prerequisite tasks first';
    }
  }

  return null;
}

exports.createTask = async (req, res, next) => {
  try {
    const parsed = createTaskSchema.parse(req.body);

    if ((parsed.startDate && parsed.dueDate &&
         new Date(parsed.startDate) > new Date(parsed.dueDate)) ||
        (parsed.milestone && !parsed.dueDate)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid schedule: check start date, due date and milestone'
      });
    }

    const project = await getOwnedProject(parsed.project, req.user.id);
    if (!project) {
      return res.status(404).json({
        success: false,
        error: 'Project not found or you do not own it',
      });
    }

    if (parsed.assignee &&
        !(await getProjectRole(project, parsed.assignee))) {
      return res.status(400).json({
        success: false,
        error: 'Assignee must have access to the project'
      });
    }

    const parentError = await validateParentTask(
      parsed.parentTask, parsed.project
    );

    if (parentError) {
      return res.status(400).json({
        success: false, error: parentError
      });
    }

    const dependencyError = await validateDependencies(
      parsed.dependencies, parsed.project, null, parsed.status
    );

    if (dependencyError) {
      return res.status(409).json({
        success: false, error: dependencyError
      });
    }

    const task = await Task.create({
      dependencies: [...new Set(
        (parsed.dependencies || []).map(id => id.toLowerCase())
      )],
      parentTask: parsed.parentTask || null,
      title: parsed.title,
      description: parsed.description,
      status: parsed.status,
      priority: parsed.priority,
      startDate: parsed.startDate || null,
      milestone: parsed.milestone || false,
      dueDate: parsed.dueDate,
      project: parsed.project,
      assignee: parsed.assignee,
      labels: parsed.labels, checklist: parsed.checklist, estimatedHours: parsed.estimatedHours, loggedHours: parsed.loggedHours,
    });

    return res.status(201).json({ success: true, task });
  } catch (err) {
    next(err);
  }
};

exports.getAllTasks = async (req, res, next) => {
  try {
    // Find tasks where project is owned by user
    const teams = await Team.find({
      $or: [
        { owner: req.user.id },
        { 'members.user': req.user.id }
      ]
    }).select('_id');

    const ownedProjects = await Project.find({
      $or: [
        { owner: req.user.id, team: null },
        { team: { $in: teams.map(t => t._id) } }
      ]
    }).select('_id');
    const projectIds = ownedProjects.map(p => p._id);

    const tasks = await Task.find({ project: { $in: projectIds } })
      .populate('project', 'name')
      .populate('assignee', 'username email')
      .sort({ createdAt: -1 });

    return res.json({ success: true, tasks });
  } catch (err) {
    next(err);
  }
};

exports.getTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('project', 'name')
      .populate('assignee', 'username email');

    if (!task) {
      return res.status(404).json({
        success: false,
        error: 'Task not found',
      });
    }

    // Check ownership via project
    const project = task.project ? await Project.findById(task.project._id) : null;
    if (!project) {
      return res.status(404).json({
        success: false,
        error: 'Project not found',
      });
    }

    if (!(await canAccessProject(project, req.user.id, 'read'))) {
      return res.status(403).json({
        success: false,
        error: 'Access denied',
      });
    }

    return res.json({ success: true, task });
  } catch (err) {
    next(err);
  }
};

exports.updateTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({
        success: false,
        error: 'Task not found',
      });
    }

    const project = await Project.findById(task.project);
    if (!(await canAccessProject(project, req.user.id, 'write'))) {
      return res.status(403).json({
        success: false,
        error: 'Access denied',
      });
    }

    const parsed = updateTaskSchema.parse(req.body);

    const nextStart = parsed.startDate !== undefined
      ? parsed.startDate : task.startDate;

    const nextDue = parsed.dueDate !== undefined
      ? parsed.dueDate : task.dueDate;

    const nextMilestone = parsed.milestone !== undefined
      ? parsed.milestone : task.milestone;

    if ((nextStart && nextDue &&
         new Date(nextStart) > new Date(nextDue)) ||
        (nextMilestone && !nextDue)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid schedule: check start date, due date and milestone'
      });
    }

    if (parsed.project) {
      const newProject = await getOwnedProject(parsed.project, req.user.id);
      if (!newProject) {
        return res.status(404).json({
          success: false,
          error: 'Target project not found or you do not own it',
        });
      }
    }

    const targetProject = parsed.project
      ? await Project.findById(parsed.project)
      : project;

    const assignee = parsed.assignee !== undefined
      ? parsed.assignee
      : task.assignee;

    if (assignee &&
        !(await getProjectRole(targetProject, assignee))) {
      return res.status(400).json({
        success: false,
        error: 'Assignee must have access to the target project'
      });
    }

    const targetProjectId = parsed.project || task.project;

    const parentId = parsed.parentTask !== undefined
      ? parsed.parentTask
      : task.parentTask;

    if (String(targetProjectId) !== String(task.project)) {
      if (task.parentTask || parentId ||
          await Task.exists({ parentTask: task._id })) {
        return res.status(409).json({
          success: false,
          error: 'Linked tasks cannot move between projects'
        });
      }
    }

    const parentError = await validateParentTask(
      parentId, targetProjectId, task._id
    );

    if (parentError) {
      return res.status(400).json({
        success: false, error: parentError
      });
    }

    const dependencies = parsed.dependencies !== undefined
      ? parsed.dependencies
      : task.dependencies || [];

    const nextStatus = parsed.status || task.status;

    if (String(targetProjectId) !== String(task.project)) {
      if (dependencies.length ||
          (task.dependencies || []).length ||
          await Task.exists({ dependencies: task._id })) {
        return res.status(409).json({
          success: false,
          error: 'Dependency-linked tasks cannot move between projects'
        });
      }
    }

    const dependencyError = await validateDependencies(
      dependencies, targetProjectId, task._id, nextStatus
    );

    if (dependencyError) {
      return res.status(409).json({
        success: false, error: dependencyError
      });
    }

    if (task.status === 'done' && nextStatus !== 'done') {
      const dependent = await Task.exists({
        dependencies: task._id,
        status: { $in: ['in_progress', 'done'] }
      });

      if (dependent) {
        return res.status(409).json({
          success: false,
          error: 'Return dependent tasks to To Do before reopening'
        });
      }
    }

    if (parsed.dependencies !== undefined) {
      parsed.dependencies = [...new Set(
        parsed.dependencies.map(id => id.toLowerCase())
      )];
    }

    const updated = await Task.findByIdAndUpdate(
      req.params.id,
      parsed,
      { new: true, runValidators: true }
    );

    return res.json({ success: true, task: updated });
  } catch (err) {
    next(err);
  }
};

exports.deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({
        success: false,
        error: 'Task not found',
      });
    }

    const project = await Project.findById(task.project);
    if (!(await canAccessProject(project, req.user.id, 'delete'))) {
      return res.status(403).json({
        success: false,
        error: 'Access denied',
      });
    }

    if (await Task.exists({ parentTask: task._id })) {
      return res.status(409).json({
        success: false,
        error: 'Remove or detach subtasks before deleting this task'
      });
    }

    if (await Task.exists({ dependencies: task._id })) {
      return res.status(409).json({
        success: false,
        error: 'Remove dependency links before deleting this task'
      });
    }

    await Task.findByIdAndDelete(req.params.id);

    return res.json({ success: true, message: 'Task deleted' });
  } catch (err) {
    next(err);
  }
};