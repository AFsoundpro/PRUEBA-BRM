const { DataTypes } = require('sequelize');
const {sequelize} = require('../config/database');


const Purchase = sequelize.define('Purchase', {
id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
totalPrice: { type: DataTypes.DECIMAL(12,2), allowNull: false },
date: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }
});


module.exports = Purchase;