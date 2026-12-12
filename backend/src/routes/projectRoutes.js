const activityTracker = require('../middleware/activityTracker');
const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const controller = require('../controllers/projectController');
const { validate } = require('../middleware/validate');
const { createProjectSchema, updateProjectSchema } = require('../utils/validators');

router.use(authenticate);
router.use(activityTracker('project'));

router.post('/', validate(createProjectSchema), controller.createProject);
router.get('/', controller.getAllProjects);
router.get('/:id', controller.getProject);
router.put('/:id', controller.updateProject); // validate + ownership handled inside controller
router.delete('/:id', controller.deleteProject);

module.exports = router;