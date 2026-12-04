'use strict';
const { DynamicConfigStore } = require('../../13-config-system/infrastructure/DynamicConfigStore');
const { ConfigController } = require('../controllers/ConfigController');

function createMockRedis(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    async get(k) { return store.has(k) ? store.get(k) : null; },
    async set(k, v) { store.set(k, v); return 'OK'; },
    _get(k) { return store.has(k) ? store.get(k) : null; },
  };
}

describe('20-admin-service - Dynamic Config & Controller', () => {
  describe('DynamicConfigStore', () => {
    test('getConfig from Redis', async () => {
      const r = createMockRedis({ 'app_config:trip.baseFare': '20000' });
      const s = new DynamicConfigStore({ redisClient: r });
      expect(await s.getConfig('trip.baseFare')).toBe(20000);
    });

    test('getConfig fallback to defaults', async () => {
      const r = createMockRedis();
      const s = new DynamicConfigStore({ redisClient: r, defaults: { 'trip.baseFare': 15000 } });
      expect(await s.getConfig('trip.baseFare')).toBe(15000);
    });

    test('getConfig returns null if nowhere', async () => {
      const s = new DynamicConfigStore({});
      expect(await s.getConfig('x.y')).toBeNull();
    });

    test('setConfig writes JSON to Redis', async () => {
      const r = createMockRedis();
      const s = new DynamicConfigStore({ redisClient: r });
      await s.setConfig('trip.baseFare', 25000);
      expect(r._get('app_config:trip.baseFare')).toBe('25000');
    });

    test('local cache avoids 2nd Redis call', async () => {
      let calls = 0;
      const r = createMockRedis({ 'app_config:trip.perKmRate': '3000' });
      const orig = r.get.bind(r);
      r.get = async (k) => { calls++; return orig(k); };
      const s = new DynamicConfigStore({ redisClient: r });
      await s.getConfig('trip.perKmRate');
      await s.getConfig('trip.perKmRate');
      expect(calls).toBe(1);
    });

    test('cache expires after TTL', async () => {
      const r = createMockRedis({ 'app_config:k': '42' });
      const s = new DynamicConfigStore({ redisClient: r, cacheTtlSeconds: 0 });
      await s.getConfig('k');
      expect(s._getLocal('k')).toBeUndefined();
    });

    test('getMultiple returns all keys', async () => {
      const r = createMockRedis({ 'app_config:a': '1', 'app_config:b': '2' });
      const s = new DynamicConfigStore({ redisClient: r });
      const res = await s.getMultiple(['a', 'b']);
      expect(res.a).toBe(1);
      expect(res.b).toBe(2);
    });

    test('Redis error falls back to default', async () => {
      const r = { get: async () => { throw new Error('fail'); }, set: async () => { throw new Error('fail'); } };
      const s = new DynamicConfigStore({ redisClient: r, defaults: { 'trip.baseFare': 10000 } });
      expect(await s.getConfig('trip.baseFare')).toBe(10000);
    });
  });

  describe('ConfigController', () => {
    test('getAll returns success JSON', async () => {
      const r = createMockRedis({ 'app_config:trip.baseFare': '15000' });
      const s = new DynamicConfigStore({ redisClient: r });
      const c = new ConfigController({ configStore: s, editableKeys: ['trip.baseFare'] });
      let d = null;
      await c.getAll({}, { json: (v) => { d = v; } });
      expect(d).toBeDefined();
      expect(d.success).toBe(true);
      expect(d.data.trip.baseFare).toBe(15000);
    });

    test('getOne 404 for missing', async () => {
      const s = new DynamicConfigStore({ redisClient: createMockRedis() });
      const c = new ConfigController({ configStore: s });
      let st = null, b = null;
      await c.getOne({ params: { key: 'missing' } }, { json: (v) => { b = v; }, status: (v) => { st = v; return { json: (v2) => { b = v2; } }; } });
      expect(st).toBe(404);
    });

    test('update rejects non-editable', async () => {
      const s = new DynamicConfigStore({ redisClient: createMockRedis() });
      const c = new ConfigController({ configStore: s, editableKeys: ['trip.baseFare'] });
      let st = null, b = null;
      await c.update({ body: { 'secret.k': 1 } }, { json: (v) => { b = v; }, status: (v) => { st = v; return { json: (v2) => { b = v2; } }; } });
      expect(st).toBe(400);
    });

    test('update succeeds for editable', async () => {
      const r = createMockRedis();
      const s = new DynamicConfigStore({ redisClient: r });
      const c = new ConfigController({ configStore: s, editableKeys: ['trip.baseFare'] });
      let b = null;
      await c.update({ body: { 'trip.baseFare': 30000 } }, { json: (v) => { b = v; } });
      expect(b).toBeDefined();
      expect(b.success).toBe(true);
      expect(b.data['trip.baseFare']).toBe(30000);
    });
  });
});

