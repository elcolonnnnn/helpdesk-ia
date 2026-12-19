const { DataTypes, Model } = require('sequelize');
const { ROLES } = require('../constants');

module.exports = (sequelize) => {
  class User extends Model {
    // Nunca se serializa el hash de la contraseña en respuestas JSON.
    toJSON() {
      const values = { ...this.get() };
      delete values.passwordHash;
      return values;
    }
  }

  User.init(
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      nombre: { type: DataTypes.STRING(100), allowNull: false },
      email: { type: DataTypes.STRING(254), allowNull: false, unique: true },
      passwordHash: { type: DataTypes.STRING, allowNull: false },
      rol: { type: DataTypes.ENUM(...ROLES), allowNull: false, defaultValue: 'cliente' },
    },
    { sequelize, modelName: 'User', tableName: 'users' }
  );

  return User;
};
