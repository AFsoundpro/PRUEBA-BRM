const jwt = require('jsonwebtoken');
const { User } = require('../models');
const dotenv = require('dotenv');
dotenv.config();


module.exports = async function (req, res, next) {
const auth = req.headers['authorization'];
if (!auth) return res.status(401).json({ message: 'No token provided' });
const parts = auth.split(' ');
if (parts.length !== 2) return res.status(401).json({ message: 'Token error' });
const token = parts[1];
try {
const decoded = jwt.verify(token, process.env.JWT_SECRET);
const user = await User.findByPk(decoded.id);
if (!user) return res.status(401).json({ message: 'User not found' });
req.user = user;
next();
} catch (err) {
return res.status(401).json({ message: 'Invalid token' });
}
}