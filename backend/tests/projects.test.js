const request = require('supertest');
const { connectDB, disconnectDB, clearCollections } = require('./setup');

let app;
let token1, token2;
let user1, user2;
let projectId;

describe('Projects API', () => {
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
        username: 'user1',
        email: 'user1@example.com',
        password: 'password123',
      });
    token1 = res1.body.token;
    user1 = res1.body.user;

    const res2 = await request(app)
      .post('/api/auth/register')
      .send({
        username: 'user2',
        email: 'user2@example.com',
        password: 'password123',
      });
    token2 = res2.body.token;
    user2 = res2.body.user;
  });

  it('should create a project', async () => {
    const res = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${token1}`)
      .send({
        name: 'My Project',
        description: 'Test project',
      });

    expect(res.status).toBe(201);
    expect(res.body.project.name).toBe('My Project');
    projectId = res.body.project.id;
  });

  it('should get all projects', async () => {
    await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${token1}`)
      .send({ name: 'Project 1', description: 'Desc 1' });

    await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${token1}`)
      .send({ name: 'Project 2', description: 'Desc 2' });

    const res = await request(app)
      .get('/api/projects')
      .set('Authorization', `Bearer ${token1}`);

    expect(res.status).toBe(200);
    expect(res.body.projects).toHaveLength(2);
  });

  it('should get a specific project', async () => {
    const createRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${token1}`)
      .send({ name: 'Test Proj', description: 'For get test' });

    const id = createRes.body.project.id;

    const res = await request(app)
      .get(`/api/projects/${id}`)
      .set('Authorization', `Bearer ${token1}`);

    expect(res.status).toBe(200);
    expect(res.body.project._id).toBe(id);
  });

  it('should update a project', async () => {
    const createRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${token1}`)
      .send({ name: 'Original', description: 'Original desc' });

    const id = createRes.body.project.id;

    const res = await request(app)
      .put(`/api/projects/${id}`)
      .set('Authorization', `Bearer ${token1}`)
      .send({ name: 'Updated', description: 'Updated desc' });

    expect(res.status).toBe(200);
    expect(res.body.project.name).toBe('Updated');
    expect(res.body.project.description).toBe('Updated desc');
  });

  it('should delete a project', async () => {
    const createRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${token1}`)
      .send({ name: 'To Delete', description: 'Will be deleted' });

    const id = createRes.body.project.id;

    const res = await request(app)
      .delete(`/api/projects/${id}`)
      .set('Authorization', `Bearer ${token1}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const getRes = await request(app)
      .get(`/api/projects/${id}`)
      .set('Authorization', `Bearer ${token1}`);

    expect(getRes.status).toBe(404);
  });

  it('should prevent accessing another user\'s project for update', async () => {
    const createRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${token1}`)
      .send({ name: 'User1 Project', description: 'Private' });

    const id = createRes.body.project.id;

    const res = await request(app)
      .put(`/api/projects/${id}`)
      .set('Authorization', `Bearer ${token2}`)
      .send({ name: 'Hacked', description: 'Should fail' });

    expect(res.status).toBe(403);
  });

  it('should prevent deleting another user\'s project', async () => {
    const createRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${token1}`)
      .send({ name: 'User1 Proj', description: 'Private' });

    const id = createRes.body.project.id;

    const res = await request(app)
      .delete(`/api/projects/${id}`)
      .set('Authorization', `Bearer ${token2}`);

    expect(res.status).toBe(403);
  });

  it('should require authentication', async () => {
    const res = await request(app).get('/api/projects');
    expect(res.status).toBe(401);
  });
});