/**
 * Simulates client hydration that diverges from SSR markup:
 * - text change on #greeting
 * - attribute/class change on env badge
 * - extra list item
 */
(function () {
  const greeting = document.getElementById('greeting');
  if (greeting) greeting.textContent = 'Hello from client';

  const env = document.querySelector('[data-testid="env"]');
  if (env) {
    env.textContent = 'client';
    env.setAttribute('data-hydrated', '1');
    env.className = 'badge hot';
  }

  const list = document.querySelector('[data-testid="list"]');
  if (list) {
    const li = document.createElement('li');
    li.textContent = 'gamma (client-only)';
    list.appendChild(li);
  }
})();
