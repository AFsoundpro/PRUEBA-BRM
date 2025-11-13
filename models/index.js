const {sequelize} = require('../config/database');
const User = require('./user');
const Product = require('./product');
const Purchase = require('./purchase');
const PurchaseItem = require('./purchaseItem');


// Relaciones
User.hasMany(Purchase, { foreignKey: 'userId' });
Purchase.belongsTo(User, { foreignKey: 'userId' });


Purchase.hasMany(PurchaseItem, { foreignKey: 'purchaseId' });
PurchaseItem.belongsTo(Purchase, { foreignKey: 'purchaseId' });


Product.hasMany(PurchaseItem, { foreignKey: 'productId' });
PurchaseItem.belongsTo(Product, { foreignKey: 'productId' });


module.exports = { sequelize, User, Product, Purchase, PurchaseItem };