/**
 * disclosure.js — referral disclosure on pages that show promo and invite codes.
 * Fills every .referral-disclosure element in the page language and follows language switches
 * (each page sets <html lang> when the visitor changes language).
 */
(() => {
  const TEXT = {
    en: 'This page contains referral and promo links shared by the community. The person who posted a code may receive a bonus when you use it. Codes are not guaranteed to work.',
    it: 'Questa pagina contiene link referral e codici promozionali condivisi dalla community. Chi ha pubblicato un codice può ricevere un bonus quando lo usi. Il funzionamento dei codici non è garantito.',
    ru: 'На этой странице размещены реферальные ссылки и промокоды от пользователей. Автор кода может получить бонус, когда вы им воспользуетесь. Работа кодов не гарантируется.',
  };
  function render() {
    const lang = (document.documentElement.lang || 'en').slice(0, 2);
    const text = TEXT[lang] || TEXT.en;
    document.querySelectorAll('.referral-disclosure').forEach(el => { el.textContent = text; });
  }
  new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render);
  else render();
})();
