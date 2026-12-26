const request = require('supertest');
const app = require('../src/app');

describe('Daymark API Foundation', () => {
  it('GET /api/health returns 200 with service status payload', async () => {
    const res = await request(app).get('/api/health');

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('app', 'daymark-api');
    expect(res.body.data.services).toHaveProperty('mongodb');
    expect(res.body.data.services).toHaveProperty('redis');
  });

  it('returns consistent 404 response for unknown routes', async () => {
    const res = await request(app).get('/api/does-not-exist');

    expect(res.statusCode).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/Route not found/i);
  });
});
