const { DataTypes, Model } = require('sequelize');

module.exports = (sequelize) => {
  class Comment extends Model {}

  Comment.init(
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      contenido: { type: DataTypes.TEXT, allowNull: false },
    },
    { sequelize, modelName: 'Comment', tableName: 'comments' }
  );

  return Comment;
};
