/* RuuzGym anonymous lead-intent tracking.
   Configure SUPABASE_URL and SUPABASE_ANON_KEY before publishing. */
window.RUUZGYM_ANALYTICS = window.RUUZGYM_ANALYTICS || {
  SUPABASE_URL: window.RUUZGYM_SUPABASE?.url || 'YOUR_SUPABASE_PROJECT_URL',
  SUPABASE_ANON_KEY: window.RUUZGYM_SUPABASE?.anonKey || 'YOUR_SUPABASE_PUBLISHABLE_ANON_KEY'
};

(function () {
  const cfg = window.RUUZGYM_ANALYTICS;
  if (!cfg.SUPABASE_URL || cfg.SUPABASE_URL.startsWith('YOUR_') || !cfg.SUPABASE_ANON_KEY || cfg.SUPABASE_ANON_KEY.startsWith('YOUR_')) return;

  const storage = window.localStorage;
  const getId = (key) => {
    let value = storage.getItem(key);
    if (!value) {
      value = (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);
      storage.setItem(key, value);
    }
    return value;
  };
  const visitorId = getId('ruuzgym_visitor_id');
  const sessionId = getId('ruuzgym_session_id');
  const params = new URLSearchParams(location.search);
  const source = params.get('utm_source') || (document.referrer ? new URL(document.referrer).hostname : 'direct');
  const safeText = (value, max = 500) => value == null ? null : String(value).slice(0, max);

  function track(eventName, details = {}) {
    const body = {
      event_name: eventName,
      visitor_id: visitorId,
      session_id: sessionId,
      page_path: safeText(location.pathname + location.search),
      referrer: safeText(document.referrer || null),
      source: safeText(source, 120) || 'direct',
      product_id: details.product_id ? Number(details.product_id) : null,
      product_name: safeText(details.product_name, 200),
      category: safeText(details.category, 100),
      metadata: details.metadata || {},
      user_agent: safeText(navigator.userAgent, 500)
    };
    fetch(`${cfg.SUPABASE_URL.replace(/\/$/, '')}/rest/v1/events`, {
      method: 'POST',
      keepalive: true,
      headers: {
        apikey: cfg.SUPABASE_ANON_KEY,
        Authorization: `Bearer ${cfg.SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal'
      },
      body: JSON.stringify(body)
    }).catch(() => {});
  }

  window.RuuzgymTrack = track;
  const productDetails = (element) => {
    const card = element && element.closest('[data-product-id]');
    return card ? {
      product_id: card.dataset.productId,
      product_name: card.dataset.productName,
      category: card.dataset.productCategory
    } : {};
  };

  document.addEventListener('click', (event) => {
    const target = event.target.closest('a,button');
    if (!target) return;
    const details = productDetails(target);
    if (target.matches('.product-cta,.detail-wa,.guided-advisor-wa,.float-wa,.nav-wa,.btn-wa,.cta-wa-btn')) {
      track('whatsapp_click', { ...details, metadata: { text: safeText(target.textContent, 100) } });
    }
    if (target.matches('.product-image-button,.product-gallery-thumb')) {
      track('product_image_open', details);
    }
    if (target.matches('.product-details-link')) {
      track('product_click', details);
    }
    if (target.matches('.cat-tab,.cardio-subgroup')) {
      track('category_view', { category: target.dataset.cat, metadata: { label: safeText(target.textContent, 100) } });
    }
    if (target.id === 'guidedAdvisorLauncher') track('advisor_started');
    if (target.id === 'guidedAdvisorRestart') track('advisor_started', { metadata: { restarted: true } });
    if (target.matches('.guided-advisor-wa')) track('advisor_completed');
  }, { passive: true });

  const productId = params.get('product');
  const catalog = typeof PRODUCTS !== 'undefined' && Array.isArray(PRODUCTS) ? PRODUCTS : [];
  const product = productId ? catalog.find(item => String(item.id) === String(productId)) : null;
  track(product ? 'product_view' : 'page_view', product ? { product_id: product.id, product_name: product.name, category: product.cat } : {});
})();
