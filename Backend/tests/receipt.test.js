const request = require('supertest');
const {
  initTestSchema,
  clearTestDatabase,
  clearReceiptsTable,
  closeTestDatabase,
} = require('./setup');
const app = require('../src/app');

describe('Receipt API & Ownership Validation', () => {
  let user101Token;
  let user101Id;
  let user102Token;
  let user102Id;

  const user101Payload = {
    name: 'USER-101',
    email: 'user101@novamart.example',
    password: 'Password123!',
  };

  const user102Payload = {
    name: 'USER-102',
    email: 'user102@novamart.example',
    password: 'Password123!',
  };

  const sampleReceipt = {
    receipt_reference: 'REC-1001',
    merchant: 'NovaMart',
    amount: 2500,
    currency: 'INR',
    purchase_date: '2026-12-10',
  };

  const registerAndLogin = async (userPayload) => {
    await request(app).post('/api/auth/register').send(userPayload);
    const loginRes = await request(app).post('/api/auth/login').send({
      email: userPayload.email,
      password: userPayload.password,
    });
    return {
      token: loginRes.body.data.token,
      userId: loginRes.body.data.user.id,
    };
  };

  beforeAll(async () => {
    await initTestSchema();
    await clearTestDatabase();
    const u1 = await registerAndLogin(user101Payload);
    user101Token = u1.token;
    user101Id = u1.userId;

    const u2 = await registerAndLogin(user102Payload);
    user102Token = u2.token;
    user102Id = u2.userId;
  });

  beforeEach(async () => {
    await clearReceiptsTable();
  });

  afterAll(async () => {
    await closeTestDatabase();
  });

  describe('Receipt Operations', () => {
    test('1. Successful receipt creation', async () => {
      const res = await request(app)
        .post('/api/receipts')
        .set('Authorization', `Bearer ${user101Token}`)
        .send(sampleReceipt);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toBe('Receipt created successfully');
      expect(res.body.data).toHaveProperty('id');
      expect(res.body.data.receipt_reference).toBe('REC-1001');
      expect(res.body.data.merchant).toBe('NovaMart');
      expect(Number(res.body.data.amount)).toBe(2500);
      expect(res.body.data.currency).toBe('INR');
      expect(res.body.data.user_id).toBe(user101Id);
    });

    test('2. Receipt retrieval by ID', async () => {
      const createRes = await request(app)
        .post('/api/receipts')
        .set('Authorization', `Bearer ${user101Token}`)
        .send(sampleReceipt);

      const receiptId = createRes.body.data.id;

      const res = await request(app)
        .get(`/api/receipts/${receiptId}`)
        .set('Authorization', `Bearer ${user101Token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBe(receiptId);
      expect(res.body.data.receipt_reference).toBe('REC-1001');
    });

    test('3. Retrieving all owned receipts', async () => {
      await request(app)
        .post('/api/receipts')
        .set('Authorization', `Bearer ${user101Token}`)
        .send(sampleReceipt);

      await request(app)
        .post('/api/receipts')
        .set('Authorization', `Bearer ${user102Token}`)
        .send({
          ...sampleReceipt,
          receipt_reference: 'REC-1002',
          merchant: 'CloudBazaar',
        });

      const res = await request(app)
        .get('/api/receipts')
        .set('Authorization', `Bearer ${user101Token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].receipt_reference).toBe('REC-1001');
      expect(res.body.data[0].user_id).toBe(user101Id);
    });

    test('4. Updating receipt metadata', async () => {
      const createRes = await request(app)
        .post('/api/receipts')
        .set('Authorization', `Bearer ${user101Token}`)
        .send(sampleReceipt);

      const receiptId = createRes.body.data.id;

      const res = await request(app)
        .patch(`/api/receipts/${receiptId}`)
        .set('Authorization', `Bearer ${user101Token}`)
        .send({
          merchant: 'NovaMart Express',
          amount: 3200.5,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toBe('Receipt updated successfully');
      expect(res.body.data.merchant).toBe('NovaMart Express');
      expect(Number(res.body.data.amount)).toBe(3200.5);
    });

    test('5. Deleting a receipt', async () => {
      const createRes = await request(app)
        .post('/api/receipts')
        .set('Authorization', `Bearer ${user101Token}`)
        .send(sampleReceipt);

      const receiptId = createRes.body.data.id;

      const deleteRes = await request(app)
        .delete(`/api/receipts/${receiptId}`)
        .set('Authorization', `Bearer ${user101Token}`);

      expect(deleteRes.status).toBe(200);
      expect(deleteRes.body.success).toBe(true);
      expect(deleteRes.body.message).toBe('Receipt deleted successfully');

      const getRes = await request(app)
        .get(`/api/receipts/${receiptId}`)
        .set('Authorization', `Bearer ${user101Token}`);

      expect(getRes.status).toBe(404);
      expect(getRes.body.error.code).toBe('RECEIPT_NOT_FOUND');
    });

    test('6. Invalid request body returns 400', async () => {
      const res = await request(app)
        .post('/api/receipts')
        .set('Authorization', `Bearer ${user101Token}`)
        .send({
          receipt_reference: 'REC-1001',
          merchant: 'NovaMart',
          amount: -100,
          currency: 'inr',
          purchase_date: '2026-02-30',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(Array.isArray(res.body.error.details)).toBe(true);
    });

    test('7. Missing receipt returns 404', async () => {
      const missingId = '00000000-0000-4000-8000-000000000000';
      const res = await request(app)
        .get(`/api/receipts/${missingId}`)
        .set('Authorization', `Bearer ${user101Token}`);

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('RECEIPT_NOT_FOUND');
    });

    test('8. Duplicate receipt reference for same user returns 409', async () => {
      await request(app)
        .post('/api/receipts')
        .set('Authorization', `Bearer ${user101Token}`)
        .send(sampleReceipt);

      const res = await request(app)
        .post('/api/receipts')
        .set('Authorization', `Bearer ${user101Token}`)
        .send(sampleReceipt);

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('DUPLICATE_RECEIPT_REFERENCE');
    });

    test('9. Invalid receipt ID format returns 400', async () => {
      const res = await request(app)
        .get('/api/receipts/not-a-valid-uuid')
        .set('Authorization', `Bearer ${user101Token}`);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('Ownership Checks', () => {
    let user101ReceiptId;

    beforeEach(async () => {
      const createRes = await request(app)
        .post('/api/receipts')
        .set('Authorization', `Bearer ${user101Token}`)
        .send(sampleReceipt);
      user101ReceiptId = createRes.body.data.id;
    });

    test('1. USER-101 can access their own receipt', async () => {
      const res = await request(app)
        .get(`/api/receipts/${user101ReceiptId}`)
        .set('Authorization', `Bearer ${user101Token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBe(user101ReceiptId);
    });

    test("2. USER-102 cannot access USER-101's receipt", async () => {
      const res = await request(app)
        .get(`/api/receipts/${user101ReceiptId}`)
        .set('Authorization', `Bearer ${user102Token}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('ACCESS_DENIED');
    });

    test("3. USER-102 cannot update USER-101's receipt", async () => {
      const res = await request(app)
        .patch(`/api/receipts/${user101ReceiptId}`)
        .set('Authorization', `Bearer ${user102Token}`)
        .send({ amount: 9999 });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('ACCESS_DENIED');
    });

    test("4. USER-102 cannot delete USER-101's receipt", async () => {
      const res = await request(app)
        .delete(`/api/receipts/${user101ReceiptId}`)
        .set('Authorization', `Bearer ${user102Token}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('ACCESS_DENIED');
    });

    test('5. Cannot manipulate ownership through request body parameters', async () => {
      const createWithSpoofedOwner = await request(app)
        .post('/api/receipts')
        .set('Authorization', `Bearer ${user102Token}`)
        .send({
          ...sampleReceipt,
          receipt_reference: 'REC-SPOOF-1',
          user_id: user101Id,
        });

      expect(createWithSpoofedOwner.status).toBe(400);
      expect(createWithSpoofedOwner.body.success).toBe(false);
      expect(createWithSpoofedOwner.body.error.code).toBe('VALIDATION_ERROR');

      const patchWithSpoofedOwner = await request(app)
        .patch(`/api/receipts/${user101ReceiptId}`)
        .set('Authorization', `Bearer ${user101Token}`)
        .send({
          user_id: user102Id,
        });

      expect(patchWithSpoofedOwner.status).toBe(400);
      expect(patchWithSpoofedOwner.body.success).toBe(false);
      expect(patchWithSpoofedOwner.body.error.code).toBe('VALIDATION_ERROR');
    });
  });
});

