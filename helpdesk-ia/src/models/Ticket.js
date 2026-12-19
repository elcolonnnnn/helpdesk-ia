const { DataTypes, Model } = require('sequelize');
const { ESTADOS, PRIORIDADES, CATEGORIAS } = require('../constants');

module.exports = (sequelize) => {
  class Ticket extends Model {}

  Ticket.init(
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      asunto: { type: DataTypes.STRING(300), allowNull: false },
      descripcion: { type: DataTypes.TEXT, allowNull: false },
      estado: { type: DataTypes.ENUM(...ESTADOS), allowNull: false, defaultValue: 'abierto' },
      prioridad: { type: DataTypes.ENUM(...PRIORIDADES), allowNull: false, defaultValue: 'media' },
      categoria: { type: DataTypes.ENUM(...CATEGORIAS), allowNull: true },
      resumenIA: { type: DataTypes.TEXT, allowNull: true },
      borradorIA: { type: DataTypes.TEXT, allowNull: true },
    },
    { sequelize, modelName: 'Ticket', tableName: 'tickets' }
  );

  return Ticket;
};
