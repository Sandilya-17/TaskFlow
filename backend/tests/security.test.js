const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const secret = process.env.JWT_SECRET;
describe('Security regression checks', () => {
  test('health does not expose Express header', async () => {
    const r = await request(app).get('/api/health');
    expect(r.status).toBe(200);
    expect(r.headers['x-powered-by']).toBeUndefined();
    expect(r.headers['x-content-type-options']).toBe('nosniff');
  });
  test.each(['invalid', jwt.sign({id:'invalid'}, secret), jwt.sign({id:'0123456789abcdef01234567'}, secret, {expiresIn:-1}), jwt.sign({id:'0123456789abcdef01234567'}, secret, {algorithm:'HS384'})])('rejects invalid bearer token %#', async token => {
    const r = await request(app).get('/api/projects').set('Authorization', `Bearer ${token}`);
    expect(r.status).toBe(401);
  });
  test('rejects malformed JSON without reflecting input', async () => {
    const r = await request(app).post('/api/auth/login').set('Content-Type','application/json').send('{"secret":');
    expect(r.status).toBe(400);
    expect(r.body.error).toBe('Invalid JSON');
  });
  test('rejects oversized JSON', async () => {
    const r = await request(app).post('/api/auth/login').send({email:'x'.repeat(110000)});
    expect(r.status).toBe(413);
  });
});
