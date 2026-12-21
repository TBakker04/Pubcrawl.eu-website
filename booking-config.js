// Boeken.
// api: adres van de Cloud Functions (Blaze-plan nodig); leeg = geen server.
// request: zonder server gaat een aanvraag met kortingscode als e-mail naar dit adres; de beheerder maakt de code in admin.html
//          en stuurt hem met de knop "Stuur per mail". freeCodes: de codes die zo werken (hoofdletters maken niet uit).
// script: adres van de Pubgolf-backend (Google Apps Script web-app, apps-script/): maakt bij een gratis code direct de spelcode
//         en mailt hem; leeg = aanvraag via het mailprogramma van de klant.
// paid: true = betalen via Stripe (vanaf de hard launch, alleen met api).
// turnstile: Site Key van Cloudflare Turnstile (anti-spam). Dan krijgt elke boeking naar het script een token mee (veld cf);
//            het script controleert dat pas als turnstile = aan in de Sheet staat. Onzichtbaar, behalve als Cloudflare twijfelt.
window.PC_BOOKING = { api: '', script: 'https://script.google.com/macros/s/AKfycbweMnkWwOdYBanmhGra8A90J9nA_mUrLLg6rPN1U_l2gQjfRAaDiZLUUJXc9qjAihr9/exec', request: 'bookings@forkit.nl', freeCodes: ['ERASMUS', 'WINNER'], price: 5, paid: false,
  turnstile: '0x4AAAAAAG69pfuNYTecb6HV' };   // Cloudflare Turnstile Site Key (openbaar); leeg = geen controle

/* Turnstile voor het boekformulier: de stadspagina's posten zelf met fetch(cfg.script). Hier haken we daarop in, zodat geen
   enkele stadspagina hoeft te veranderen: een boeking (POST zonder type) krijgt eerst een token. Reviews en aanvragen niet. */
(function () {
  var cfg = window.PC_BOOKING, of = window.fetch;
  if (!cfg || !cfg.turnstile || !cfg.script || !of) return;
  var loading = null, widget = null, box = null, pending = null;
  function load() {
    if (loading) return loading;
    loading = new Promise(function (res, rej) {
      window.pgTsReady = res;
      var s = document.createElement('script'); s.async = true; s.onerror = function () { loading = null; rej(new Error('turnstile')); };
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=pgTsReady&render=explicit';
      document.head.appendChild(s);
    });
    return loading;
  }
  function finish(t) { if (pending) { var p = pending; pending = null; p(t || ''); } }
  function token() {
    return load().then(function () {
      return new Promise(function (res) {
        pending = res; setTimeout(function () { finish(''); }, 60000);
        if (widget === null) {
          var b = document.querySelector('#boek form [data-book]');
          box = document.createElement('div'); box.style.margin = '8px 0';
          if (b && b.parentNode) b.parentNode.insertBefore(box, b); else document.body.appendChild(box);
          widget = window.turnstile.render(box, { sitekey: cfg.turnstile, appearance: 'interaction-only', execution: 'execute',
            language: document.documentElement.lang === 'en' ? 'en' : 'nl', callback: finish, 'error-callback': function () { finish(''); }, 'expired-callback': function () {} });
        } else window.turnstile.reset(widget);
        window.turnstile.execute(widget);
      });
    }).catch(function () { return ''; });
  }
  window.fetch = function (u, o) {
    try {
      if (u === cfg.script && o && o.method === 'POST' && typeof o.body === 'string') {
        var b = JSON.parse(o.body);
        if (b && !b.type) return token().then(function (t) { b.cf = t; var o2 = {}; for (var k in o) o2[k] = o[k]; o2.body = JSON.stringify(b); return of.call(window, u, o2); });
      }
    } catch (e) {}
    return of.apply(window, arguments);
  };
  // alvast laden zodra iemand het formulier gebruikt, dan is de controle klaar bij "Boeken"
  document.addEventListener('focusin', function (e) { if (e.target.closest && e.target.closest('#boek form')) load().catch(function () {}); });
})();
