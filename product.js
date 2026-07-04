// product.js — product detail page: show info, add to cart

const params = new URLSearchParams(window.location.search);
const productId = params.get('id');

function showMessage(text, type = 'success') {
  document.getElementById('message-area').innerHTML = `<div class="message ${type}">${text}</div>`;
}

async function loadProduct() {
  const el = document.getElementById('product-detail');
  try {
    const p = await api(`/api/products/${productId}`);
    el.innerHTML = `
      <img src="${p.image_url}" alt="${p.name}">
      <div class="details">
        <span class="category-tag">${p.category || ''}</span>
        <h1>${p.name}</h1>
        <p>${p.description || ''}</p>
        <p class="price">$${p.price.toFixed(2)}</p>
        <p>${p.stock > 0 ? `${p.stock} in stock` : 'Out of stock'}</p>
        <div class="qty-row">
          <label for="qty">Qty:</label>
          <input type="number" id="qty" value="1" min="1" max="${p.stock}">
          <button class="btn" id="add-to-cart" ${p.stock === 0 ? 'disabled' : ''}>Add to Cart</button>
        </div>
      </div>
    `;
    document.getElementById('add-to-cart').addEventListener('click', async () => {
      const quantity = document.getElementById('qty').value;
      await api('/api/cart/add', { method: 'POST', body: JSON.stringify({ productId, quantity }) });
      showMessage('Added to cart!');
      updateCartBadge();
    });
  } catch (err) {
    el.innerHTML = `<p class="empty-state">${err.message}</p>`;
  }
}

async function updateCartBadge() {
  const { items } = await api('/api/cart');
  const count = items.reduce((sum, i) => sum + i.quantity, 0);
  const badge = document.getElementById('cart-count');
  if (badge) badge.textContent = count;
}

loadProduct();
updateCartBadge();
