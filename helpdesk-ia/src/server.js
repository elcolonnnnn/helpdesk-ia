const env = require('./config/env');
const { createApp } = require('./app');
const { sequelize } = require('./models');

(async () => {
  await sequelize.sync();
  createApp().listen(env.port, () => {
    console.log(`HelpDesk IA escuchando en http://localhost:${env.port}  (docs: /api/docs)`);
  });
})().catch((err) => {
  console.error('No se pudo iniciar el servidor:', err.message);
  process.exit(1);
});
