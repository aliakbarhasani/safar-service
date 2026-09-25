'use strict';

/**
 * authorize.middleware.test.js - API Gateway (P11-2)
 *
 * ABAC / RBAC authorization middleware test suite.
 */

const { authorize } = require('../middlewares/authorize.middleware');
const { ROLES } = require('../../24-iam-service/domain/roles');

describe('API Gateway - authorize.middleware (P11-2)', () => {
  async function runMw(mw, user, resource = null) {
    const req = { user, params: {}, query: {}, body: {}, headers: {} };
    const res = {
      statusCode: null,
      body: null,
      status(code) { this.statusCode = code; return this; },
      json(obj) { this.body = obj; return this; },
    };
    let nextCalled = false;
    await mw(req, res, () => { nextCalled = true; });
    return { statusCode: res.statusCode, body: res.body, nextCalled, req };
  }

  test('403: user without required permission is denied', async () => {
    const mw = authorize('trip:read:own', () => ({ passengerId: 'u-other', driverId: null }));
    const { statusCode, nextCalled } = await runMw(mw, { id: 'fleet-1', role: ROLES.FLEET_MANAGER });
    expect(statusCode).toBe(403);
    expect(nextCalled).toBe(false);
  });

  test('403: user has permission but is NOT resource owner (ABAC)', async () => {
    const mw = authorize('trip:read:own', () => ({ passengerId: 'u-other', driverId: 'd-other' }));
    const { statusCode, nextCalled } = await runMw(mw, { id: 'u-1', role: ROLES.PASSENGER });
    expect(statusCode).toBe(403);
    expect(nextCalled).toBe(false);
  });

  test('200/next: resource owner (passenger) is allowed', async () => {
    const mw = authorize('trip:read:own', () => ({ passengerId: 'u-1', driverId: null }));
    const { statusCode, nextCalled } = await runMw(mw, { id: 'u-1', role: ROLES.PASSENGER });
    expect(nextCalled).toBe(true);
    expect(statusCode).toBeNull();
  });

  test('200/next: driver of the trip is allowed (ownership via driverId)', async () => {
    const mw = authorize('trip:read:own', () => ({ passengerId: 'u-x', driverId: 'd-7' }));
    const { statusCode, nextCalled } = await runMw(mw, { id: 'd-7', role: ROLES.DRIVER });
    expect(nextCalled).toBe(true);
    expect(statusCode).toBeNull();
  });

  test('200/next: SUPER_ADMIN bypasses ownership for any permission', async () => {
    const mw = authorize('trip:read:own', () => ({ passengerId: 'u-other', driverId: null }));
    const { statusCode, nextCalled } = await runMw(mw, { id: 'root', role: ROLES.SUPER_ADMIN });
    expect(nextCalled).toBe(true);
    expect(statusCode).toBeNull();
  });

  test('401: no authenticated user (no req.user)', async () => {
    const mw = authorize('trip:read:own', () => ({ passengerId: 'u-1', driverId: null }));
    const { statusCode, nextCalled } = await runMw(mw, null);
    expect(statusCode).toBe(401);
    expect(nextCalled).toBe(false);
  });
});
