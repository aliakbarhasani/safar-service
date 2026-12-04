'use strict';

/**
 * auth.middleware.test.js - API Gateway (P11-1)
 *
 * Stateless verification test suite for `authenticate` middleware.
 */

const jwt = require('jsonwebtoken');
const { AuthService } = require('../../22-iam-service/application/AuthService');
const { authenticate } = require('../middlewares/auth.middleware');

describe('API Gateway - auth.middleware (P11-1)', () => {
  const authService = new AuthService({
    issuer: 'safar-iam',
    redis: { set: jest.fn().mockResolvedValue('OK') },
  });

  function runMiddlewareWith(middleware, req) {
    return new Promise((resolve) => {
      const res = {
        statusCode: null,
        body: null,
        status(code) { this.statusCode = code; return this; },
        json(obj) { this.body = obj; resolve({ statusCode: this.statusCode, body: this.body, nextCalled: false }); return this; },
      };
      let nextCalled = false;
      middleware(req, res, () => {
        nextCalled = true;
        resolve({ statusCode: res.statusCode, body: res.body, nextCalled });
      });
    });
  }

  test('valid RS256 token -> sets req.user and calls next()', async () => {
    const { accessToken } = await authService.login('user-42', 'passenger');
    const req = { headers: { authorization: `Bearer ${accessToken}` } };
    const { statusCode, nextCalled } = await runMiddlewareWith(authenticate, req);
    expect(nextCalled).toBe(true);
    expect(statusCode).toBeNull();
    expect(req.user).toBeDefined();
    expect(req.user.userId).toBe('user-42');
    expect(req.user.role).toBe('passenger');
    expect(req.user.id).toBe('user-42');
  });

  test('missing Authorization header -> 401', async () => {
    const req = { headers: {} };
    const { statusCode, nextCalled } = await runMiddlewareWith(authenticate, req);
    expect(statusCode).toBe(401);
    expect(nextCalled).toBe(false);
  });

  test('tampered token -> 401', async () => {
    const { accessToken } = await authService.login('user-42', 'passenger');
    const tampered = accessToken.slice(0, -3) + 'abc';
    const req = { headers: { authorization: `Bearer ${tampered}` } };
    const { statusCode, nextCalled } = await runMiddlewareWith(authenticate, req);
    expect(statusCode).toBe(401);
    expect(nextCalled).toBe(false);
  });

  test('token signed with wrong algorithm (HS256) -> 401', async () => {
    const hs256Token = jwt.sign(
      { sub: 'user-42', role: 'passenger' },
      'safara-wrong-secret',
      { algorithm: 'HS256', expiresIn: 600 }
    );
    const req = { headers: { authorization: `Bearer ${hs256Token}` } };
    const { statusCode, nextCalled } = await runMiddlewareWith(authenticate, req);
    expect(statusCode).toBe(401);
    expect(nextCalled).toBe(false);
  });
});
