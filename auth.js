/**
 * auth.js — Supabase-backed auth module
 *
 * getUser() reads synchronously from localStorage cache so nav renders
 * without a flash. All write operations (login/signup/logout) are async.
 * Pages keep their existing synchronous boot sequences unchanged.
 */
const Auth = (() => {

  // Replaces the raw "Failed to fetch" users would otherwise see when Supabase is unreachable.
  function _message(error) {
    if (error.name !== 'AuthRetryableFetchError' && !/failed to fetch|network/i.test(error.message)) {
      return error.message;
    }
    const lang = document.documentElement.lang;
    return lang === 'it' ? 'Impossibile contattare il server. Riprova più tardi.'
      : lang === 'ru' ? 'Не удалось связаться с сервером. Повторите позже.'
      : 'Could not reach the server. Please try again later.';
  }

  // ── Session cache ──────────────────────────────────────────────────────────
  // Supabase persists the session in localStorage under sb-*-auth-token.
  // Read it synchronously so applyNavState() works immediately on page load.
  let _user = _readCache();

  function _readCache() {
    try {
      const key = Object.keys(localStorage).find(
        k => k.startsWith('sb-') && k.endsWith('-auth-token')
      );
      if (!key) return null;
      const s = JSON.parse(localStorage.getItem(key) || 'null');
      return s?.user ?? null;
    } catch { return null; }
  }

  // Validate + refresh session in background; keep _user current
  SupabaseClient.auth.getSession().then(({ data: { session } }) => {
    _user = session?.user ?? null;
  });
  SupabaseClient.auth.onAuthStateChange((_event, session) => {
    _user = session?.user ?? null;
  });

  // ── Read ───────────────────────────────────────────────────────────────────
  function getUser() {
    if (!_user) return null;
    const m = _user.user_metadata || {};
    return {
      name:    m.full_name || m.name || _user.email?.split('@')[0] || '',
      email:   _user.email  || '',
      picture: m.avatar_url || m.picture || '',
      source:  m.source     || '',
    };
  }

  function isLoggedIn() { return !!_user; }

  // ── Email / password ───────────────────────────────────────────────────────
  async function signupEmail(name, email, password, source) {
    const { data, error } = await SupabaseClient.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: name.trim(),
          source: source || window.location.hostname,
        },
        emailRedirectTo: window.location.origin + '/explore.html',
      },
    });
    if (error) return { error: _message(error) };
    // With confirmation on, Supabase hides duplicates behind a user with no identities.
    if (data.user?.identities?.length === 0) return { error: 'already registered' };
    // Supabase returns session=null when email confirmation is required
    if (!data.session) return { confirm: true };
    return null; // null = fully signed in
  }

  async function loginEmail(email, password) {
    const { error } = await SupabaseClient.auth.signInWithPassword({ email, password });
    return error ? _message(error) : null;
  }

  // ── Google OAuth (Supabase redirect flow) ──────────────────────────────────
  async function loginGoogle() {
    const { error } = await SupabaseClient.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin + '/explore.html',
        queryParams: { prompt: 'select_account' },
      },
    });
    return error ? _message(error) : null;
  }

  // ── Account data (GDPR Art. 15/20 export, Art. 17 deletion) ─────────────────
  // Everything the site stores about a user lives in the Supabase auth record.
  async function exportMyData() {
    const { data, error } = await SupabaseClient.auth.getUser();
    if (error) return { error: _message(error) };
    const u = data.user;
    return {
      data: {
        exported_at: new Date().toISOString(),
        account: {
          id: u.id,
          email: u.email,
          created_at: u.created_at,
          email_confirmed_at: u.email_confirmed_at,
          last_sign_in_at: u.last_sign_in_at,
          sign_in_providers: u.app_metadata?.providers || [],
          profile: u.user_metadata || {},
        },
      },
    };
  }

  // Calls the delete-account Edge Function, which needs the service role and so runs server-side.
  async function deleteAccount() {
    const { error } = await SupabaseClient.functions.invoke("delete-account", { method: "POST" });
    if (error) return _message(error);
    await SupabaseClient.auth.signOut();
    return null;
  }

  // ── Logout ─────────────────────────────────────────────────────────────────
  async function logout() {
    await SupabaseClient.auth.signOut();
    window.location.href = 'index.html';
  }

  // ── Nav state ──────────────────────────────────────────────────────────────
  function applyNavState() {
    const user = getUser();
    const out = document.getElementById('nav-auth-logged-out');
    const inn = document.getElementById('nav-auth-logged-in');
    if (!out || !inn) return;

    if (user) {
      out.style.display = 'none';
      inn.style.display = 'flex';
      const nameEl = document.getElementById('nav-user-name');
      if (nameEl) nameEl.textContent = user.name.split(' ')[0];
      // Avatar and name open the account page.
      for (const id of ['nav-user-name', 'nav-user-avatar']) {
        const el = document.getElementById(id);
        if (el) { el.style.cursor = 'pointer'; el.title = 'Account'; el.onclick = () => { window.location.href = 'account.html'; }; }
      }
      const avatarEl = document.getElementById('nav-user-avatar');
      if (avatarEl) {
        if (user.picture) {
          avatarEl.style.backgroundImage = `url('${user.picture}')`;
          avatarEl.style.backgroundSize  = 'cover';
          avatarEl.textContent = '';
        } else {
          avatarEl.textContent = (user.name.charAt(0) || '?').toUpperCase();
        }
      }
    } else {
      out.style.display = 'flex';
      inn.style.display = 'none';
    }

    const logoutBtn = document.getElementById('nav-logout-btn');
    if (logoutBtn) logoutBtn.onclick = e => { e.preventDefault(); logout(); };
  }

  // Legacy shim — kept so old pages that still call saveUser() don't crash
  function saveUser() {}

  return {
    getUser, isLoggedIn,
    signupEmail, loginEmail,
    loginGoogle,
    exportMyData, deleteAccount,
    logout, applyNavState,
    saveUser,
  };
})();
