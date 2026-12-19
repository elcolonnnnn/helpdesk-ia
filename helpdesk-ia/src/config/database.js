const fs = require('fs');
const path = require('path');
const { Sequelize } = require('sequelize');
const env = require('./env');

let sequelize;
if (env.databaseUrl) {
  sequelize = new Sequelize(env.databaseUrl, { logging: false });
} else {
  if (env.dbStorage !== ':memory:') {
    fs.mkdirSync(path.dirname(path.resolve(env.dbStorage)), { recursive: true });
  }
  sequelize = new Sequelize({ dialect: 'sqlite', storage: env.dbStorage, logging: false });
}

module.exports = sequelize;
