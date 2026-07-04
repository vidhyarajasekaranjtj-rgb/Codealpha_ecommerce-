// common.js — shared helpers for every page (nav auth state, fetch helper)

async function api(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong.');
  return data;
}

async function refreshNav() {
  const { user } = await api('/api/me');
  const authArea = document.getElementById('auth-area');
  if (!authArea) return;
  if (user) {
    authArea.innerHTML = `
      <span>Hi, ${user.name}</span>
      <a href="/orders.html">My Orders</a>
      <button id="logout-btn">Log out</button>
    `;
    document.getElementById('logout-btn').addEventListener('click', async () => {
      await api('/api/logout', { method: 'POST' });
      window.location.href = '/';
    });
  } else {
    authArea.innerHTML = `<a href="/login.html">Log in</a> <a href="/register.html">Register</a>`;
  }
}

document.addEventListener('DOMContentLoaded', refreshNav);
