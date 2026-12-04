'use strict';

/**
 * ValidatePromoUseCase.test.js - Promo Service (P10-2)
 *
 * اعتبارسنجی الگوی قفل توزیع‌شده (Distributed Lock) در اعتبارسنجی کد تخفیف:
 * - تست همزانی: دو درخواست همزمان برای یک کاربر/کد — اولین قفل را می‌گیرد،
 *   دومی با خطای CONCURRENT_REQUEST شکست می‌خورد.
 * - محاسبه تخفیف (Percentage + سقف max_discount_amount).
 * - اعتبارسنجی ورودی‌ها (کد موجود نباشد، منقضی، inactive و ...).
 */

const { ValidatePromoUseCase, PromoValidationError } = require('../application/ValidatePromoUseCase');

function makePromoCodeModel(overrides = {}) {
  const basePromo = {
    code: 'SAVE10',
    type: 'PERCENTAGE',
    value: 10,
    max_discount_amount: 5000,
    max_uses_per_user: 1,
    global_max_uses: 0,
    current_uses: 0,
    expires_at: new Date(Date.now() + 86400 * 1000).toISOString(),
    is_active: true,
  };
  return {
    findByCode: async () => Object.assign({}, basePromo, overrides),
    countUserUsages: async () => 0,
  };
}

/**
 * کلاینت Redis ماک‌شده با پشتیبانی SET NX EX true — شبیه‌سازی قفل توزیع‌شده.
 *
 * - `preHeld`  : کلیدها/کلیدِ قفلی که از قبل گرفته‌شده‌اند (شبیه‌سازی قفلِ در
 *                اختیار یک تراکنش/درخواستِ همزمانِ دیگر پیش از این فراخوانی).
 * - `delDelay` : تاخیر (ms) در آزادسازی قفل (DEL) برای شبیه‌سازی همزانی واقعی:
 *                تا پایان تاخیر، فراخوانی موازیِ همزمان قفل را «نمی‌بیند» و در
 *                نتیجه با CONCURRENT_REQUEST رد می‌شود.
 */
function makeMockRedis({ preHeld = null, delDelay = 0 } = {}) {
  const held = new Set();
  const redis = {
    held,
    set: async (key) => {
      if (held.has(key)) return null; // قفل از قبل گرفته شده (در اختیار دیگری)
      held.add(key);
      return 'OK';
    },
    del: async (key) => {
      if (delDelay > 0) await new Promise((resolve) => setTimeout(resolve, delDelay));
      held.delete(key);
      return 1;
    },
    eval: async (_script, _keyCount, key) => {
      held.delete(key);
      return 1;
    },
  };
  if (preHeld) {
    if (Array.isArray(preHeld)) preHeld.forEach((k) => held.add(k));
    else held.add(preHeld);
  }
  return redis;
}

describe('21-promo-service - ValidatePromoUseCase (P10-2)', () => {
  test('ACEITA: percentage discount without exceeding max', async () => {
    const uc = new ValidatePromoUseCase({
      promoCodeModel: makePromoCodeModel({ max_discount_amount: null }),
      promoUsageModel: { countUserUsages: async () => 0 },
      redisClient: makeMockRedis(),
    });
    const r = await uc.execute({ code: 'SAVE10', userId: 'u1', fare: 100000 });
    expect(r.valid).toBe(true);
    expect(r.discountAmount).toBe(10000);
    expect(r.finalFare).toBe(90000);
  });

  test('ACEITA: discount capped by max_discount_amount', async () => {
    const uc = new ValidatePromoUseCase({
      promoCodeModel: makePromoCodeModel({ value: 50, max_discount_amount: 5000 }),
      promoUsageModel: { countUserUsages: async () => 0 },
      redisClient: makeMockRedis(),
    });
    const r = await uc.execute({ code: 'SAVE10', userId: 'u1', fare: 100000 });
    expect(r.discountAmount).toBe(5000);
  });

  test('CONCURRENCY: request rejected while lock already held by another request (same user/code)', async () => {
    const uc = new ValidatePromoUseCase({
      promoCodeModel: makePromoCodeModel(),
      promoUsageModel: { countUserUsages: async () => 0 },
      redisClient: makeMockRedis({ preHeld: 'lock:promo:SAVE10:user:u1' }),
    });
    await expect(uc.execute({ code: 'SAVE10', userId: 'u1', fare: 100000 })).rejects.toMatchObject({
      code: 'CONCURRENT_REQUEST',
    });
  });

  test('CONCURRENCY: exactly one of two simultaneous calls succeeds, other rejected', async () => {
    const uc = new ValidatePromoUseCase({
      promoCodeModel: makePromoCodeModel(),
      promoUsageModel: { countUserUsages: async () => 0 },
      redisClient: makeMockRedis({ delDelay: 60 }),
    });
    const results = await Promise.allSettled([
      uc.execute({ code: 'SAVE10', userId: 'u1', fare: 100000 }),
      uc.execute({ code: 'SAVE10', userId: 'u1', fare: 100000 }),
    ]);
    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r) => r.status === 'rejected');
    expect(fulfilled.length).toBe(1);
    expect(fulfilled[0].value.valid).toBe(true);
    expect(rejected.length).toBe(1);
    expect(rejected[0].reason && rejected[0].reason.code).toBe('CONCURRENT_REQUEST');
  });

  test('ERROR: missing code', async () => {
    const uc = new ValidatePromoUseCase({
      promoCodeModel: makePromoCodeModel(),
      promoUsageModel: { countUserUsages: async () => 0 },
      redisClient: makeMockRedis(),
    });
    await expect(uc.execute({ userId: 'u1', fare: 50000 })).rejects.toMatchObject({ code: 'MISSING_CODE' });
  });

  test('ERROR: code not found', async () => {
    const uc = new ValidatePromoUseCase({
      promoCodeModel: { findByCode: async () => null, countUserUsages: async () => 0 },
      promoUsageModel: { countUserUsages: async () => 0 },
      redisClient: makeMockRedis(),
    });
    await expect(uc.execute({ code: 'NOPE', userId: 'u1', fare: 50000 })).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  test('ERROR: expired promo', async () => {
    const uc = new ValidatePromoUseCase({
      promoCodeModel: makePromoCodeModel({ expires_at: new Date(Date.now() - 1000).toISOString() }),
      promoUsageModel: { countUserUsages: async () => 0 },
      redisClient: makeMockRedis(),
    });
    await expect(uc.execute({ code: 'SAVE10', userId: 'u1', fare: 50000 })).rejects.toMatchObject({ code: 'EXPIRED' });
  });

  test('ERROR: inactive promo', async () => {
    const uc = new ValidatePromoUseCase({
      promoCodeModel: makePromoCodeModel({ is_active: false }),
      promoUsageModel: { countUserUsages: async () => 0 },
      redisClient: makeMockRedis(),
    });
    await expect(uc.execute({ code: 'SAVE10', userId: 'u1', fare: 50000 })).rejects.toMatchObject({ code: 'INACTIVE' });
  });

  test('ERROR: per-user limit reached', async () => {
    const uc = new ValidatePromoUseCase({
      promoCodeModel: makePromoCodeModel({ max_uses_per_user: 1 }),
      promoUsageModel: { countUserUsages: async () => 1 },
      redisClient: makeMockRedis(),
    });
    await expect(uc.execute({ code: 'SAVE10', userId: 'u1', fare: 50000 })).rejects.toMatchObject({ code: 'USER_LIMIT_REACHED' });
  });
});
