(function () {
  var root = document.querySelector('[data-fence-calc]');
  if (!root) return;

  // Rates come from JC's Lead Control service list (checked December 2026):
  // "6-ft-tall pressure-treated wood privacy fencing" $35 per linear ft,
  // "Shadow Boxing Privacy Fence Installation" $38 per linear ft (cedar),
  // "4 ft Privacy Wood Gate" $400 each, "5 ft Wood Gate" $500 each.
  // Per-foot prices include tear-out of the existing fence along the new line.
  var RATES = {
    privacy: { perFt: 35, noun: 'privacy fence', full: '6 ft privacy fence, pressure-treated wood' },
    shadow: { perFt: 38, noun: 'shadow box fence', full: '6 ft shadow box fence, pressure-treated cedar' },
    gate4: 400,
    gate5: 500,
    minFt: 10,
    maxFt: 5000
  };
  var MAX_GATES = 8;
  var STEPS = ['need', 'style', 'length', 'gates'];
  var FORM_DEFAULT = 'https://app.getleadcontrol.com/#/lead-form/new-jc-landscaping';
  var FORM_PREFILL = 'https://app.getleadcontrol.com/?service=fence-installation#/lead-form/new-jc-landscaping';

  var state = { need: null, style: null, length: 150, gate4: 0, gate5: 0 };
  var lastQuestion = 'need';
  var summaryText = '';

  var panels = {};
  Array.prototype.forEach.call(root.querySelectorAll('[data-fc-panel]'), function (panel) {
    panels[panel.getAttribute('data-fc-panel')] = panel;
  });

  var progressLabel = root.querySelector('[data-fc-progress-label]');
  var segs = Array.prototype.slice.call(root.querySelectorAll('[data-fc-segs] i'));
  var resets = Array.prototype.slice.call(root.querySelectorAll('[data-fc-reset]'));
  var lengthInput = root.querySelector('[data-fc-length]');
  var lengthError = root.querySelector('[data-fc-length-error]');
  var presets = Array.prototype.slice.call(root.querySelectorAll('[data-fc-preset]'));
  var gateOutputs = {
    gate4: root.querySelector('[data-fc-gate4]'),
    gate5: root.querySelector('[data-fc-gate5]')
  };
  var gateButtons = Array.prototype.slice.call(root.querySelectorAll('[data-fc-gate]'));
  var totalNum = root.querySelector('[data-fc-total]');
  var totalSub = root.querySelector('[data-fc-total-sub]');
  var linesEl = root.querySelector('[data-fc-lines]');
  var customTitle = root.querySelector('[data-fc-custom-title]');
  var customCopy = root.querySelector('[data-fc-custom-copy]');
  var bookBtn = root.querySelector('[data-fc-book]');

  var handoff = document.querySelector('[data-fc-handoff]');
  var handoffText = document.querySelector('[data-fc-handoff-text]');
  var handoffStatus = document.querySelector('[data-fc-handoff-status]');
  var copyAgain = document.querySelector('[data-fc-copy-again]');
  var frame = document.querySelector('[data-quote-frame]');

  function money(n) { return '$' + Math.round(n).toLocaleString('en-US'); }
  function plural(n, one, many) { return n === 1 ? one : many; }

  function rawLength() {
    return String(lengthInput && lengthInput.value != null ? lengthInput.value : '').trim();
  }

  function parsedLength() {
    var raw = rawLength();
    if (raw === '') return NaN;
    var n = Number(raw);
    return isFinite(n) ? Math.floor(n) : NaN;
  }

  function lengthMessage(n) {
    if (rawLength() === '' || !isFinite(n)) return 'Enter the total length in feet.';
    if (n < RATES.minFt) return 'Short runs under ' + RATES.minFt + ' ft are best quoted on site. Call (850) 480-1332 or use the estimate form below.';
    if (n > RATES.maxFt) return 'That\u2019s more than ' + RATES.maxFt.toLocaleString('en-US') + ' ft. Call (850) 480-1332 so we can price it properly.';
    return '';
  }

  function validateLength(showError) {
    var n = parsedLength();
    var msg = lengthMessage(n);
    var ok = !msg;
    var visible = !!showError && !!msg;
    if (lengthError) {
      lengthError.hidden = !visible;
      lengthError.textContent = visible ? msg : '';
    }
    if (lengthInput) {
      lengthInput.classList.toggle('has-error', visible);
      lengthInput.setAttribute('aria-invalid', visible ? 'true' : 'false');
    }
    presets.forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(ok && n === Number(btn.getAttribute('data-fc-preset'))));
    });
    return ok ? n : null;
  }

  function syncGates() {
    ['gate4', 'gate5'].forEach(function (key) {
      if (gateOutputs[key]) gateOutputs[key].textContent = state[key];
      gateButtons.forEach(function (btn) {
        if (btn.getAttribute('data-fc-gate') !== key) return;
        var delta = Number(btn.getAttribute('data-delta'));
        btn.disabled = delta < 0 ? state[key] <= 0 : state[key] >= MAX_GATES;
      });
    });
  }

  function renderCustom() {
    if (state.need === 'repair') {
      customTitle.textContent = 'Repairs are priced on site.';
      customCopy.textContent = 'A leaning post, a broken run, or a gate that drags depends on what we find underneath. There\u2019s no honest per-foot number for that, so tell us what\u2019s going on and we\u2019ll come look.';
    } else {
      customTitle.textContent = 'That style is quoted on site.';
      customCopy.textContent = 'Vinyl, chain link, aluminum, 8 ft fences, and mixed layouts are priced job by job. Tell us what you have in mind and we\u2019ll bring a real number after we see the yard.';
    }
  }

  function summaryFor(total) {
    var r = RATES[state.style] || RATES.privacy;
    var gates = [];
    if (state.gate4) gates.push(state.gate4 + ' x 4 ft wood gate');
    if (state.gate5) gates.push(state.gate5 + ' x 5 ft wood gate');
    return [
      'JC Landscaping fence calculator summary',
      'Fence: ' + r.full,
      'Length: ' + state.length + ' ft',
      'Gates: ' + (gates.length ? gates.join(', ') : 'none'),
      'Ballpark: ' + money(total) + ' before tax',
      'Old fence tear-out along the new line included. Ballpark only, confirmed after a free on-site measure.'
    ].join('\n');
  }

  function renderResult() {
    var r = RATES[state.style] || RATES.privacy;
    var fenceTotal = state.length * r.perFt;
    var gate4Total = state.gate4 * RATES.gate4;
    var gate5Total = state.gate5 * RATES.gate5;
    var total = fenceTotal + gate4Total + gate5Total;
    var gateCount = state.gate4 + state.gate5;

    totalNum.textContent = money(total);
    totalSub.textContent = state.length + ' ft of ' + r.noun + ' at $' + r.perFt + '/ft' +
      (gateCount ? ', plus ' + gateCount + ' ' + plural(gateCount, 'gate', 'gates') : ', no gates');

    var rows = [{
      name: '6 ft ' + r.noun,
      detail: state.length + ' ft \u00d7 $' + r.perFt + ' per ft',
      amt: money(fenceTotal)
    }];
    if (state.gate4) rows.push({
      name: '4 ft wood gate',
      detail: state.gate4 + ' ' + plural(state.gate4, 'gate', 'gates') + ' \u00d7 ' + money(RATES.gate4),
      amt: money(gate4Total)
    });
    if (state.gate5) rows.push({
      name: '5 ft wood gate',
      detail: state.gate5 + ' ' + plural(state.gate5, 'gate', 'gates') + ' \u00d7 ' + money(RATES.gate5),
      amt: money(gate5Total)
    });
    rows.push({
      name: 'Old fence tear-out and haul-off',
      detail: 'Along the new fence line',
      amt: 'Included',
      included: true
    });

    linesEl.textContent = '';
    rows.forEach(function (row) {
      var li = document.createElement('li');
      var main = document.createElement('span');
      main.className = 'fc-line-main';
      var name = document.createElement('span');
      name.className = 'fc-line-name';
      name.textContent = row.name;
      var detail = document.createElement('span');
      detail.className = 'fc-line-detail';
      detail.textContent = row.detail;
      main.appendChild(name);
      main.appendChild(detail);
      var amt = document.createElement('span');
      amt.className = row.included ? 'fc-included' : 'fc-line-amt';
      amt.textContent = row.amt;
      li.appendChild(main);
      li.appendChild(amt);
      linesEl.appendChild(li);
    });

    summaryText = summaryFor(total);
    if (handoff && !handoff.hidden) {
      // The summary was already sent to the estimate section; keep it in step with the new total.
      if (handoffText) handoffText.textContent = summaryText;
      if (handoffStatus) {
        handoffStatus.textContent = 'Estimate updated. Copy the summary again before you paste.';
        handoffStatus.classList.add('is-warn');
      }
    } else if (handoffStatus) {
      handoffStatus.textContent = '';
      handoffStatus.classList.remove('is-warn');
    }
  }

  function clearHandoff() {
    if (handoff) handoff.hidden = true;
    if (handoffText) handoffText.textContent = '';
    if (handoffStatus) {
      handoffStatus.textContent = '';
      handoffStatus.classList.remove('is-warn');
    }
    if (frame && frame.getAttribute('src') !== FORM_DEFAULT) frame.setAttribute('src', FORM_DEFAULT);
  }

  function show(key, prev) {
    if (prev) lastQuestion = prev;
    Object.keys(panels).forEach(function (k) { panels[k].hidden = k !== key; });

    var idx = STEPS.indexOf(key);
    if (key === 'custom') {
      renderCustom();
      clearHandoff();
      segs.forEach(function (s) { s.classList.remove('is-done', 'is-current'); });
    } else if (key === 'result') {
      progressLabel.textContent = 'Your estimate';
      segs.forEach(function (s) { s.classList.remove('is-current'); s.classList.add('is-done'); });
      renderResult();
    } else {
      progressLabel.textContent = 'Step ' + (idx + 1) + ' of ' + STEPS.length;
      segs.forEach(function (s, i) {
        s.classList.toggle('is-done', i < idx);
        s.classList.toggle('is-current', i === idx);
      });
    }

    resets.forEach(function (btn) { btn.hidden = key === 'need'; });

    if (key === 'length') {
      lengthInput.value = String(state.length);
      validateLength(false);
    }
    if (key === 'gates') syncGates();

    var heading = panels[key].querySelector('.fc-question');
    if (heading) {
      window.requestAnimationFrame(function () {
        try { heading.focus({ preventScroll: true }); } catch (err) { heading.focus(); }
      });
    }
  }

  function resetAll() {
    state.need = null;
    state.style = null;
    state.length = 150;
    state.gate4 = 0;
    state.gate5 = 0;
    summaryText = '';
    Array.prototype.forEach.call(root.querySelectorAll('input[type="radio"]'), function (radio) {
      radio.checked = false;
      var option = radio.closest('.fc-option');
      if (option) option.classList.remove('is-selected');
    });
    ['need', 'style'].forEach(function (key) {
      var next = panels[key].querySelector('[data-fc-next]');
      if (next) next.disabled = true;
    });
    lengthInput.value = '150';
    validateLength(false);
    syncGates();
    clearHandoff();
    show('need');
  }

  // Radio selections
  Array.prototype.forEach.call(root.querySelectorAll('input[type="radio"]'), function (radio) {
    radio.addEventListener('change', function () {
      Array.prototype.forEach.call(root.querySelectorAll('input[name="' + radio.name + '"]'), function (peer) {
        var option = peer.closest('.fc-option');
        if (option) option.classList.toggle('is-selected', peer.checked);
      });
      state[radio.name === 'fc-need' ? 'need' : 'style'] = radio.value;
      var panel = radio.closest('[data-fc-panel]');
      var next = panel ? panel.querySelector('[data-fc-next]') : null;
      if (next) next.disabled = false;
    });
  });

  // Length field
  if (lengthInput) {
    lengthInput.addEventListener('input', function () {
      var n = validateLength(false);
      if (n != null) state.length = n;
    });
    lengthInput.addEventListener('blur', function () {
      validateLength(true);
    });
  }

  Array.prototype.forEach.call(root.querySelectorAll('[data-fc-len-step]'), function (btn) {
    btn.addEventListener('click', function () {
      var n = parsedLength();
      if (!isFinite(n)) n = state.length || 150;
      n = n + Number(btn.getAttribute('data-fc-len-step'));
      n = Math.max(RATES.minFt, Math.min(RATES.maxFt, n));
      lengthInput.value = String(n);
      var ok = validateLength(false);
      if (ok != null) state.length = ok;
    });
  });

  presets.forEach(function (btn) {
    btn.addEventListener('click', function () {
      lengthInput.value = btn.getAttribute('data-fc-preset');
      var ok = validateLength(false);
      if (ok != null) state.length = ok;
    });
  });

  // Gate counters
  gateButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var key = btn.getAttribute('data-fc-gate');
      var next = state[key] + Number(btn.getAttribute('data-delta'));
      state[key] = Math.max(0, Math.min(MAX_GATES, next));
      syncGates();
    });
  });

  // Step buttons and reset
  root.addEventListener('click', function (event) {
    var next = event.target.closest('[data-fc-next]');
    if (next && root.contains(next)) {
      var key = next.getAttribute('data-fc-next');
      if (key === 'need') {
        if (!state.need) return;
        if (state.need === 'repair') show('custom', 'need');
        else show('style', 'need');
      } else if (key === 'style') {
        if (!state.style) return;
        if (state.style === 'other') show('custom', 'style');
        else show('length', 'style');
      } else if (key === 'length') {
        var n = validateLength(true);
        if (n == null) { lengthInput.focus(); return; }
        state.length = n;
        lengthInput.value = String(n);
        show('gates', 'length');
      } else if (key === 'gates') {
        show('result', 'gates');
      }
      return;
    }

    var back = event.target.closest('[data-fc-back]');
    if (back && root.contains(back)) {
      var to = back.getAttribute('data-fc-back');
      if (to === 'custom-back') show(lastQuestion === 'style' ? 'style' : 'need');
      else show(to);
      return;
    }

    var reset = event.target.closest('[data-fc-reset]');
    if (reset && root.contains(reset)) resetAll();
  });

  // Copying the summary and prefilling the Lead Control form
  function legacyCopy(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '-1000px';
    area.style.opacity = '0';
    document.body.appendChild(area);
    var active = document.activeElement;
    area.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
    document.body.removeChild(area);
    if (active && active.focus) { try { active.focus({ preventScroll: true }); } catch (err2) {} }
    return ok;
  }

  function copySummary() {
    if (!summaryText) return Promise.resolve(false);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(summaryText).then(function () { return true; }, function () {
        return legacyCopy(summaryText);
      });
    }
    return Promise.resolve(legacyCopy(summaryText));
  }

  function setHandoffStatus(ok, okText) {
    if (!handoffStatus) return;
    handoffStatus.textContent = ok ? okText : 'Couldn\u2019t copy automatically. Select the summary above and paste it into Job Description.';
    handoffStatus.classList.toggle('is-warn', !ok);
  }

  if (bookBtn) {
    bookBtn.addEventListener('click', function (event) {
      if (!summaryText) return;
      event.preventDefault();
      if (frame && frame.getAttribute('src') !== FORM_PREFILL) frame.setAttribute('src', FORM_PREFILL);
      if (handoff) {
        handoff.hidden = false;
        if (handoffText) handoffText.textContent = summaryText;
      }
      copySummary().then(function (ok) {
        setHandoffStatus(ok, 'Copied. Paste it into Job Description.');
      });
      var target = document.getElementById('estimate');
      if (target) {
        var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      }
    });
  }

  if (copyAgain) {
    copyAgain.addEventListener('click', function () {
      copySummary().then(function (ok) {
        setHandoffStatus(ok, 'Copied again.');
      });
    });
  }

  // Initial state
  validateLength(false);
  syncGates();
})();
