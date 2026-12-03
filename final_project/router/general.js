const express = require('express');
const axios = require('axios');
const books = require('./booksdb');
const { isValid, registerUser } = require('./auth_users');
const public_users = express.Router();
public_users.post('/register', (req, res) => {
  const { username, password } = req.body;
  if (typeof username !== 'string' || !/^[A-Za-z][A-Za-z0-9_]{2,31}$/.test(username) || typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({ message: 'Provide a username of 3-32 letters, digits or underscores and a password of at least 8 characters.' });
  }
  if (isValid(username)) return res.status(409).json({ message: 'This username already exists.' });
  registerUser(username, password);
  res.status(201).json({ message: 'User successfully registered. You can now log in.', username });
});
// Tasks 1-5 expose the supplied catalogue without replacing its books.
public_users.get('/', (req, res) => res.json(books));
public_users.get('/isbn/:isbn', (req, res) => {
  if (!Object.hasOwn(books, req.params.isbn)) return res.status(404).json({ message: 'Book not found.' });
  res.json(books[req.params.isbn]);
});
function findBooks(field, value) {
  const query = value.toLocaleLowerCase();
  return Object.fromEntries(Object.entries(books).filter(([, book]) => book[field].toLocaleLowerCase() === query));
}
public_users.get('/author/:author', (req, res) => res.json(findBooks('author', req.params.author)));
public_users.get('/title/:title', (req, res) => res.json(findBooks('title', req.params.title)));
public_users.get('/review/:isbn', (req, res) => {
  if (!Object.hasOwn(books, req.params.isbn)) return res.status(404).json({ message: 'Book not found.' });
  const reviews = books[req.params.isbn].reviews;
  res.json(Object.keys(reviews).length ? reviews : { message: 'No reviews found for this book.' });
});
// Tasks 10-13: Axios clients use asynchronous HTTP requests. Waiting for a
// response releases the event loop, allowing other users' requests to proceed.
const api = baseURL => axios.create({ baseURL, timeout: 10000, proxy: false });
async function getAllBooks(baseURL = 'http://127.0.0.1:5000') {
  const response = await api(baseURL).get('/');
  return response.data;
}
function getBookByISBN(isbn, baseURL = 'http://127.0.0.1:5000') {
  return api(baseURL).get(`/isbn/${encodeURIComponent(isbn)}`).then(response => response.data);
}
async function getBooksByAuthor(author, baseURL = 'http://127.0.0.1:5000') {
  const response = await api(baseURL).get(`/author/${encodeURIComponent(author)}`);
  return response.data;
}
async function getBooksByTitle(title, baseURL = 'http://127.0.0.1:5000') {
  const response = await api(baseURL).get(`/title/${encodeURIComponent(title)}`);
  return response.data;
}
module.exports = { general: public_users, getAllBooks, getBookByISBN, getBooksByAuthor, getBooksByTitle };
