(() => {
  const cfg = window.RUUZGYM_SUPABASE || {};
  const ready = cfg.url && !cfg.url.includes('YOUR_PROJECT') && cfg.anonKey && !cfg.anonKey.includes('YOUR_');
  const loginView = document.getElementById('loginView');
  const dashboardView = document.getElementById('dashboardView');
  const logoutBtn = document.getElementById('logoutBtn');
  const loginForm = document.getElementById('loginForm');
  const loginError = document.getElementById('loginError');
  const status = document.getElementById('status');
  const client = ready ? supabase.createClient(cfg.url, cfg.anonKey) : null;

  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
  const fmt = (date) => new Date(date).toLocaleString('en-GH', {dateStyle:'medium', timeStyle:'short'});
  const setText = (id, value) => { document.getElementById(id).textContent = value; };

  if (!ready) {
    loginError.textContent = 'Add your Supabase URL and publishable anon key to supabase-config.js first.';
    loginForm.querySelector('button').disabled = true;
    return;
  }

  function showDashboard() {
    loginView.classList.add('hidden'); dashboardView.classList.remove('hidden'); logoutBtn.classList.remove('hidden'); loadDashboard();
  }
  function showLogin() {
    loginView.classList.remove('hidden'); dashboardView.classList.add('hidden'); logoutBtn.classList.add('hidden');
  }

  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault(); loginError.textContent = '';
    const {error} = await client.auth.signInWithPassword({email: email.value.trim(), password: password.value});
    if (error) loginError.textContent = error.message; else showDashboard();
  });
  logoutBtn.addEventListener('click', async () => { await client.auth.signOut(); showLogin(); });
  document.getElementById('refreshBtn').addEventListener('click', loadDashboard);
  document.getElementById('days').addEventListener('change', loadDashboard);

  async function loadDashboard() {
    status.textContent = 'Loading dashboard…';
    const days = Number(document.getElementById('days').value);
    const since = new Date(Date.now() - days * 86400000).toISOString();
    const {data, error} = await client.from('events').select('created_at,event_name,visitor_id,source,product_id,product_name,category,metadata').gte('created_at', since).order('created_at', {ascending:false}).limit(5000);
    if (error) { status.textContent = error.message; return; }
    render(data || []); status.textContent = `${data.length} tracked actions in the selected period.`;
  }

  function render(events) {
    const unique = new Set(events.map(e => e.visitor_id).filter(Boolean));
    setText('visitors', unique.size);
    setText('views', events.filter(e => e.event_name === 'product_view').length);
    setText('waClicks', events.filter(e => e.event_name === 'whatsapp_click').length);
    setText('advisor', events.filter(e => e.event_name === 'advisor_completed').length);
    renderBars('productsChart', countBy(events.filter(e => e.product_name), 'product_name'), 'No product activity yet.');
    renderBars('sourcesChart', countBy(events, 'source'), 'No source data yet.');
    document.getElementById('eventsBody').innerHTML = events.slice(0, 100).map(e => `<tr><td>${esc(fmt(e.created_at))}</td><td>${esc(e.event_name.replaceAll('_',' '))}</td><td>${esc(e.product_name || '—')}</td><td>${esc(e.category || '—')}</td><td>${esc(e.source || 'direct')}</td></tr>`).join('') || '<tr><td colspan="5" class="empty">No activity recorded yet.</td></tr>';
  }
  function countBy(rows, key) {
    return rows.reduce((out, row) => { const label = row[key] || 'Unknown'; out[label] = (out[label] || 0) + 1; return out; }, {});
  }
  function renderBars(id, counts, empty) {
    const el = document.getElementById(id); const rows = Object.entries(counts).sort((a,b) => b[1] - a[1]).slice(0, 8);
    if (!rows.length) { el.innerHTML = `<div class="empty">${empty}</div>`; return; }
    const max = rows[0][1]; el.innerHTML = rows.map(([label, count]) => `<div class="bar-row"><span>${esc(label)}</span><div class="bar"><i style="width:${Math.max(5, count / max * 100)}%"></i></div><b>${count}</b></div>`).join('');
  }

  client.auth.getSession().then(({data}) => data.session ? showDashboard() : showLogin());
})();
