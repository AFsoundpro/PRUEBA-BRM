const { DataTypes } = require('sequelize');
const {sequelize} = require('../config/database');


const PurchaseItem = sequelize.define('PurchaseItem', {
id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
quantity: { type: DataTypes.INTEGER, allowNull: false },
priceAtPurchase: { type: DataTypes.DECIMAL(12,2), allowNull: false }
});


module.exports = PurchaseItem;