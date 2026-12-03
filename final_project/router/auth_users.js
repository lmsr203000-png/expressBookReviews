const express = require('express');
const jwt = require('jsonwebtoken');
const crypto = require('node:crypto');
const books = require('./booksdb');
const { jwtSecret } = require('../config');
const regd_users = express.Router();
const users = [];
const isValid = username => users.some(user => user.username === username);
const authenticatedUser = (username, password) => {
  const user = users.find(item => item.username === username);
  if (!user || typeof password !== 'string') return false;
  const candidate = crypto.scryptSync(password, user.salt, 64);
  return crypto.timingSafeEqual(candidate, Buffer.from(user.passwordHash, 'hex'));
};
const registerUser = (username, password) => {
  const salt = crypto.randomBytes(16).toString('hex');
  users.push({ username, salt, passwordHash: crypto.scryptSync(password, salt, 64).toString('hex') });
};
regd_users.post('/login', (req, res) => {
  const { username, password } = req.body;
  if (!authenticatedUser(username, password)) return res.status(401).json({ message: 'Invalid username or password.' });
  req.session.regenerate(error => {
    if (error) return res.status(500).json({ message: 'Unable to start a session.' });
    req.session.authorization = {
      accessToken: jwt.sign({ username }, jwtSecret, { algorithm: 'HS256', expiresIn: '1h' }), username
    };
    res.json({ message: 'Customer successfully logged in.', username });
  });
});
regd_users.put('/auth/review/:isbn', (req, res) => {
  const book = Object.hasOwn(books, req.params.isbn) && books[req.params.isbn];
  if (!book) return res.status(404).json({ message: 'Book not found.' });
  const review = req.query.review ?? req.body.review;
  if (typeof review !== 'string' || !review.trim()) return res.status(400).json({ message: 'A non-empty review is required.' });
  book.reviews[req.user.username] = review.trim();
  res.json({ message: 'Review added or updated successfully.', reviews: book.reviews });
});
regd_users.delete('/auth/review/:isbn', (req, res) => {
  const book = Object.hasOwn(books, req.params.isbn) && books[req.params.isbn];
  if (!book) return res.status(404).json({ message: 'Book not found.' });
  if (!Object.hasOwn(book.reviews, req.user.username)) return res.status(404).json({ message: 'You have no review for this book.' });
  delete book.reviews[req.user.username];
  res.json({ message: 'Your review was deleted successfully.', reviews: book.reviews });
});
module.exports = { authenticated: regd_users, isValid, authenticatedUser, registerUser, users };
