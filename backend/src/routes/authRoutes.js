const express = require('express');
const router = express.Router();

const { register, login } = require('../controllers/authController');
const { validate } = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const { registerSchema, loginSchema } = require('../utils/validators');
const { rateLimit } = require('express-rate-limit');
const User = require('../models/User');

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
});

router.post('/register', authLimiter, validate(registerSchema), register);

router.post('/login', authLimiter, validate(loginSchema), login);

router.get('/me', authenticate, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id)
      .select('-passwordHash');

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found',
      });
    }

    return res.json({
      success: true,
      user: {
        _id: user._id,
        id: user._id,
        username: user.username,
        email: user.email,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', authenticate, (req, res) => {
  return res.json({
    success: true,
    message: 'Logged out successfully',
  });
});

module.exports = router;
