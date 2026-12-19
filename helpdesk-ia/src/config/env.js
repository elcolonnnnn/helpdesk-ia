require('dotenv').config();

const int = (v, d) => {
  const n = parseInt(v, 10);
  return Number.isNaN(n) ? d : n;
};

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: int(process.env.PORT, 3000),
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1h',
  bcryptCost: int(process.env.BCRYPT_COST, 12),
  databaseUrl: process.env.DATABASE_URL || null,
  dbStorage: process.env.DB_STORAGE || './data/dev.sqlite',
  corsOrigins: (process.env.CORS_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean),
  loginRateMax: int(process.env.LOGIN_RATE_MAX, 10),
  aiRateMax: int(process.env.AI_RATE_MAX, 20),
  anthropicApiKey: process.env.ANTHROPIC_API_KEY || null,
  anthropicModel: process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5',
  aiTimeoutMs: int(process.env.AI_TIMEOUT_MS, 15000),
};

// Falla rápido si el secreto JWT falta o es débil: evita arrancar con una configuración insegura.
if (!env.jwtSecret || env.jwtSecret.length < 32) {
  throw new Error('JWT_SECRET es obligatorio y debe tener al menos 32 caracteres. Revisa tu archivo .env (ver .env.example).');
}

module.exports = env;
