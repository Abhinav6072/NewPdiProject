const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'test_access_secret_12345';
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'test_refresh_secret_12345';

const { computeInspectionMetrics } = require('../utils/scoring');
const { generateAccessToken, generateRefreshToken, hashToken, resolveRoleName } = require('../utils/token');
const { authenticate, authorize } = require('../middleware/auth');
const { buildWhatsAppBookingUrl } = require('../utils/whatsapp');
const { computeCouponDiscount } = require('../routes/coupons');
const { createApp } = require('../server');

test('computeInspectionMetrics calculates exact progress, score, condition, and categoryScores', () => {
  const results = [
    { categoryName: 'Exterior', title: 'Panel gaps', status: 'Pass' },
    { categoryName: 'Exterior', title: 'Glass', status: 'Minor Issue' },
    { categoryName: 'Engine', title: 'Oil leak', status: 'Major Issue' },
    { categoryName: 'Documents', title: 'VIN match', status: 'Pending' },
  ];

  const metrics = computeInspectionMetrics(results);
  assert.equal(metrics.progressPercent, 75);
  // (100 + 60 + 15) / 300 = 58.33 -> 58
  assert.equal(metrics.overallScore, 58);
  assert.equal(metrics.overallCondition, 'Fair');
  assert.equal(metrics.categoryScores.length, 3);
});

test('token utilities embed role name and email and hash refresh tokens consistently', () => {
  const mockUser = {
    _id: '650000000000000000000001',
    name: 'Test Admin',
    email: 'admin@test.local',
    role: { name: 'Admin' },
  };
  assert.equal(resolveRoleName(mockUser.role), 'Admin');
  const access = generateAccessToken(mockUser);
  assert.ok(typeof access === 'string' && access.split('.').length === 3);

  const refresh = generateRefreshToken();
  assert.ok(refresh.length >= 32);
  assert.equal(hashToken(refresh), hashToken(refresh));
});

test('authorize middleware enforces role-based access control', () => {
  const guard = authorize('Admin');
  let statusCode = null;
  let body = null;
  let nextCalled = false;

  const mockRes = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(payload) {
      body = payload;
      return this;
    },
  };

  guard({ user: { id: '1', role: 'Customer' } }, mockRes, () => { nextCalled = true; });
  assert.equal(statusCode, 403);
  assert.equal(nextCalled, false);
  assert.match(body.message, /Forbidden/);

  nextCalled = false;
  guard({ user: { id: '2', role: 'Admin' } }, mockRes, () => { nextCalled = true; });
  assert.equal(nextCalled, true);
});

test('authenticate middleware rejects missing token and accepts valid Bearer JWT', () => {
  const mockUser = {
    _id: '650000000000000000000002',
    name: 'Inspector One',
    email: 'insp@test.local',
    role: { name: 'Inspector' },
  };
  const token = generateAccessToken(mockUser);

  let statusCode = null;
  const mockRes = {
    status(c) { statusCode = c; return this; },
    json() { return this; },
  };

  let nextCalled = false;
  authenticate({ cookies: {}, headers: {} }, mockRes, () => { nextCalled = true; });
  assert.equal(statusCode, 401);
  assert.equal(nextCalled, false);

  const reqWithHeader = { cookies: {}, headers: { authorization: `Bearer ${token}` } };
  authenticate(reqWithHeader, mockRes, () => { nextCalled = true; });
  assert.equal(nextCalled, true);
  assert.equal(reqWithHeader.user.role, 'Inspector');
  assert.equal(reqWithHeader.user.email, 'insp@test.local');
});

test('Express app health endpoint and protected admin endpoint return expected status codes', async () => {
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const healthRes = await fetch(`http://127.0.0.1:${port}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = await healthRes.json();
    assert.equal(healthJson.status, 'ok');

    const adminRes = await fetch(`http://127.0.0.1:${port}/api/admin/overview`);
    assert.equal(adminRes.status, 401);

    const customerToken = generateAccessToken({
      _id: '650000000000000000000003',
      name: 'Customer',
      email: 'cust@test.local',
      role: { name: 'Customer' },
    });
    const forbiddenRes = await fetch(`http://127.0.0.1:${port}/api/admin/overview`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    assert.equal(forbiddenRes.status, 403);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('buildWhatsAppBookingUrl generates encoded wa.me link with booking details', () => {
  const url = buildWhatsAppBookingUrl('+91 98765-43210', {
    bookingId: 'BK_TEST123',
    package: 'New Car PDI',
    amount: 1999,
    paymentStatus: 'Unpaid',
    customer: { name: 'Abhinav', phone: '9876543210', email: 'a@b.com' },
    vehicle: { brand: 'Hyundai', model: 'Creta', year: 2025 },
    location: 'Delhi NCR',
    preferredDate: '2026-12-05',
    preferredTime: '10:00 AM - 12:00 PM',
  }, 'PDI 360 points');

  assert.ok(url.startsWith('https://wa.me/919876543210?text='));
  const decoded = decodeURIComponent(url.split('?text=')[1]);
  assert.match(decoded, /BK_TEST123/);
  assert.match(decoded, /Hyundai Creta/);
});

test('computeCouponDiscount calculates flat and percentage discounts accurately', () => {
  const flat = computeCouponDiscount({ isActive: true, discountType: 'flat', discountValue: 300, minOrderAmount: 1000, usageLimit: 0, usedCount: 0 }, 1999);
  assert.equal(flat.valid, true);
  assert.equal(flat.discountAmount, 300);
  assert.equal(flat.finalAmount, 1699);

  const pct = computeCouponDiscount({ isActive: true, discountType: 'percent', discountValue: 20, maxDiscount: 350, minOrderAmount: 0, usageLimit: 0, usedCount: 0 }, 2499);
  assert.equal(pct.valid, true);
  assert.equal(pct.discountAmount, 350);
  assert.equal(pct.finalAmount, 2149);
});
