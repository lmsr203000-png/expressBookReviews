const crypto = require('node:crypto');
exports.jwtSecret = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');
