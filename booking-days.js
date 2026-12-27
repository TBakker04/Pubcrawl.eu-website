/* booking form: start times that only work on some days ("19:00 (vr/za)", "18:30 (Mon–Sat)") can only be picked on those days */
(function () {
  var form = document.querySelector('#boek form'); if (!form) return;
  var date = form.querySelector('input[type=date]'), sel = form.querySelector('select'); if (!date || !sel) return;
  var D = { zo: 0, ma: 1, di: 2, wo: 3, 'do': 4, vr: 5, za: 6, sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
  function days(t) {
    var m = /\(([^)]+)\)\s*$/.exec(t); if (!m) return null;
    var out = [];
    m[1].split('/').forEach(function (part) {
      var r = part.split(/[–-]/).map(function (x) { return D[x.trim().toLowerCase()]; });
      if (r.some(function (x) { return x == null; })) return;
      if (r.length === 2) { for (var d = r[0], i = 0; i < 7; d = (d + 1) % 7, i++) { out.push(d); if (d === r[1]) break; } }
      else out.push(r[0]);
    });
    return out.length ? out : null;
  }
  var opts = Array.prototype.slice.call(sel.options);
  opts.forEach(function (o) { o.pgDays = days(o.textContent); });
  function apply() {
    var wd = date.value ? new Date(date.value + 'T12:00:00').getDay() : -1;
    opts.forEach(function (o) { o.disabled = wd >= 0 && !!o.pgDays && o.pgDays.indexOf(wd) < 0; });
    var cur = sel.options[sel.selectedIndex];
    if (cur && cur.disabled) { var first = opts.filter(function (o) { return !o.disabled; })[0]; if (first) sel.selectedIndex = opts.indexOf(first); }
  }
  date.addEventListener('change', apply); date.addEventListener('input', apply); apply();
  // a day on which no start time works at all (Munich: too many bars on the route closed on Sundays and Mondays): say so, and block the booking
  var msg = form.querySelector('[data-msg]'), en = document.documentElement.lang === 'en';
  var NO = en ? 'On this day too many bars on the route are closed. Pick another day.' : 'Op deze dag zijn te veel bars op de route dicht. Kies een andere dag.';
  function none() { return date.value && opts.every(function (o) { return o.disabled; }); }
  // a summer game (Albufeira: the bars on the Strip only open in late spring and summer): data-season="MM-DD/MM-DD" on the date field
  var season = (date.getAttribute('data-season') || '').split('/');
  var MN = en ? ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
              : ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  function fmt(md) { var p = md.split('-'); return (+p[1]) + ' ' + MN[+p[0] - 1]; }
  var OFF = season.length === 2 ? (en ? 'This is a summer game: the bars on the route are only open in late spring and summer. Pick a day from ' + fmt(season[0]) + ' to ' + fmt(season[1]) + '.'
                                      : 'Dit is een zomerspel: de bars op de route zijn alleen in de late lente en de zomer open. Kies een dag van ' + fmt(season[0]) + ' tot en met ' + fmt(season[1]) + '.') : '';
  function off() {
    if (!OFF || !date.value) return false;
    var md = date.value.slice(5);
    return season[0] <= season[1] ? (md < season[0] || md > season[1]) : (md < season[0] && md > season[1]);
  }
  function tell() { if (!msg) return; if (off()) msg.textContent = OFF; else if (none()) msg.textContent = NO; else if (msg.textContent === NO || msg.textContent === OFF) msg.textContent = ''; }
  date.addEventListener('change', tell);
  form.addEventListener('click', function (e) {   // the capture phase on the form runs before the page's own click handler on the button
    if (e.target.closest && e.target.closest('[data-book]') && (none() || off())) { e.stopPropagation(); e.preventDefault(); tell(); }
  }, true);
})();
