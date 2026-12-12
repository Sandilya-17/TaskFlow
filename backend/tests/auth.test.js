const request = require('supertest');
const { connectDB, disconnectDB, clearCollections } = require('./setup');

let app;
let token;
let user;

describe('Auth API', () => {
  beforeAll(async () => {
    await connectDB();
    app = require('../src/app');
  });

  afterAll(async () => {
    await disconnectDB();
  });

  beforeEach(async () => {
    await clearCollections();
  });

  it('health check should return ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('should register a new user', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        username: 'testuser',
        email: 'test@example.com',
        password: 'password123',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.username).toBe('testuser');
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(res.body.user.password).toBeUndefined();
  });

  it('should reject duplicate email', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({
        username: 'user1',
        email: 'dup@example.com',
        password: 'password123',
      });

    const res = await request(app)
      .post('/api/auth/register')
      .send({
        username: 'user2',
        email: 'dup@example.com',
        password: 'password123',
      });

    expect(res.status).toBe(409);
  });

  it('should login with correct credentials', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({
        username: 'loginuser',
        email: 'login@example.com',
        password: 'securepass123',
      });

    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'login@example.com',
        password: 'securepass123',
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeDefined();
  });

  it('should reject invalid credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'nonexistent@example.com',
        password: 'wrongpassword',
      });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid credentials');
  });

  it('should reject invalid registration data', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        username: 'ab', // too short
        email: 'invalidemail',
        password: '123', // too short
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});