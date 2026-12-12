const Project = require('../models/Project');
const Team = require('../models/Team');
const mongoose = require('mongoose');
const { z } = require('zod');

const schema = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(1000).optional()
});

exports.createTeam = async (req, res, next) => {
  try {
    const data = schema.parse(req.body);
    const team = await Team.create({
      ...data,
      owner: req.user.id
    });
    res.status(201).json({ success: true, team });
  } catch (err) {
    next(err);
  }
};

exports.getTeams = async (req, res, next) => {
  try {
    const teams = await Team.find({
      $or: [
        { owner: req.user.id },
        { 'members.user': req.user.id }
      ]
    })
    .populate('owner', 'username email')
    .populate('members.user', 'username email')
    .sort({ createdAt: -1 });

    res.json({ success: true, teams });
  } catch (err) {
    next(err);
  }
};

exports.getTeam = async (req, res, next) => {
  try {
    const team = await Team.findOne({
      _id: req.params.id,
      $or: [
        { owner: req.user.id },
        { 'members.user': req.user.id }
      ]
    })
    .populate('owner', 'username email')
    .populate('members.user', 'username email');

    if (!team) {
      return res.status(404).json({
        success: false,
        error: 'Team not found'
      });
    }

    res.json({ success: true, team });
  } catch (err) {
    next(err);
  }
};

exports.updateTeam = async (req, res, next) => {
  try {
    const data = schema.partial().parse(req.body);

    const team = await Team.findOneAndUpdate({
      _id: req.params.id,
      $or: [
        { owner: req.user.id },
        {
          members: {
            $elemMatch: {
              user: req.user.id,
              role: 'admin'
            }
          }
        }
      ]
    }, { $set: data }, {
      new: true,
      runValidators: true
    });

    if (!team) {
      return res.status(404).json({
        success: false,
        error: 'Team not found or access denied'
      });
    }

    res.json({ success: true, team });
  } catch (err) {
    next(err);
  }
};

exports.deleteTeam = async (req, res, next) => {
  try {
    const ownedTeam = await Team.findOne({
      _id: req.params.id,
      owner: req.user.id
    });

    if (!ownedTeam) {
      return res.status(404).json({
        success: false,
        error: 'Team not found or access denied'
      });
    }

    if (await Project.exists({ team: req.params.id })) {
      return res.status(409).json({
        success: false,
        error: 'Remove team projects before deleting the team'
      });
    }

    const team = await Team.findOneAndDelete({
      _id: req.params.id,
      owner: req.user.id
    });

    if (!team) {
      return res.status(404).json({
        success: false,
        error: 'Team not found or access denied'
      });
    }

    res.json({
      success: true,
      message: 'Team deleted successfully'
    });
  } catch (err) {
    next(err);
  }
};

const User = require('../models/User');

const memberSchema = z.object({
  email: z.string().email(),
  role: z.enum(['admin', 'member', 'viewer'])
});

const roleSchema = z.object({
  role: z.enum(['admin', 'member', 'viewer'])
});

exports.addMember = async (req, res, next) => {
  try {
    const { email, role } = memberSchema.parse(req.body);

    const user = await User.findOne({
      email: email.trim().toLowerCase()
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User must register first'
      });
    }

    const filter = {
      _id: req.params.id,
      owner: { $ne: user._id },
      'members.user': { $ne: user._id },
      $or: [
        { owner: req.user.id },
        ...(role !== 'admin' ? [{
          members: {
            $elemMatch: {
              user: req.user.id,
              role: 'admin'
            }
          }
        }] : [])
      ]
    };

    const team = await Team.findOneAndUpdate(
      filter,
      {
        $push: {
          members: {
            user: user._id,
            role,
            joinedAt: new Date()
          }
        }
      },
      { new: true, runValidators: true }
    ).populate('members.user', 'username email');

    if (!team) {
      return res.status(409).json({
        success: false,
        error: 'Already a member or access denied'
      });
    }

    res.status(201).json({ success: true, team });
  } catch (err) {
    next(err);
  }
};

exports.updateMember = async (req, res, next) => {
  try {
    const { role } = roleSchema.parse(req.body);

    const team = await Team.findOneAndUpdate(
      {
        _id: req.params.id,
        owner: req.user.id,
        'members.user': req.params.userId
      },
      {
        $set: { 'members.$.role': role }
      },
      { new: true, runValidators: true }
    ).populate('members.user', 'username email');

    if (!team) {
      return res.status(404).json({
        success: false,
        error: 'Member not found or access denied'
      });
    }

    res.json({ success: true, team });
  } catch (err) {
    next(err);
  }
};

exports.removeMember = async (req, res, next) => {
  try {
    const team = await Team.findOneAndUpdate(
      {
        _id: req.params.id,
        owner: req.user.id,
        'members.user': req.params.userId
      },
      {
        $pull: {
          members: { user: req.params.userId }
        }
      },
      { new: true }
    ).populate('members.user', 'username email');

    if (!team) {
      return res.status(404).json({
        success: false,
        error: 'Member not found or access denied'
      });
    }

    res.json({ success: true, team });
  } catch (err) {
    next(err);
  }
};
