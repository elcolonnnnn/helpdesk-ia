// Variables de entorno SOLO para pruebas (valores ficticios, base de datos en memoria).
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'valor-ficticio-solo-para-pruebas-0123456789abcdef';
process.env.DATABASE_URL = '';
process.env.DB_STORAGE = ':memory:';
process.env.BCRYPT_COST = '4';
process.env.LOGIN_RATE_MAX = '1000';
process.env.AI_RATE_MAX = '1000';
process.env.ANTHROPIC_API_KEY = '';
