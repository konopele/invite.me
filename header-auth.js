/**
 * header-auth.js — shared header auth area for every page.
 *
 * Markup expected in the nav:
 *   <div id="nav-auth-logged-out">…Log in / Sign up links…</div>   (empty + data-ha-auto = filled here)
 *   <div id="nav-auth-logged-in"></div>                            (filled here)
 * modern.css hides both until <html> gets class ha-in or ha-out, so the wrong buttons never flash.
 *
 * Source of truth: SupabaseClient.auth.getSession() on load, onAuthStateChange afterwards.
 * Requires: vendor supabase-js, supabase.js. Load after auth.js when the page uses it.
 */
const HeaderAuth = (() => {
  const L = {
    en: { login:'Log in', signup:'Sign up free', my:'My codes', publish:'Publish a code', company:'Add company', account:'Account', logout:'Log out', menu:'Account menu' },
    it: { login:'Accedi', signup:'Registrati gratis', my:'I miei codici', publish:'Pubblica un codice', company:'Aggiungi azienda', account:'Account', logout:'Esci', menu:'Menu account' },
    ru: { login:'Войти', signup:'Регистрация', my:'Мои коды', publish:'Опубликовать код', company:'Добавить компанию', account:'Аккаунт', logout:'Выйти', menu:'Меню аккаунта' },
  };
  // Step 10B pages (my-codes, publish, add-company). Keep false until they exist, so the menu never links to a 404.
  const DATA_PAGES = false;
  const GUEST_ONLY = /\/(login|signup)\.html$/;
  let session = null, canAddCompanies = false, known = false, docListeners = null;

  const t = k => (L[document.documentElement.lang] || L.en)[k];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));

  function userInfo() {
    const u = session?.user; if (!u) return null;
    const m = u.user_metadata || {};
    const name = m.full_name || m.name || (u.email || '').split('@')[0] || '';
    return { id: u.id, name, email: u.email || '', picture: m.avatar_url || m.picture || '' };
  }

  function renderLoggedOut() {
    const out = document.getElementById('nav-auth-logged-out');
    if (out && out.hasAttribute('data-ha-auto')) {
      out.innerHTML = `<a href="login.html" class="ha-btn ha-ghost">${esc(t('login'))}</a>
        <a href="signup.html" class="ha-btn ha-primary">${esc(t('signup'))}</a>`;
    }
  }

  function renderLoggedIn() {
    const box = document.getElementById('nav-auth-logged-in');
    const u = userInfo();
    if (!box || !u) return;
    const initial = esc((u.name.charAt(0) || '?').toUpperCase());
    const avatar = u.picture
      ? `<img class="ha-avatar" src="${esc(u.picture)}" alt="" referrerpolicy="no-referrer">`
      : `<span class="ha-avatar">${initial}</span>`;
    box.innerHTML = `
      <div class="ha-wrap">
        <button type="button" class="ha-trigger" aria-haspopup="menu" aria-expanded="false" aria-label="${esc(t('menu'))}">
          ${avatar}<span class="ha-name">${esc(u.name.split(' ')[0])}</span><span class="ha-caret" aria-hidden="true">▾</span>
        </button>
        <div class="ha-menu" role="menu" hidden>
          <div class="ha-head"><div class="ha-head-name">${esc(u.name)}</div><div class="ha-head-mail">${esc(u.email)}</div></div>
          ${DATA_PAGES ? `<a role="menuitem" href="my-codes.html">${esc(t('my'))}</a>
          <a role="menuitem" href="publish.html">${esc(t('publish'))}</a>` : ''}
          ${DATA_PAGES && canAddCompanies ? `<a role="menuitem" href="add-company.html">${esc(t('company'))}</a>` : ''}
          <a role="menuitem" href="account.html">${esc(t('account'))}</a>
          <button type="button" role="menuitem" class="ha-logout">${esc(t('logout'))}</button>
        </div>
      </div>`;
    const img = box.querySelector("img.ha-avatar");
    if (img) img.addEventListener("error", () => { img.outerHTML = `<span class="ha-avatar">${initial}</span>`; });
    wireMenu(box);
  }

  function wireMenu(box) {
    const trigger = box.querySelector('.ha-trigger');
    const menu = box.querySelector('.ha-menu');
    const items = () => [...menu.querySelectorAll('[role="menuitem"]')];
    const open = (focusFirst) => {
      menu.hidden = false; trigger.setAttribute('aria-expanded', 'true');
      if (focusFirst) items()[0]?.focus();
    };
    const close = (refocus) => {
      menu.hidden = true; trigger.setAttribute('aria-expanded', 'false');
      if (refocus) trigger.focus();
    };
    trigger.addEventListener('click', () => (menu.hidden ? open(false) : close(false)));
    trigger.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(true); }
    });
    menu.addEventListener('keydown', e => {
      const list = items(), i = list.indexOf(document.activeElement);
      if (e.key === 'Escape') { e.preventDefault(); close(true); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); list[(i + 1) % list.length].focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); list[(i - 1 + list.length) % list.length].focus(); }
      else if (e.key === 'Tab') close(false);
    });
    docListeners?.abort();
    docListeners = new AbortController();
    const signal = docListeners.signal;
    document.addEventListener('click', e => { if (!box.contains(e.target)) close(false); }, { signal });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) close(true); }, { signal });
    menu.querySelector('.ha-logout').addEventListener('click', logout);
  }

  async function logout() {
    await SupabaseClient.auth.signOut();
    window.location.href = 'index.html';
  }

  async function loadPermissions() {
    const u = userInfo();
    if (!u) { canAddCompanies = false; return; }
    const cacheKey = 'ha_can_add_' + u.id;
    if (sessionStorage.getItem(cacheKey) === '1') canAddCompanies = true;
    try {
      const { data, error } = await SupabaseClient.from('profiles')
        .select('can_add_companies').eq('id', u.id).maybeSingle();
      const flag = !error && !!data?.can_add_companies;
      sessionStorage.setItem(cacheKey, flag ? '1' : '0');
      if (flag !== canAddCompanies) { canAddCompanies = flag; render(); }
    } catch { /* table or column not available yet: keep the item hidden */ }
  }

  function render() {
    if (!known) return;
    const root = document.documentElement;
    root.classList.toggle('ha-in', !!session);
    root.classList.toggle('ha-out', !session);
    if (session) renderLoggedIn(); else { docListeners?.abort(); renderLoggedOut(); }
  }

  function apply(newSession) {
    const changedUser = (newSession?.user?.id || null) !== (session?.user?.id || null);
    session = newSession; known = true;
    if (session && GUEST_ONLY.test(location.pathname)) { location.replace('explore.html'); return; }
    render();
    if (changedUser) loadPermissions();
  }

  function init() {
    SupabaseClient.auth.getSession().then(({ data }) => apply(data.session));
    SupabaseClient.auth.onAuthStateChange((_event, s) => {
      // Defer: supabase-js warns against awaiting its API inside this callback.
      setTimeout(() => apply(s), 0);
    });
    // Re-label when a page switches language (pages set <html lang>).
    new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  return {
    render,
    session: () => session,
    user: userInfo,
    canAddCompanies: () => canAddCompanies,
    ready: () => new Promise(res => { if (known) res(session); else {
      const id = setInterval(() => { if (known) { clearInterval(id); res(session); } }, 30);
    } }),
    logout,
  };
})();
