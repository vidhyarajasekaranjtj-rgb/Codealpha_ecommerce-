# Simple E-commerce Store

A basic e-commerce site built with **Express.js** (Node.js) and vanilla **HTML/CSS/JavaScript** on the frontend, backed by a local **SQLite** database (via `better-sqlite3`) — no external database server required.

## Features
- Product listings with search
- Product detail pages
- Shopping cart (session-based)
- Order processing / checkout, with stock decrement
- User registration and login (passwords hashed with bcrypt)
- Order history per user

## Tech Stack
- **Frontend:** HTML, CSS, JavaScript (no framework, fetch-based API calls)
- **Backend:** Express.js
- **Database:** SQLite (`better-sqlite3`)
- **Auth:** `express-session` + `bcryptjs`

## Project Structure
```
ecommerce-store/
├── server.js          # Express app & all API routes
├── db.js              # SQLite connection & schema
├── seed.js            # Sample product data
├── package.json
└── public/
    ├── index.html      # Product listing / homepage
    ├── product.html    # Product detail page
    ├── cart.html       # Shopping cart
    ├── login.html
    ├── register.html
    ├── orders.html     # Order history
    ├── css/style.css
    └── js/
        ├── common.js   # Shared nav/auth logic
        ├── main.js
        ├── product.js
        └── cart.js
```

## Getting Started

```bash
# 1. Install dependencies
npm install

# 2. Seed the database with sample products
npm run seed

# 3. Start the server
npm start
```

Then open **http://localhost:3000** in your browser.

## API Overview

| Method | Route                    | Description                     |
|--------|---------------------------|----------------------------------|
| POST   | `/api/register`          | Create a new account            |
| POST   | `/api/login`              | Log in                          |
| POST   | `/api/logout`             | Log out                         |
| GET    | `/api/me`                 | Get current session user        |
| GET    | `/api/products`           | List products (supports `?search=` `?category=`) |
| GET    | `/api/products/:id`       | Get a single product            |
| GET    | `/api/cart`               | View cart                       |
| POST   | `/api/cart/add`           | Add item to cart                |
| POST   | `/api/cart/update`        | Update item quantity            |
| POST   | `/api/cart/remove`        | Remove item from cart           |
| POST   | `/api/orders/checkout`    | Place an order (requires login) |
| GET    | `/api/orders`             | View your order history         |

## Notes
- The database file `store.db` is created automatically on first run and is git-ignored.
- Change `SESSION_SECRET` via an environment variable before deploying to production.
