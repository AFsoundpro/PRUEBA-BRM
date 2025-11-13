const jwt = require('jsonwebtoken');
const { User } = require('../models');

module.exports = async function setUser(req, res, next) {
  const token = req.cookies?.token || null; // leer token de cookie

  if (!token) {
    res.locals.userLogged = null;
    return next();
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findByPk(decoded.id, { attributes: ['id', 'name', 'role'] });
    res.locals.userLogged = user ? user.toJSON() : null;
  } catch (err) {
    res.locals.userLogged = null;
  }

  next();
};
