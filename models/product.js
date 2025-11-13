const { DataTypes } = require('sequelize');
const {sequelize} = require('../config/database');


const Product = sequelize.define('Product', {
id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
batchNumber: { type: DataTypes.STRING, allowNull: false },
name: { type: DataTypes.STRING, allowNull: false },
price: { type: DataTypes.DECIMAL(12,2), allowNull: false, validate: { min: 0 } },
quantity: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
entryDate: { type: DataTypes.DATEONLY, allowNull: false }
});


module.exports = Product;