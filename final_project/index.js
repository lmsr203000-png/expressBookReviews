const express = require('express');
const session = require('express-session');
const jwt = require('jsonwebtoken');
const crypto = require('node:crypto');
const { authenticated } = require('./router/auth_users');
const { general } = require('./router/general');
const { jwtSecret } = require('./config');
const app = express();
app.use(express.json({ limit: '16kb' }));
app.use('/customer', session({
  secret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
  resave: false, saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', maxAge: 3600000 }
}));
// A review belongs to the identity verified from this session, never a supplied username.
app.use('/customer/auth', (req, res, next) => {
  const token = req.session.authorization?.accessToken;
  if (!token) return res.status(401).json({ message: 'Please log in to manage reviews.' });
  try {
    req.user = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] });
    next();
  } catch {
    return res.status(401).json({ message: 'Your session has expired. Please log in again.' });
  }
});
app.use('/customer', authenticated);
app.use('/', general);
app.use((req, res) => res.status(404).json({ message: 'Route not found.' }));
app.use((error, req, res, next) => res.status(error.status === 400 ? 400 : 500).json({
  message: error.status === 400 ? 'Invalid JSON request.' : 'Unable to process this request.'
}));
if (require.main === module) {
  const port = Number(process.env.PORT || 5000);
  app.listen(port, '127.0.0.1', () => console.log(`Book review API listening on http://127.0.0.1:${port}`));
}
module.exports = app;
