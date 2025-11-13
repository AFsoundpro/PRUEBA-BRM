const { DataTypes } = require('sequelize');
const {sequelize} = require('../config/database');
const bcrypt = require('bcrypt');


const User = sequelize.define('User', {
id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
name: { type: DataTypes.STRING, allowNull: false },
email: { type: DataTypes.STRING, allowNull: false, unique: true, validate: { isEmail: true } },
password: { type: DataTypes.STRING, allowNull: false },
role: { type: DataTypes.ENUM('ADMIN','CLIENT'), allowNull: false, defaultValue: 'CLIENT' }
}, {
hooks: {
beforeCreate: async (user) => {
const salt = await bcrypt.genSalt(10);
user.password = await bcrypt.hash(user.password, salt);
}
}
});


User.prototype.validatePassword = function(password) {
return bcrypt.compare(password, this.password);
};


module.exports = User;