(function () {
  // Mutate declarative shadow content after load (hydration drift inside shadow).
  const card = document.querySelector('my-card');
  if (card && card.shadowRoot) {
    const label = card.shadowRoot.getElementById('shadow-label');
    if (label) label.textContent = 'Client shadow text';
  }

  // Attach a client-only open shadow root (not in SSR).
  const host = document.getElementById('client-only-host');
  if (host && !host.shadowRoot) {
    const root = host.attachShadow({ mode: 'open' });
    const p = document.createElement('p');
    p.textContent = 'Client-only shadow subtree';
    root.appendChild(p);
  }
})();
