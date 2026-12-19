// Crea las cuentas iniciales de agente y administrador usando variables de entorno (nunca contraseñas en el código).
const bcrypt = require('bcryptjs');
const env = require('./config/env');
const { sequelize, User } = require('./models');

const accounts = [
  { rol: 'admin', nombre: 'Administrador', email: process.env.SEED_ADMIN_EMAIL, password: process.env.SEED_ADMIN_PASSWORD },
  { rol: 'agente', nombre: 'Agente', email: process.env.SEED_AGENT_EMAIL, password: process.env.SEED_AGENT_PASSWORD },
];

(async () => {
  await sequelize.sync();
  for (const a of accounts) {
    if (!a.email || !a.password || a.password.length < 8) {
      console.log(`Omitido ${a.rol}: define SEED_${a.rol === 'admin' ? 'ADMIN' : 'AGENT'}_EMAIL y _PASSWORD (mín. 8 caracteres).`);
      continue;
    }
    const [user, created] = await User.findOrCreate({
      where: { email: a.email.toLowerCase() },
      defaults: { nombre: a.nombre, rol: a.rol, passwordHash: await bcrypt.hash(a.password, env.bcryptCost) },
    });
    console.log(`${created ? 'Creado' : 'Ya existía'}: ${user.email} (${user.rol})`);
  }
  await sequelize.close();
})().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
