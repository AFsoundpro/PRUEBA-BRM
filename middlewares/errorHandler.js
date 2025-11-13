const logger = require('../utils/logger');
module.exports = function(err, req, res, next) {
logger.error(err.stack || err.message);
res.status(err.status || 500).json({ message: err.message || 'Internal server error' });
}