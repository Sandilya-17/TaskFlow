const teamNotifier = require('../middleware/teamNotifier');
const activityTracker = require('../middleware/activityTracker');
const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { authenticate } = require('../middleware/auth');
const controller = require('../controllers/teamController');

router.use(authenticate);
router.use(activityTracker('team'));

router.param('id', (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid team ID'
    });
  }
  next();
});

router.post('/', controller.createTeam);
router.get('/', controller.getTeams);
router.get('/:id', controller.getTeam);
router.put('/:id', controller.updateTeam);
router.delete('/:id', controller.deleteTeam);


router.param('userId', (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid user ID'
    });
  }
  next();
});

router.post('/:id/members', teamNotifier, controller.addMember);
router.put('/:id/members/:userId', teamNotifier, controller.updateMember);
router.delete('/:id/members/:userId', teamNotifier, controller.removeMember);

module.exports = router;
