// main.js — homepage: load products, handle search, update cart badge

async function loadProducts(search = '') {
  const grid = document.getElementById('product-grid');
  grid.innerHTML = '<p>Loading products...</p>';
  const url = search ? `/api/products?search=${encodeURIComponent(search)}` : '/api/products';
  const products = await api(url);

  if (products.length === 0) {
    grid.innerHTML = '<p class="empty-state">No products found.</p>';
    return;
  }

  grid.innerHTML = products.map((p) => `
    <a class="product-card" href="/product.html?id=${p.id}">
      <img src="${p.image_url}" alt="${p.name}">
      <div class="info">
        <span class="category-tag">${p.category || ''}</span>
        <h3>${p.name}</h3>
        <span class="price">$${p.price.toFixed(2)}</span>
      </div>
    </a>
  `).join('');
}

async function updateCartBadge() {
  const { items } = await api('/api/cart');
  const count = items.reduce((sum, i) => sum + i.quantity, 0);
  const badge = document.getElementById('cart-count');
  if (badge) badge.textContent = count;
}

document.getElementById('search-btn').addEventListener('click', () => {
  loadProducts(document.getElementById('search-input').value.trim());
});
document.getElementById('search-input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') loadProducts(e.target.value.trim());
});

loadProducts();
updateCartBadge();
