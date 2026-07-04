// server.js — Simple E-commerce Store backend
// Stack: Express.js + SQLite (better-sqlite3) + express-session

const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const path = require('path');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-secret-change-me',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 24 } // 1 day
}));

// ---------- Helpers ----------
function requireAuth(req, res, next) {
  if (!req.session.userId) return res.status(401).json({ error: 'Please log in first.' });
  next();
}

function getCart(req) {
  if (!req.session.cart) req.session.cart = []; // [{productId, quantity}]
  return req.session.cart;
}

// ---------- Auth routes ----------
app.post('/api/register', (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) return res.status(409).json({ error: 'An account with this email already exists.' });

  const hash = bcrypt.hashSync(password, 10);
  const info = db.prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)')
    .run(name, email, hash);

  req.session.userId = info.lastInsertRowid;
  req.session.userName = name;
  res.json({ id: info.lastInsertRowid, name, email });
});

app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  req.session.userId = user.id;
  req.session.userName = user.name;
  res.json({ id: user.id, name: user.name, email: user.email });
});

app.post('/api/logout', (req, res) => {
  req.session.destroy(() => res.json({ success: true }));
});

app.get('/api/me', (req, res) => {
  if (!req.session.userId) return res.json({ user: null });
  res.json({ user: { id: req.session.userId, name: req.session.userName } });
});

// ---------- Product routes ----------
app.get('/api/products', (req, res) => {
  const { category, search } = req.query;
  let query = 'SELECT * FROM products WHERE 1=1';
  const params = [];
  if (category) {
    query += ' AND category = ?';
    params.push(category);
  }
  if (search) {
    query += ' AND name LIKE ?';
    params.push(`%${search}%`);
  }
  const products = db.prepare(query).all(...params);
  res.json(products);
});

app.get('/api/products/:id', (req, res) => {
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found.' });
  res.json(product);
});

// ---------- Cart routes (session-based) ----------
app.get('/api/cart', (req, res) => {
  const cart = getCart(req);
  const items = cart.map((item) => {
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(item.productId);
    return product ? { ...product, quantity: item.quantity, lineTotal: +(product.price * item.quantity).toFixed(2) } : null;
  }).filter(Boolean);
  const total = +items.reduce((sum, i) => sum + i.lineTotal, 0).toFixed(2);
  res.json({ items, total });
});

app.post('/api/cart/add', (req, res) => {
  const { productId, quantity } = req.body;
  const qty = parseInt(quantity, 10) || 1;
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(productId);
  if (!product) return res.status(404).json({ error: 'Product not found.' });

  const cart = getCart(req);
  const existing = cart.find((i) => i.productId === Number(productId));
  if (existing) {
    existing.quantity += qty;
  } else {
    cart.push({ productId: Number(productId), quantity: qty });
  }
  res.json({ success: true, cart });
});

app.post('/api/cart/update', (req, res) => {
  const { productId, quantity } = req.body;
  const cart = getCart(req);
  const item = cart.find((i) => i.productId === Number(productId));
  if (!item) return res.status(404).json({ error: 'Item not in cart.' });
  item.quantity = Math.max(1, parseInt(quantity, 10) || 1);
  res.json({ success: true, cart });
});

app.post('/api/cart/remove', (req, res) => {
  const { productId } = req.body;
  req.session.cart = getCart(req).filter((i) => i.productId !== Number(productId));
  res.json({ success: true, cart: req.session.cart });
});

app.post('/api/cart/clear', (req, res) => {
  req.session.cart = [];
  res.json({ success: true });
});

// ---------- Order processing ----------
app.post('/api/orders/checkout', requireAuth, (req, res) => {
  const cart = getCart(req);
  if (cart.length === 0) return res.status(400).json({ error: 'Your cart is empty.' });

  const createOrder = db.transaction(() => {
    let total = 0;
    const lineItems = [];

    for (const item of cart) {
      const product = db.prepare('SELECT * FROM products WHERE id = ?').get(item.productId);
      if (!product) throw new Error(`Product ${item.productId} no longer exists.`);
      if (product.stock < item.quantity) throw new Error(`Not enough stock for ${product.name}.`);
      total += product.price * item.quantity;
      lineItems.push({ product, quantity: item.quantity });
    }
    total = +total.toFixed(2);

    const orderInfo = db.prepare('INSERT INTO orders (user_id, total, status) VALUES (?, ?, ?)')
      .run(req.session.userId, total, 'confirmed');
    const orderId = orderInfo.lastInsertRowid;

    const insertItem = db.prepare(`
      INSERT INTO order_items (order_id, product_id, quantity, price_at_purchase)
      VALUES (?, ?, ?, ?)
    `);
    const updateStock = db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?');

    for (const li of lineItems) {
      insertItem.run(orderId, li.product.id, li.quantity, li.product.price);
      updateStock.run(li.quantity, li.product.id);
    }

    return { orderId, total };
  });

  try {
    const result = createOrder();
    req.session.cart = [];
    res.json({ success: true, orderId: result.orderId, total: result.total });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/orders', requireAuth, (req, res) => {
  const orders = db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC').all(req.session.userId);
  const withItems = orders.map((order) => {
    const items = db.prepare(`
      SELECT oi.*, p.name, p.image_url FROM order_items oi
      JOIN products p ON p.id = oi.product_id
      WHERE oi.order_id = ?
    `).all(order.id);
    return { ...order, items };
  });
  res.json(withItems);
});

app.listen(PORT, () => {
  console.log(`Simple E-commerce Store running at http://localhost:${PORT}`);
});
