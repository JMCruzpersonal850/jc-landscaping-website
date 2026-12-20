(function () {
  // Hero quote card: service chips toggle locally and feed the note beside the form.
  var chips = Array.prototype.slice.call(document.querySelectorAll('.chip[data-chip]'));
  var note = document.querySelector('[data-chip-note]');
  function refreshNote() {
    if (!note) return;
    var picked = chips.filter(function (c) { return c.getAttribute('aria-pressed') === 'true'; })
      .map(function (c) { return c.getAttribute('data-chip'); });
    if (!picked.length) { note.hidden = true; note.textContent = ''; return; }
    note.hidden = false;
    note.textContent = 'You tapped: ' + picked.join(', ') + '. Mention it in the form below.';
  }
  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      chip.setAttribute('aria-pressed', chip.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
      refreshNote();
    });
  });

  // Coverage check: only the real towns and neighborhoods already listed on the site.
  var towns = [
    { name: 'Pensacola', href: '/pensacola.html', label: 'Pensacola, FL', places: ['pensacola', 'east hill', 'bellview', 'ferry pass', 'myrtle grove'] },
    { name: 'Gulf Breeze', href: '/gulf-breeze.html', label: 'Gulf Breeze, FL', places: ['gulf breeze', 'tiger point', 'oriole beach', 'midway', 'the beach'] },
    { name: 'Navarre', href: '/navarre.html', label: 'Navarre, FL', places: ['navarre', 'navarre beach', 'woodlawn beach'] },
    { name: 'Pace', href: '/pace.html', label: 'Pace, FL', places: ['pace', 'pea ridge', 'highway 90'] },
    { name: 'Milton', href: '/milton.html', label: 'Milton, FL', places: ['milton', 'bagdad', 'blackwater'] }
  ];
  var form = document.querySelector('[data-town-check]');
  var input = document.getElementById('town-input');
  var out = document.querySelector('[data-town-result]');
  if (!form || !input || !out) return;
  var fallback = 'We serve Pensacola, Gulf Breeze, Navarre, Pace and Milton, plus the neighborhoods between. Call (850) 480-1332 with the street and we\u2019ll confirm.';

  function check() {
    var raw = input.value.trim().toLowerCase();
    out.classList.remove('is-hit');
    if (!raw) {
      out.textContent = 'Type a town or neighborhood to check coverage.';
      return;
    }
    var hit = null, place = '';
    towns.forEach(function (t) {
      t.places.forEach(function (p) {
        if (!hit && (raw === p || raw.indexOf(p) !== -1 || p.indexOf(raw) !== -1 && raw.length >= 4)) { hit = t; place = p; }
      });
    });
    if (hit) {
      out.classList.add('is-hit');
      var rawLower = input.value.trim().toLowerCase();
      var shown = rawLower === hit.name.toLowerCase() || rawLower === hit.label.toLowerCase() ? hit.label : input.value.trim();
      var isTown = shown === hit.label;
      var html = isTown
        ? 'Yes, ' + hit.label + ' is in our service area. '
        : 'Yes, ' + shown + ' is covered under our ' + hit.label + ' service area. ';
      var link = document.createElement('a');
      link.href = hit.href;
      link.textContent = 'See ' + hit.name + ' details';
      out.textContent = html;
      out.appendChild(link);
      out.appendChild(document.createTextNode('.'));
    } else {
      out.textContent = fallback;
    }
  }
  form.addEventListener('submit', function (e) { e.preventDefault(); check(); });
  input.addEventListener('input', function () { if (!input.value.trim()) { out.classList.remove('is-hit'); out.textContent = 'Type a town or neighborhood to check coverage.'; } });
})();
