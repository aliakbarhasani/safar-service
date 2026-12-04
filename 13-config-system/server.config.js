const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

// ── (P0 امنیتی) کلید عمومی RS256 — اجباری و Fail-Fast ────────────────────────
// SECURITY: هیچ سکرت متقارن/متنی و هیچ مقدار پیش‌فرضی برای JWT وجود ندارد.
// تنها الگوریتم پذیرفته‌شده RS256 است و کلید عمومی از فایل jwt_public.pem
// بارگذاری می‌شود. در صورت نبود/نامعتبر بودن کلید، سرویس بالا نمی‌آید.
const JWT_PUBLIC_KEY_PATH =
  process.env.JWT_PUBLIC_KEY_PATH || path.resolve(__dirname, '..', '33-infrastructure', 'keys', 'jwt_public.pem');

let jwtPublicKey;
try {
  jwtPublicKey = fs.readFileSync(JWT_PUBLIC_KEY_PATH, 'utf8');
  if (!jwtPublicKey.includes('-----BEGIN PUBLIC KEY-----')) {
    throw new Error('file content is not a PEM RSA public key');
  }
} catch (err) {
  throw new Error(
    `[config-system] FATAL: RS256 public key is required but could not be loaded from ` +
    `"${JWT_PUBLIC_KEY_PATH}" (${err.message}). ` +
    `Generate the key pair with 33-infrastructure/keys/generate-keys.js and restart the service.`
  );
}

const isProduction = process.env.NODE_ENV === 'production';
if (isProduction && (!process.env.PG_USER || !process.env.PG_PASSWORD)) {
  throw new Error('[config-system] FATAL: PG_USER and PG_PASSWORD are required in production');
}
if (isProduction && !process.env.CORS_ORIGIN) {
  throw new Error('[config-system] FATAL: CORS_ORIGIN is required in production');
}

const corsOrigin = process.env.CORS_ORIGIN || (isProduction ? null : '*');
if (isProduction && !corsOrigin) {
  throw new Error('[config-system] FATAL: CORS_ORIGIN is required in production');
}

function percentageEnv(name, fallback) {
  const raw = process.env[name];
  if (raw == null || String(raw).trim() === '') return fallback;
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 && value <= 100 ? value : fallback;
}

const config = {
  port: parseInt(process.env.PORT, 10) || 3000,
  env: process.env.NODE_ENV || 'development',
  db: {
    uri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/safar-service',
    options: {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    },
  },
  pg: {
    host: process.env.PG_HOST || '127.0.0.1',
    port: parseInt(process.env.PG_PORT, 10) || 5432,
    database: process.env.PG_DATABASE || 'safar_service',
    // (P0 امنيتي) Fallbacks ثابت 'postgres' صرفاً براي dev/test. در
    // production بايد envهای PG_USER/PG_PASSWORD صریحاً تنظيم شوند؛ در غير
    // اين سرور راه‌اندازي نمي‌شود (Fail-Fast) تا از ورود به حساب superuser
    // پيش‌فرض جلوگيري شود.
    user: process.env.PG_USER || (isProduction ? undefined : 'postgres'),
    password: process.env.PG_PASSWORD || (isProduction ? undefined : 'postgres'),
    max: parseInt(process.env.PG_POOL_MAX, 10) || 20,
    idleTimeoutMillis: parseInt(process.env.PG_IDLE_TIMEOUT, 10) || 30000,
    connectionTimeoutMillis: parseInt(process.env.PG_CONNECTION_TIMEOUT, 10) || 5000,
  },
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW, 10) || 60000,
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX, 10) || 100,
  },
  redis: {
    host: process.env.REDIS_HOST || '127.0.0.1',
    port: parseInt(process.env.REDIS_PORT, 10) || 6379,
    password: process.env.REDIS_PASSWORD || undefined,
    db: parseInt(process.env.REDIS_DB, 10) || 0,
  },
  api: {
    prefix: '/api/v1',
  },
  cors: {
    // The development web client runs on Next.js port 3001 while the API
    // gateway defaults to port 3000. Keep production explicit via CORS_ORIGIN.
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000,http://localhost:3001',
  },
  logging: {
    level: process.env.LOG_LEVEL || 'info',
  },
  jwt: {
    // SECURITY (P0): سکرت متقارن حذف شد. فقط RS256 با کلید عمومی معتبر پذیرفته می‌شود.
    algorithm: 'RS256',
    publicKey: jwtPublicKey,
    publicKeyPath: JWT_PUBLIC_KEY_PATH,
    expiration: process.env.JWT_EXPIRATION || '7d',
  },
  wallet: {
    currency: process.env.WALLET_CURRENCY || 'IRT',
    // حساب متعلق به پلتفرم که کمیسیون سفرها به آن واریز میشود (P5-1)
    platformUserId: process.env.WALLET_PLATFORM_USER_ID || 'system-platform',
    // سهم راننده از جریمه لغو سفر (درصد) — P7-1 (مابقی به پلتفرم)
    cancellationDriverShare: percentageEnv('CANCELLATION_DRIVER_SHARE', 80),
  },
  trip: {
    defaultCost: parseInt(process.env.TRIP_DEFAULT_COST, 10) || 50000,
    // مبلغ ورودی ثابت (base fare) محاسبه قیمت نهایی — P6-1
    baseFare: parseInt(process.env.TRIP_BASE_FARE, 10) || 15000,
    // نرخ سرانه هر کیلومتر برای محاسبه ساده کرایه نهایی (`EndTripUseCase`)
    perKmRate: parseFloat(process.env.TRIP_PER_KM_RATE) || 2000,
    commissionRates: {
      urban_taxi: percentageEnv('COMMISSION_URBAN_TAXI', 10),
      intercity_taxi: percentageEnv('COMMISSION_INTERCITY_TAXI', 7),
      freight: percentageEnv('COMMISSION_FREIGHT', 5),
      delivery: percentageEnv('COMMISSION_DELIVERY', 12),
      // کمیسیون عمومی/پیشفرض سیستم (۱۵٪ در صورت عدم ورود صریح)
      general: percentageEnv('COMMISSION_GENERAL', 15),
    },
  },
};

module.exports = config;
