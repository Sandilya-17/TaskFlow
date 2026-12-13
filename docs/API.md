# TaskFlow API Reference

Base URL: https://taskflow-backend-5i67.onrender.com

Protected routes require JWT authentication.

backend/src/routes/projectRoutes.js:9:router.use(authenticate);
backend/src/routes/projectRoutes.js:10:router.use(activityTracker('project'));
backend/src/routes/projectRoutes.js:12:router.post('/', validate(createProjectSchema), controller.createProject);
backend/src/routes/projectRoutes.js:13:router.get('/', controller.getAllProjects);
backend/src/routes/projectRoutes.js:14:router.get('/:id', controller.getProject);
backend/src/routes/projectRoutes.js:15:router.put('/:id', controller.updateProject); // validate + ownership handled inside controller
backend/src/routes/projectRoutes.js:16:router.delete('/:id', controller.deleteProject);
backend/src/routes/teamRoutes.js.activity.bak:7:router.use(authenticate);
backend/src/routes/teamRoutes.js.activity.bak:19:router.post('/', controller.createTeam);
backend/src/routes/teamRoutes.js.activity.bak:20:router.get('/', controller.getTeams);
backend/src/routes/teamRoutes.js.activity.bak:21:router.get('/:id', controller.getTeam);
backend/src/routes/teamRoutes.js.activity.bak:22:router.put('/:id', controller.updateTeam);
backend/src/routes/teamRoutes.js.activity.bak:23:router.delete('/:id', controller.deleteTeam);
backend/src/routes/teamRoutes.js.activity.bak:36:router.post('/:id/members', controller.addMember);
backend/src/routes/teamRoutes.js.activity.bak:37:router.put('/:id/members/:userId', controller.updateMember);
backend/src/routes/teamRoutes.js.activity.bak:38:router.delete('/:id/members/:userId', controller.removeMember);
backend/src/routes/activityRoutes.js:6:router.use(authenticate);
backend/src/routes/activityRoutes.js:8:router.get('/', async (req, res, next) => {
backend/src/routes/authRoutes.js:16:router.post('/register', authLimiter, validate(registerSchema), register);
backend/src/routes/authRoutes.js:18:router.post('/login', authLimiter, validate(loginSchema), login);
backend/src/routes/authRoutes.js:20:router.get('/me', authenticate, async (req, res, next) => {
backend/src/routes/authRoutes.js:48:router.post('/logout', authenticate, (req, res) => {
backend/src/routes/projectRoutes.js.activity.bak:8:router.use(authenticate);
backend/src/routes/projectRoutes.js.activity.bak:10:router.post('/', validate(createProjectSchema), controller.createProject);
backend/src/routes/projectRoutes.js.activity.bak:11:router.get('/', controller.getAllProjects);
backend/src/routes/projectRoutes.js.activity.bak:12:router.get('/:id', controller.getProject);
backend/src/routes/projectRoutes.js.activity.bak:13:router.put('/:id', controller.updateProject); // validate + ownership handled inside controller
backend/src/routes/projectRoutes.js.activity.bak:14:router.delete('/:id', controller.deleteProject);
backend/src/routes/notificationRoutes.js:7:router.use(authenticate);
backend/src/routes/notificationRoutes.js:9:router.get('/', async (req, res, next) => {
backend/src/routes/notificationRoutes.js:34:router.get('/unread-count', async (req, res, next) => {
backend/src/routes/notificationRoutes.js:47:router.put('/read-all', async (req, res, next) => {
backend/src/routes/notificationRoutes.js:73:router.put('/:id/read', async (req, res, next) => {
backend/src/routes/notificationRoutes.js:96:router.delete('/:id', async (req, res, next) => {
backend/src/routes/attachmentRoutes.js:16:router.use(authenticate);
backend/src/routes/attachmentRoutes.js:18:router.use(async (req, res, next) => {
backend/src/routes/attachmentRoutes.js:54:router.get('/', async (req, res, next) => {
backend/src/routes/attachmentRoutes.js:69:router.post('/', (req, res, next) => {
backend/src/routes/attachmentRoutes.js:121:router.get('/:id/download', async (req, res, next) => {
backend/src/routes/attachmentRoutes.js:152:router.delete('/:id', async (req, res, next) => {
backend/src/routes/index.js:4:router.get('/health', (req, res) => {
backend/src/routes/index.js:8:router.use('/auth', require('./authRoutes'));
backend/src/routes/index.js:9:router.use('/projects', require('./projectRoutes'));
backend/src/routes/index.js:10:router.use('/tasks/:taskId/attachments', require('./attachmentRoutes'));
backend/src/routes/index.js:12:router.use('/tasks', require('./taskRoutes'));
backend/src/routes/index.js:14:router.use('/teams', require('./teamRoutes'));
backend/src/routes/index.js:16:router.use('/activity', require('./activityRoutes'));
backend/src/routes/index.js:18:router.use('/notifications', require('./notificationRoutes'));
backend/src/routes/index.js:20:router.use('/recurring', require('./recurringRoutes'));
backend/src/routes/teamRoutes.js:9:router.use(authenticate);
backend/src/routes/teamRoutes.js:10:router.use(activityTracker('team'));
backend/src/routes/teamRoutes.js:22:router.post('/', controller.createTeam);
backend/src/routes/teamRoutes.js:23:router.get('/', controller.getTeams);
backend/src/routes/teamRoutes.js:24:router.get('/:id', controller.getTeam);
backend/src/routes/teamRoutes.js:25:router.put('/:id', controller.updateTeam);
backend/src/routes/teamRoutes.js:26:router.delete('/:id', controller.deleteTeam);
backend/src/routes/teamRoutes.js:39:router.post('/:id/members', teamNotifier, controller.addMember);
backend/src/routes/teamRoutes.js:40:router.put('/:id/members/:userId', teamNotifier, controller.updateMember);
backend/src/routes/teamRoutes.js:41:router.delete('/:id/members/:userId', teamNotifier, controller.removeMember);
backend/src/routes/taskRoutes.js.realtime.bak:12:router.use(authenticate);
backend/src/routes/taskRoutes.js.realtime.bak:13:router.use(activityTracker('task'));
backend/src/routes/taskRoutes.js.realtime.bak:15:router.post('/', assignmentNotifier, controller.createTask);
backend/src/routes/taskRoutes.js.realtime.bak:16:router.get('/', controller.getAllTasks);
backend/src/routes/taskRoutes.js.realtime.bak:17:router.get('/:id', controller.getTask);
backend/src/routes/taskRoutes.js.realtime.bak:18:router.put('/:id', assignmentNotifier, controller.updateTask);
backend/src/routes/taskRoutes.js.realtime.bak:19:router.delete('/:id', controller.deleteTask);
backend/src/routes/taskRoutes.js.realtime.bak:34:router.get('/:taskId/comments', comments.getComments);
backend/src/routes/taskRoutes.js.realtime.bak:35:router.post('/:taskId/comments', comments.createComment);
backend/src/routes/taskRoutes.js.realtime.bak:36:router.put('/:taskId/comments/:commentId', comments.updateComment);
backend/src/routes/taskRoutes.js.realtime.bak:37:router.delete('/:taskId/comments/:commentId', comments.deleteComment);
backend/src/routes/index.js.recurring.bak:4:router.get('/health', (req, res) => {
backend/src/routes/index.js.recurring.bak:8:router.use('/auth', require('./authRoutes'));
backend/src/routes/index.js.recurring.bak:9:router.use('/projects', require('./projectRoutes'));
backend/src/routes/index.js.recurring.bak:10:router.use('/tasks/:taskId/attachments', require('./attachmentRoutes'));
backend/src/routes/index.js.recurring.bak:12:router.use('/tasks', require('./taskRoutes'));
backend/src/routes/index.js.recurring.bak:14:router.use('/teams', require('./teamRoutes'));
backend/src/routes/index.js.recurring.bak:16:router.use('/activity', require('./activityRoutes'));
backend/src/routes/index.js.recurring.bak:18:router.use('/notifications', require('./notificationRoutes'));
backend/src/routes/authRoutes.js.bak:13:router.post('/register', authLimiter, validate(registerSchema), register);
backend/src/routes/authRoutes.js.bak:14:router.post('/login', authLimiter, validate(loginSchema), login);
backend/src/routes/taskRoutes.js.activity.bak:10:router.use(authenticate);
backend/src/routes/taskRoutes.js.activity.bak:12:router.post('/', controller.createTask);
backend/src/routes/taskRoutes.js.activity.bak:13:router.get('/', controller.getAllTasks);
backend/src/routes/taskRoutes.js.activity.bak:14:router.get('/:id', controller.getTask);
backend/src/routes/taskRoutes.js.activity.bak:15:router.put('/:id', controller.updateTask);
backend/src/routes/taskRoutes.js.activity.bak:16:router.delete('/:id', controller.deleteTask);
backend/src/routes/taskRoutes.js.activity.bak:31:router.get('/:taskId/comments', comments.getComments);
backend/src/routes/taskRoutes.js.activity.bak:32:router.post('/:taskId/comments', comments.createComment);
backend/src/routes/taskRoutes.js.activity.bak:33:router.put('/:taskId/comments/:commentId', comments.updateComment);
backend/src/routes/taskRoutes.js.activity.bak:34:router.delete('/:taskId/comments/:commentId', comments.deleteComment);
backend/src/routes/index.js.attachments.bak:4:router.get('/health', (req, res) => {
backend/src/routes/index.js.attachments.bak:8:router.use('/auth', require('./authRoutes'));
backend/src/routes/index.js.attachments.bak:9:router.use('/projects', require('./projectRoutes'));
backend/src/routes/index.js.attachments.bak:10:router.use('/tasks', require('./taskRoutes'));
backend/src/routes/index.js.attachments.bak:12:router.use('/teams', require('./teamRoutes'));
backend/src/routes/index.js.attachments.bak:14:router.use('/activity', require('./activityRoutes'));
backend/src/routes/index.js.attachments.bak:16:router.use('/notifications', require('./notificationRoutes'));
backend/src/routes/recurringRoutes.js:13:router.use(authenticate);
backend/src/routes/recurringRoutes.js:36:router.get('/', async (req, res, next) => {
backend/src/routes/recurringRoutes.js:57:router.post('/', async (req, res, next) => {
backend/src/routes/recurringRoutes.js:151:router.put('/:id/pause', async (req, res, next) => {
backend/src/routes/recurringRoutes.js:162:router.put('/:id/resume', async (req, res, next) => {
backend/src/routes/recurringRoutes.js:193:router.delete('/:id', async (req, res, next) => {
backend/src/routes/taskRoutes.js:13:router.use(authenticate);
backend/src/routes/taskRoutes.js:14:router.use(activityTracker('task'));
backend/src/routes/taskRoutes.js:16:router.post('/', taskUpdates, assignmentNotifier, controller.createTask);
backend/src/routes/taskRoutes.js:17:router.get('/', controller.getAllTasks);
backend/src/routes/taskRoutes.js:18:router.get('/:id', controller.getTask);
backend/src/routes/taskRoutes.js:19:router.put('/:id', taskUpdates, assignmentNotifier, controller.updateTask);
backend/src/routes/taskRoutes.js:20:router.delete('/:id', taskUpdates, controller.deleteTask);
backend/src/routes/taskRoutes.js:35:router.get('/:taskId/comments', comments.getComments);
backend/src/routes/taskRoutes.js:36:router.post('/:taskId/comments', taskUpdates, comments.createComment);
backend/src/routes/taskRoutes.js:37:router.put('/:taskId/comments/:commentId', taskUpdates, comments.updateComment);
backend/src/routes/taskRoutes.js:38:router.delete('/:taskId/comments/:commentId', taskUpdates, comments.deleteComment);
