const request = require('supertest');
const { connectDB, disconnectDB, clearCollections } = require('./setup');

let app;
let token1, token2;
let project1Id, project2Id;
let taskId;

describe('Tasks API', () => {
  beforeAll(async () => {
    await connectDB();
    app = require('../src/app');
  });

  afterAll(async () => {
    await disconnectDB();
  });

  beforeEach(async () => {
    await clearCollections();

    // Create two users
    const res1 = await request(app)
      .post('/api/auth/register')
      .send({
        username: 'taskuser1',
        email: 'task1@example.com',
        password: 'password123',
      });
    token1 = res1.body.token;

    const res2 = await request(app)
      .post('/api/auth/register')
      .send({
        username: 'taskuser2',
        email: 'task2@example.com',
        password: 'password123',
      });
    token2 = res2.body.token;

    // Create projects for each user
    const proj1Res = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${token1}`)
      .send({ name: 'Project 1', description: 'User1 project' });
    project1Id = proj1Res.body.project.id;

    const proj2Res = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${token2}`)
      .send({ name: 'Project 2', description: 'User2 project' });
    project2Id = proj2Res.body.project.id;
  });

  it('should create a task', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${token1}`)
      .send({
        title: 'Test Task',
        description: 'Task description',
        status: 'todo',
        priority: 'high',
        project: project1Id,
      });

    expect(res.status).toBe(201);
    expect(res.body.task.title).toBe('Test Task');
    taskId = res.body.task._id;
  });

  it('should get all tasks for user', async () => {
    await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${token1}`)
      .send({
        title: 'Task 1',
        description: 'Desc 1',
        project: project1Id,
      });

    await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${token1}`)
      .send({
        title: 'Task 2',
        description: 'Desc 2',
        project: project1Id,
      });

    const res = await request(app)
      .get('/api/tasks')
      .set('Authorization', `Bearer ${token1}`);

    expect(res.status).toBe(200);
    expect(res.body.tasks).toHaveLength(2);
  });

  it('should get a specific task', async () => {
    const createRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${token1}`)
      .send({
        title: 'Get Task',
        description: 'For get test',
        project: project1Id,
      });

    const id = createRes.body.task._id;

    const res = await request(app)
      .get(`/api/tasks/${id}`)
      .set('Authorization', `Bearer ${token1}`);

    expect(res.status).toBe(200);
    expect(res.body.task._id).toBe(id);
  });

  it('should update a task', async () => {
    const createRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${token1}`)
      .send({
        title: 'Original',
        description: 'Original desc',
        project: project1Id,
      });

    const id = createRes.body.task._id;

    const res = await request(app)
      .put(`/api/tasks/${id}`)
      .set('Authorization', `Bearer ${token1}`)
      .send({
        title: 'Updated',
        status: 'in_progress',
      });

    expect(res.status).toBe(200);
    expect(res.body.task.title).toBe('Updated');
    expect(res.body.task.status).toBe('in_progress');
  });

  it('should delete a task', async () => {
    const createRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${token1}`)
      .send({
        title: 'To Delete',
        description: 'Will be deleted',
        project: project1Id,
      });

    const id = createRes.body.task._id;

    const res = await request(app)
      .delete(`/api/tasks/${id}`)
      .set('Authorization', `Bearer ${token1}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const getRes = await request(app)
      .get(`/api/tasks/${id}`)
      .set('Authorization', `Bearer ${token1}`);

    expect(getRes.status).toBe(404);
  });

  it('should prevent accessing another user\'s task', async () => {
    const createRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${token1}`)
      .send({
        title: 'User1 Task',
        description: 'Private task',
        project: project1Id,
      });

    const id = createRes.body.task._id;

    const res = await request(app)
      .get(`/api/tasks/${id}`)
      .set('Authorization', `Bearer ${token2}`);

    expect(res.status).toBe(403);
  });

  it('should prevent creating task in another user\'s project', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${token2}`)
      .send({
        title: 'Hacked Task',
        description: 'Should fail',
        project: project1Id,
      });

    expect(res.status).toBe(404);
  });

  it('should require authentication', async () => {
    const res = await request(app).get('/api/tasks');
    expect(res.status).toBe(401);
  });
});