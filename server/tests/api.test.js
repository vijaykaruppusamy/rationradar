const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { buildStockMap, countAvailableItems } = require('../utils/constants');
const { protect, authorize } = require('../middleware/auth');

process.env.NODE_ENV = 'test';
process.env.MONGO_URI = '';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key';

const app = require('../server');

let server;
let baseUrl;

const request = (method, path, body = null, headers = {}) =>
  new Promise((resolve, reject) => {
    const url = new URL(path, baseUrl);
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request(
      url,
      {
        method,
        headers: {
          ...(payload ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } : {}),
          ...headers,
        },
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, json: JSON.parse(data), headers: res.headers });
          } catch {
            resolve({ status: res.statusCode, text: data, headers: res.headers });
          }
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });

describe('RationRadar Backend Core Tests', () => {
  before((_, done) => {
    server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      done();
    });
  });

  after((_, done) => {
    server.close(done);
  });

  it('buildStockMap normalizes all 5 staple items with safe defaults', () => {
    const map = buildStockMap([
      { item: 'rice', status: 'available', quantity: 250, updatedAt: '2026-12-12T00:00:00.000Z' },
      { item: 'sugar', status: 'low', quantity: 10, updatedAt: '2026-12-12T00:00:00.000Z' },
    ]);

    assert.equal(Object.keys(map).length, 5);
    assert.equal(map.rice.status, 'available');
    assert.equal(map.rice.quantity, 250);
    assert.equal(map.sugar.status, 'low');
    assert.equal(map.dal.status, 'out');
    assert.equal(map.dal.quantity, null);
    assert.equal(countAvailableItems(map), 1);
  });

  it('GET / returns API running message', async () => {
    const res = await request('GET', '/');
    assert.equal(res.status, 200);
    assert.equal(res.json.message, 'RationRadar API running');
  });

  it('GET /health returns ok and status fields', async () => {
    const res = await request('GET', '/health');
    assert.equal(res.status, 200);
    assert.equal(res.json.ok, true);
    assert.equal(res.json.status, 'healthy');
  });

  it('returns JSON 404 for unknown routes', async () => {
    const res = await request('GET', '/unknown-route');
    assert.equal(res.status, 404);
    assert.equal(res.json.message, 'Route not found');
  });

  it('handles invalid JSON payload with 400 JSON error', async () => {
    const url = new URL('/api/auth/login', baseUrl);
    const res = await new Promise((resolve, reject) => {
      const req = http.request(
        url,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        },
        (r) => {
          let data = '';
          r.on('data', (c) => (data += c));
          r.on('end', () => resolve({ status: r.statusCode, json: JSON.parse(data) }));
        }
      );
      req.on('error', reject);
      req.write('{invalid json');
      req.end();
    });
    assert.equal(res.status, 400);
    assert.equal(res.json.message, 'Invalid JSON request body');
  });

  it('protect rejects missing Bearer token with 401', async () => {
    let statusCode = 0;
    let body = null;
    const req = { headers: {} };
    const res = {
      status(code) {
        statusCode = code;
        return this;
      },
      json(data) {
        body = data;
      },
    };
    let nextCalled = false;
    await protect(req, res, () => {
      nextCalled = true;
    });
    assert.equal(nextCalled, false);
    assert.equal(statusCode, 401);
    assert.equal(body.message, 'Not authorized, no token');
  });

  it('authorize blocks disallowed roles with 403 and permits matching role', () => {
    let statusCode = 0;
    let nextCalled = false;
    const mw = authorize('admin');

    mw(
      { user: { role: 'customer' } },
      {
        status(code) {
          statusCode = code;
          return this;
        },
        json() {},
      },
      () => {
        nextCalled = true;
      }
    );
    assert.equal(nextCalled, false);
    assert.equal(statusCode, 403);

    mw(
      { user: { role: 'admin' } },
      { status: () => ({ json: () => {} }) },
      () => {
        nextCalled = true;
      }
    );
    assert.equal(nextCalled, true);
  });
});
