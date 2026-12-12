const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config/env');

exports.authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, error: 'Authentication required' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
    if (!decoded || typeof decoded.id !== 'string' || !/^[a-f0-9]{24}$/i.test(decoded.id)) throw new Error('Invalid subject');
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, error: 'Invalid or expired token' });
  }
};

exports.requireOwnership = (getResourceOwnerId) => async (req, res, next) => {
  try {
    const ownerId = await getResourceOwnerId(req);
    if (!ownerId) {
      return res.status(404).json({ success: false, error: 'Resource not found' });
    }
    if (ownerId.toString() !== req.user.id) {
      return res.status(403).json({ success: false, error: 'You do not own this resource' });
    }
    next();
  } catch (err) {
    next(err);
  }
};