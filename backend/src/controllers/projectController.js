const Team = require('../models/Team');
const { getTeamRole, canAccessProject } = require('../utils/permissions');
const Project = require('../models/Project');
const { validate } = require('../middleware/validate');
const { createProjectSchema, updateProjectSchema } = require('../utils/validators');
const { requireOwnership } = require('../middleware/auth');
const mongoose = require('mongoose');

exports.createProject = async (req, res, next) => {
  try {
    const { name, description, category, dueDate, team } = createProjectSchema.parse(req.body);

    if (team) {
      const role = await getTeamRole(team, req.user.id);
      if (!['owner', 'admin'].includes(role)) {
        return res.status(403).json({
          success: false,
          error: 'Only team owners and admins can create projects'
        });
      }
    }

    const project = await Project.create({
      team: team || null,
      name,
      description, category, dueDate,
      owner: req.user.id,
    });

    return res.status(201).json({
      success: true,
      project: {
        team: project.team,
        id: project._id,
        _id: project._id,
        name: project.name,
        description: project.description,
        category: project.category, dueDate: project.dueDate,
        owner: project.owner,
        createdAt: project.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getAllProjects = async (req, res, next) => {
  try {
    const teams = await Team.find({
      $or: [
        { owner: req.user.id },
        { 'members.user': req.user.id }
      ]
    }).select('_id');

    const projects = await Project.find({
      $or: [
        { owner: req.user.id, team: null },
        { team: { $in: teams.map(t => t._id) } }
      ]
    })
      .populate('owner', 'username email')
      .sort({ createdAt: -1 });

    return res.json({
      success: true,
      projects,
    });
  } catch (err) {
    next(err);
  }
};

exports.getProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id).populate(
      'owner',
      'username email'
    );

    if (!project) {
      return res.status(404).json({
        success: false,
        error: 'Project not found',
      });
    }

    if (!(await canAccessProject(project, req.user.id, 'read'))) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }

    return res.json({ success: true, project });
  } catch (err) {
    next(err);
  }
};

exports.updateProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({
        success: false,
        error: 'Project not found',
      });
    }

    if (!(await canAccessProject(project, req.user.id, 'manage'))) {
      return res.status(403).json({
        success: false,
        error: 'Access denied',
      });
    }

    const parsed = updateProjectSchema.parse(req.body);

    const updated = await Project.findOneAndUpdate(
      { _id: req.params.id },
      { $set: parsed },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({
        success: false,
        error: 'Project not found',
      });
    }

    return res.json({
      success: true,
      project: updated,
    });
  } catch (err) {
    next(err);
  }
};

exports.deleteProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({
        success: false,
        error: 'Project not found',
      });
    }

    if (!(await canAccessProject(project, req.user.id, 'delete'))) {
      return res.status(403).json({
        success: false,
        error: 'Access denied',
      });
    }

    const deleted = await Project.findOneAndDelete({
      _id: req.params.id,
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: 'Project not found',
      });
    }

    await require('../models/Task').deleteMany({
      project: req.params.id,
    });

    return res.json({
      success: true,
      message: 'Project and associated tasks deleted',
    });
  } catch (err) {
    next(err);
  }
};
