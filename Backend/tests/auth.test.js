const request = require('supertest');
const {
  initTestSchema,
  clearTestDatabase,
  closeTestDatabase,
} = require('./setup');
const app = require('../src/app');

describe('Authentication API', () => {
  beforeAll(async () => {
    await initTestSchema();
  });

  beforeEach(async () => {
    await clearTestDatabase();
  });

  afterAll(async () => {
    await closeTestDatabase();
  });

  const sampleUser = {
    name: 'NovaMart User 101',
    email: 'user101@novamart.example',
    password: 'Password123!',
  };

  test('1. Successful user registration', async () => {
    const res = await request(app).post('/api/auth/register').send(sampleUser);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe('User registered successfully');
    expect(res.body.data.user).toHaveProperty('id');
    expect(res.body.data.user.email).toBe(sampleUser.email);
    expect(res.body.data.user.name).toBe(sampleUser.name);
    expect(res.body.data.user).not.toHaveProperty('password_hash');
    expect(res.body.data.user).not.toHaveProperty('password');
  });

  test('2. Duplicate email registration returns 409', async () => {
    await request(app).post('/api/auth/register').send(sampleUser);

    const res = await request(app).post('/api/auth/register').send(sampleUser);

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('EMAIL_ALREADY_EXISTS');
  });

  test('3. Successful login returns JWT and user profile', async () => {
    await request(app).post('/api/auth/register').send(sampleUser);

    const res = await request(app).post('/api/auth/login').send({
      email: sampleUser.email,
      password: sampleUser.password,
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe('Login successful');
    expect(res.body.data).toHaveProperty('token');
    expect(typeof res.body.data.token).toBe('string');
    expect(res.body.data.user.email).toBe(sampleUser.email);
  });

  test('4. Incorrect password returns 401', async () => {
    await request(app).post('/api/auth/register').send(sampleUser);

    const res = await request(app).post('/api/auth/login').send({
      email: sampleUser.email,
      password: 'WrongPassword123!',
    });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  test('5. Missing authentication token returns 401 on protected route', async () => {
    const res = await request(app).get('/api/receipts');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('AUTH_TOKEN_MISSING');
  });

  test('6. Invalid JWT returns 401 on protected route', async () => {
    const res = await request(app)
      .get('/api/receipts')
      .set('Authorization', 'Bearer invalid.jwt.token');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('AUTH_TOKEN_INVALID');
  });
});

