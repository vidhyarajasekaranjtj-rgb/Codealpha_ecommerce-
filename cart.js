// cart.js — cart view, quantity updates, checkout

function showMessage(text, type = 'error') {
  document.getElementById('message-area').innerHTML = `<div class="message ${type}">${text}</div>`;
}

async function loadCart() {
  const area = document.getElementById('cart-area');
  const { items, total } = await api('/api/cart');

  if (items.length === 0) {
    area.innerHTML = '<p class="empty-state">Your cart is empty. <a href="/">Browse products</a>.</p>';
    return;
  }

  area.innerHTML = `
    <table>
      <thead><tr><th>Product</th><th>Price</th><th>Qty</th><th>Subtotal</th><th></th></tr></thead>
      <tbody>
        ${items.map((i) => `
          <tr>
            <td class="cart-item-name"><img class="cart-thumb" src="${i.image_url}" alt="${i.name}"> ${i.name}</td>
            <td>$${i.price.toFixed(2)}</td>
            <td><input type="number" min="1" value="${i.quantity}" data-id="${i.id}" class="qty-input" style="width:55px"></td>
            <td>$${i.lineTotal.toFixed(2)}</td>
            <td><button class="remove-link" data-id="${i.id}">Remove</button></td>
          </tr>
        `).join('')}
      </tbody>
    </table>
    <p class="cart-total">Total: $${total.toFixed(2)}</p>
    <button class="btn" id="checkout-btn">Checkout</button>
  `;

  document.querySelectorAll('.qty-input').forEach((input) => {
    input.addEventListener('change', async (e) => {
      await api('/api/cart/update', {
        method: 'POST',
        body: JSON.stringify({ productId: e.target.dataset.id, quantity: e.target.value })
      });
      loadCart();
    });
  });

  document.querySelectorAll('.remove-link').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      await api('/api/cart/remove', {
        method: 'POST',
        body: JSON.stringify({ productId: e.target.dataset.id })
      });
      loadCart();
    });
  });

  document.getElementById('checkout-btn').addEventListener('click', async () => {
    try {
      const result = await api('/api/orders/checkout', { method: 'POST' });
      showMessage(`Order #${result.orderId} placed! Total: $${result.total.toFixed(2)}`, 'success');
      loadCart();
    } catch (err) {
      showMessage(err.message);
    }
  });
}

loadCart();
