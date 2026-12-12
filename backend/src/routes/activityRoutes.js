const express = require('express');
const router = express.Router();
const Activity = require('../models/Activity');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(
      1, parseInt(req.query.page, 10) || 1
    );

    const limit = Math.min(
      100, Math.max(1, parseInt(req.query.limit, 10) || 20)
    );

    const filter = { actor: req.user.id };

    const [activities, total] = await Promise.all([
      Activity.find(filter)
        .populate('actor', 'username')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Activity.countDocuments(filter)
    ]);

    res.json({
      success: true,
      activities,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
