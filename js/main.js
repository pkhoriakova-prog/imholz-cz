/* Header menu — only active while the inline navigation is collapsed. */
(function () {
  var toggle = document.querySelector('.bb-nav-toggle');
  var nav = document.getElementById('primary-nav');
  if (!toggle || !nav) return;

  function setOpen(open) {
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) {
      nav.setAttribute('data-open', 'true');
    } else {
      nav.removeAttribute('data-open');
    }
  }

  toggle.addEventListener('click', function () {
    setOpen(toggle.getAttribute('aria-expanded') !== 'true');
  });

  nav.addEventListener('click', function (e) {
    if (e.target.tagName === 'A') setOpen(false);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      toggle.focus();
    }
  });

  document.addEventListener('click', function (e) {
    if (toggle.getAttribute('aria-expanded') !== 'true') return;
    if (!nav.contains(e.target) && !toggle.contains(e.target)) setOpen(false);
  });

  // leaving the collapsed range must not strand the panel open
  var wide = window.matchMedia('(min-width: 1081px)');
  (wide.addEventListener ? wide.addEventListener.bind(wide, 'change')
                         : wide.addListener.bind(wide))(function (e) {
    if (e.matches) setOpen(false);
  });
})();

/* Header menu — mark the link of the page we are on (articles count as Insights). */
(function () {
  var links = document.querySelectorAll('#primary-nav a');
  function key(path) {
    var s = path.replace(/\/+$/, '').split('/').pop().replace(/\.html$/, '');
    return /^insights/.test(s) ? 'insights' : s;
  }
  var here = key(location.pathname);
  if (!here) return;
  for (var i = 0; i < links.length; i++) {
    var href = (links[i].getAttribute('href') || '').split('#')[0];
    if (href && key(href) === here) links[i].setAttribute('aria-current', 'page');
  }
})();

/* The audience pills. The panel is swapped in place — the section keeps its
   position on the page, so the reader compares three readings of one sheet
   rather than being moved between screens. Arrow keys walk the set, as a
   tab list should. */
(function () {
  var list = document.querySelector('.bb-pills');
  if (!list) return;

  var tabs = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
  if (!tabs.length) return;

  function panelOf(tab) {
    return document.getElementById(tab.getAttribute('aria-controls'));
  }

  function select(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      var panel = panelOf(t);
      if (panel) panel.hidden = !on;
      var lead = document.getElementById(t.id.replace('tab-', 'lead-'));
      if (lead) lead.hidden = !on;
    });
    if (focus) tab.focus();
  }

  list.addEventListener('click', function (e) {
    var tab = e.target.closest('[role="tab"]');
    if (tab) select(tab, false);
  });

  list.addEventListener('keydown', function (e) {
    var at = tabs.indexOf(document.activeElement);
    if (at < 0) return;
    var to = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') to = (at + 1) % tabs.length;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') to = (at + tabs.length - 1) % tabs.length;
    else if (e.key === 'Home') to = 0;
    else if (e.key === 'End') to = tabs.length - 1;
    if (to === null) return;
    e.preventDefault();
    select(tabs[to], true);
  });
})();

/* The words on a link turn over letter by letter. Each character is given its
   own little window with a copy beneath it; on hover both slide up, one
   fractionally after the next. The split content is hidden from assistive
   software, which reads the label off the link itself. */
(function () {
  var rolls = Array.prototype.slice.call(document.querySelectorAll('.bb-link-underline__roll'));
  rolls.forEach(function (roll) {
    var text = roll.textContent;
    var link = roll.closest('a');
    if (link && !link.getAttribute('aria-label')) link.setAttribute('aria-label', text);
    roll.setAttribute('aria-hidden', 'true');
    roll.textContent = '';
    text.split('').forEach(function (ch, i) {
      var cell = document.createElement('span');
      cell.className = 'bb-link-underline__char';
      cell.style.transitionDelay = (i * 16) + 'ms';
      var a = document.createElement('span');
      a.textContent = ch === ' ' ? ' ' : ch;
      var b = document.createElement('span');
      b.textContent = a.textContent;
      cell.appendChild(a);
      cell.appendChild(b);
      roll.appendChild(cell);
    });
  });
})();

/* In Numbers: the figures count up the first time they come into view. */
(function () {
  var nodes = document.querySelectorAll('[data-count]');
  if (!nodes.length || !('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  function run(node) {
    var target = parseInt(node.dataset.count, 10);
    var start = null;
    var DURATION = 1800;
    function frame(now) {
      if (start === null) start = now;
      var t = Math.min((now - start) / DURATION, 1);
      var eased = 1 - Math.pow(1 - t, 3);
      var n = Math.round(target * eased);
      node.textContent = n >= 1000 ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u2009') : n;
      if (t < 1) window.requestAnimationFrame(frame);
    }
    node.textContent = '0';
    window.requestAnimationFrame(frame);
  }

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      io.unobserve(entry.target);
      run(entry.target);
    });
  }, { threshold: 0.6 });
  nodes.forEach(function (node) { io.observe(node); });
})();


/* Language switch: closes on a click elsewhere and on Escape. */
(function () {
  var box = document.querySelector('.bb-lang');
  if (!box) return;
  document.addEventListener('click', function (e) {
    if (!box.contains(e.target)) box.removeAttribute('open');
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && box.hasAttribute('open')) {
      box.removeAttribute('open');
      box.querySelector('summary').focus();
    }
  });
})();

/* Eco Solutions: one solution is open at a time. On a wide screen it is read
   in the panel beside the list; on a narrow one it opens under its row. */
(function () {
  var root = document.querySelector('.bb-solution-picker');
  if (!root) return;
  var rows = Array.prototype.slice.call(root.querySelectorAll('.bb-solution'));
  var panel = root.querySelector('.bb-solution-picker__panel');
  if (!rows.length || !panel) return;
  var pIcon = panel.querySelector('.bb-solution-picker__panel-icon');
  var pTitle = panel.querySelector('.bb-solution-picker__panel-title');
  var pText = panel.querySelector('.bb-solution-picker__panel-text');
  var wide = window.matchMedia('(min-width: 1151px)');
  var current = null;

  function fillPanel(row) {
    pIcon.src = 'images/icons/' + row.getAttribute('data-icon') + '.svg';
    pTitle.textContent = row.querySelector('.bb-solution__name').textContent;
    pText.innerHTML = row.querySelector('.bb-solution__detail').innerHTML;
  }

  function select(row, swap) {
    if (row === current) return;
    current = row;
    rows.forEach(function (r) {
      var on = r === row;
      r.classList.toggle('bb-solution--active', on);
      r.querySelector('.bb-solution__btn').setAttribute('aria-expanded', String(on));
    });
    if (swap && wide.matches) {
      panel.classList.add('bb-solution-picker__panel--swapping');
      window.setTimeout(function () { fillPanel(row); panel.classList.remove('bb-solution-picker__panel--swapping'); }, 180);
    } else {
      fillPanel(row);
    }
  }

  rows.forEach(function (row) {
    var btn = row.querySelector('.bb-solution__btn');
    btn.addEventListener('click', function () {
      if (!wide.matches && row === current) {   // a narrow screen can close its row
        row.classList.remove('bb-solution--active');
        btn.setAttribute('aria-expanded', 'false');
        current = null;
        return;
      }
      select(row, true);
    });
    btn.addEventListener('mouseenter', function () { if (wide.matches) select(row, true); });
  });

  panel.hidden = false;
  root.classList.add('bb-solution-picker--live');
  select(rows[0], false);
})();

/* Request form: two always-open sections (contacts, the request) and one send button that
   is always there. A folded section keeps a one-line summary. Inside the second section one direction is open at
   a time and a folded one keeps a one-line summary. Errors are shown next to the field, in Czech.
   Not connected to e-mail yet. */
(function () {
  var form = document.getElementById('request-form');
  if (!form) return;
  var $ = function (sel, root) { return (root || form).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || form).querySelectorAll(sel)); };

  var picks = $$('.bb-pick');
  var hidden = document.getElementById('f-summary');
  var status = $('.bb-form__status');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- directions ---- */
  /* the list of directions is folded into a field-like button; it opens a panel and, closed, shows what is chosen */
  var pickWrap = $('.bb-form__pick');
  var pickToggle = $('.bb-picker__toggle');
  var pickLabel = $('.bb-picker__label');
  var pickSum = $('.bb-picker__summary');

  function setPanel(open) {
    pickWrap.classList.toggle('bb-picker--open', open);
    pickToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  function plural(n) { return n === 1 ? 'oblast' : (n >= 2 && n <= 4 ? 'oblasti' : 'oblastí'); }

  function renderPicker(out) {
    var n = out.length;
    pickLabel.textContent = n ? 'Vybráno: ' + n + ' ' + plural(n) : 'Vyberte, co vás zajímá';
    pickToggle.classList.toggle('is-filled', n > 0);
    if (n) clearError(pickToggle);
    $$('.bb-picker__clear').forEach(function (b) { b.hidden = n === 0; });
    pickSum.textContent = '';
    var lines = [];
    out.forEach(function (o) { lines.push(o.head + (o.parts.length ? ': ' + o.parts.join('; ') : '')); });
    lines.forEach(function (t) {
      var l = document.createElement('span');
      l.textContent = t;
      pickSum.appendChild(l);
    });
  }

  function clearAll() {
    $$('.bb-pick__main').forEach(function (c) { c.checked = false; });
    $$('.bb-chip input').forEach(function (c) { c.checked = false; });
    picks.forEach(function (p) { setOpen(p, false); });
    choice();
  }

  function syncWide(pick) {
    pick.classList.toggle('bb-pick--wide', pick.classList.contains('bb-pick--open') || !!$('.bb-pick__summary', pick).textContent);
  }
  function setOpen(pick, open) {
    pick.classList.toggle('bb-pick--open', open);
    $('.bb-pick__toggle', pick).setAttribute('aria-expanded', open ? 'true' : 'false');
    syncWide(pick);
  }
  function openOnly(pick) { picks.forEach(function (p) { setOpen(p, p === pick); }); }

  function choice() {
    var out = [];
    picks.forEach(function (pick) {
      var main = $('.bb-pick__main', pick);
      var total = 0, parts = [], names = [];
      $$('.bb-pick__group', pick).forEach(function (group) {
        var chosen = $$('.bb-chip input:checked', group).map(function (c) { return c.parentNode.textContent.trim(); });
        if (!chosen.length) return;
        total += chosen.length;
        names = names.concat(chosen);
        var title = $('.bb-pick__group-title', group);
        parts.push((title ? title.textContent.trim() + ': ' : '') + chosen.join(', '));
      });
      pick.classList.toggle('bb-pick--checked', main.checked);
      $('.bb-pick__count', pick).textContent = total ? '(' + total + ')' : '';
      var sum = $('.bb-pick__summary', pick);
      sum.textContent = '';
      parts.forEach(function (p) {            /* "Omítané řezivo: Smrk, Borovice", one line per group */
        var l = document.createElement('div');
        l.textContent = p;
        sum.appendChild(l);
      });
      syncWide(pick);
      if (main.checked) out.push({ head: main.value, parts: parts, names: names });
    });
    var lines = out.map(function (o) { return o.head + (o.parts.length ? ' [' + o.parts.join('; ') + ']' : ''); });
    lines.unshift('Typ: ' + typeValue());
    syncType();
    hidden.value = lines.join(' | ');
    renderPicker(out);
    return out;
  }

  function val(id) { return document.getElementById(id).value.trim(); }

  /* ---- two kinds of request ----
     "from the catalogue": the person knows what is needed, so the choice of materials is required and the message is not;
     "made to measure / advice": the person describes the need, so the message is required and the choice is not. */
  var msg = document.getElementById('f-msg');
  var msgLabel = document.getElementById('lbl-msg');
  var pickLegend = document.getElementById('lbl-pick');
  var TYPES = {
    'Podle katalogu': {
      msgLabel: 'Zpráva', hint: 'Napište, co potřebujete: množství, rozměry, termín a místo dodání', rows: 5,
      pickLabel: 'Co vás zajímá <span class="bb-field__req">*</span>'
    },
    'Na míru nebo poradit': {
      msgLabel: 'Zpráva <span class="bb-field__req">*</span>', hint: 'Napište, co potřebujete: množství, rozměry, termín a místo dodání', rows: 5,
      pickLabel: 'Co vás zajímá'
    }
  };
  var shownType = '';
  function typeValue() { return $('.bb-pill__input:checked').value; }
  function syncType() {
    var type = typeValue();
    if (type === shownType) return;
    shownType = type;
    $$('.bb-pill').forEach(function (p) { p.classList.toggle('bb-pill--active', $('.bb-pill__input', p).checked); });
    var t = TYPES[type];
    msgLabel.innerHTML = t.msgLabel;
    msg.placeholder = t.hint;
    msg.rows = t.rows;
    msg.setAttribute('aria-required', type === 'Podle katalogu' ? 'false' : 'true');
    pickLegend.innerHTML = t.pickLabel;
    clearError(msg);
    clearError(pickToggle);
  }


  form.addEventListener('change', function (e) {
    var t = e.target;
    if (t.classList.contains('bb-pick__main')) {
      var pick = t.closest('.bb-pick');
      if (t.checked) openOnly(pick);
      else { $$('.bb-chip input', pick).forEach(function (c) { c.checked = false; }); setOpen(pick, false); }
    }
    choice();
  });
  function fold(pick) {
    if (pick.classList.contains('bb-pick--open')) setOpen(pick, false); else openOnly(pick);
  }
  picks.forEach(function (pick) {
    var main = $('.bb-pick__main', pick);
    $('.bb-pick__toggle', pick).addEventListener('click', function () { fold(pick); });
    /* a click on the name of a ticked direction only folds or unfolds it; the choice is taken off by the tick */
    $('.bb-pick__head', pick).addEventListener('click', function (e) {
      if (e.target === main || e.target.closest('.bb-pick__box') || !main.checked) return;
      e.preventDefault();
      fold(pick);
    });
    $('.bb-pick__summary', pick).addEventListener('click', function () { openOnly(pick); });
  });

  /* ---- errors next to the field ---- */
  function errorOf(el) {
    var id = el.getAttribute('aria-describedby');
    return id ? document.getElementById(id) : null;
  }
  function showError(el, msg) {
    var p = errorOf(el);
    el.setAttribute('aria-invalid', 'true');
    if (p) { p.textContent = msg; p.hidden = false; }
  }
  function clearError(el) {
    var p = errorOf(el);
    el.removeAttribute('aria-invalid');
    if (p) { p.textContent = ''; p.hidden = true; }
  }
  $$('input, textarea').forEach(function (el) {
    el.addEventListener('input', function () { clearError(el); });
    el.addEventListener('change', function () { clearError(el); });
  });

  function validContacts() {
    var rules = [
      ['f-name', function (v) { return v ? '' : 'Vyplňte prosím jméno a příjmení.'; }],
      ['f-company', function (v) { return v ? '' : 'Vyplňte prosím název firmy.'; }],
      ['f-email', function (v) {
        if (!v) return 'Vyplňte prosím e-mail.';
        return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Zadejte e-mail ve tvaru jmeno@firma.cz.';
      }]
    ];
    var first = null;
    rules.forEach(function (r) {
      var el = document.getElementById(r[0]);
      var msg = r[1](el.value.trim());
      if (msg) { showError(el, msg); if (!first) first = el; } else { clearError(el); }
    });
    if (first) {

      first.focus();
      return false;
    }
    return true;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!validContacts()) return;
    if (typeValue() === 'Podle katalogu') {
      if (!choice().length) {
        showError(pickToggle, 'Vyberte prosím alespoň jednu oblast z katalogu, nebo přepněte na „Poptávka na míru či konzultace“.');
        pickToggle.focus();
        return;
      }
    } else if (!msg.value.trim()) {
      showError(msg, 'Popište prosím svůj požadavek, abychom pro vás mohli připravit nabídku na míru.');
      msg.focus();
      return;
    }
    clearError(msg);
    clearError(pickToggle);
    var consent = $('.bb-consent input');
    if (!consent.checked) {
      showError(consent, 'Pro odeslání potřebujeme váš souhlas se zpracováním údajů.');
      consent.focus();
      return;
    }
    status.textContent = 'Testovací verze: formulář zatím není propojen s e-mailem, data se neodesílají.';
    status.hidden = false;
  });

  $('.bb-pick-list').classList.add('bb-pick-list--live');
  pickWrap.classList.add('bb-picker--live');
  pickToggle.addEventListener('click', function () { setPanel(!pickWrap.classList.contains('bb-picker--open')); });
  $('.bb-picker__close').addEventListener('click', function () { setPanel(false); pickToggle.focus(); });
  $$('.bb-picker__clear').forEach(function (b) { b.addEventListener('click', clearAll); });

  choice();
})();

/* "Mezinárodní působení": the world map. Routes run from Prague; a tab brings a part of the world closer and
   names its countries; the legend lists the parts, or the countries of the chosen part. Only the tabs switch:
   pointing at the map or the legend just shows. */
(function () {
  var plate = document.querySelector('.bb-world__plate');
  if (!plate) return;
  var all = function (sel) { return Array.prototype.slice.call(plate.querySelectorAll(sel)); };
  var svg = plate.querySelector('.bb-world__svg');
  var tabs = all('.bb-world__tab');
  var points = all('.bb-world__point');
  var countries = all('.bb-world__country');
  var legend = plate.querySelector('.bb-world__legend-list');
  var hub = plate.querySelector('.bb-world__point--hub');
  var hubId = hub.getAttribute('data-id');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  var byId = {};
  points.forEach(function (p) { byId[p.getAttribute('data-id')] = p; });
  function regionOf(id) { return byId[id].getAttribute('data-region'); }

  /* the outlines live in js/world-map.js, so that the page itself stays light */
  plate.querySelector('.bb-world__land').setAttribute('d', window.IMH_LAND || '');
  countries.forEach(function (c) { c.setAttribute('d', (window.IMH_COUNTRIES || {})[c.getAttribute('data-id')] || ''); });

  /* ---- what each tab shows ---- */
  /* west, east, south, north: the whole part of the world, not only its marked countries */
  var AREAS = {
    'evropa': [-25, 45, 34, 72],
    'asie': [30, 150, -10, 76],
    'afrika': [-20, 53, -36, 38],
    'severni-amerika': [-168, -52, 7, 82],
    'jizni-amerika': [-83, -33, -56, 13]
  };
  /* the projection of the drawing: Miller, 1000 wide, top at 84° north */
  function px(lon) { return (lon + 169) / 360 * 1000; }
  function miller(lat) { return 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat * Math.PI / 180)); }
  function py(lat) { return (miller(84) - miller(lat)) * 1000 / (2 * Math.PI); }
  var VIEWS = { '': [0, 0, 1000, 497] };            /* left, top, width, height */
  Object.keys(AREAS).forEach(function (key) {
    var a = AREAS[key];
    VIEWS[key] = [px(a[0]), py(a[3]), px(a[1]) - px(a[0]), py(a[2]) - py(a[3])];
  });

  /* the cut that holds the whole wanted part, with air around it, in the proportions of the frame */
  function fit(v) {
    var air = v[2] >= 1000 ? 1.02 : 1.16;
    var w = v[2] * air, h = v[3] * air, cx = v[0] + v[2] / 2, cy = v[1] + v[3] / 2;
    var shape = (svg.clientHeight / svg.clientWidth) || h / w;
    if (shape > h / w) h = w * shape; else w = h / shape;
    return [cx - w / 2, cy - h / 2, w, h];
  }

  var chosen = '';                                  /* '' is the whole world */
  var view = fit(VIEWS[chosen]);
  var frame = 0;

  function draw() {
    var left = view[0], top = view[1], w = view[2], h = view[3];
    svg.setAttribute('viewBox', view.join(' '));
    points.forEach(function (p) {
      var x = (p.getAttribute('data-x') - left) / w, y = (p.getAttribute('data-y') - top) / h;
      p.style.left = (x * 100) + '%';
      p.style.top = (y * 100) + '%';
      p.classList.toggle('bb-world__point--away', x < 0 || x > 1 || y < 0 || y > 1);
    });
  }

  function moveTo(target) {
    window.cancelAnimationFrame(frame);
    if (reduce.matches) { view = target; draw(); return; }
    var from = view, start = null;
    frame = window.requestAnimationFrame(function step(now) {
      if (start === null) start = now;
      var t = Math.min((now - start) / 1100, 1);
      var k = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      view = from.map(function (v, i) { return v + (target[i] - v) * k; });
      draw();
      if (t < 1) frame = window.requestAnimationFrame(step);
    });
  }

  function refit() { view = fit(VIEWS[chosen]); draw(); }

  /* ---- routes from Prague ---- */
  var routes = points.filter(function (p) { return p !== hub; }).map(function (p) {
    var from = [+hub.getAttribute('data-x'), +hub.getAttribute('data-y')];
    var to = [+p.getAttribute('data-x'), +p.getAttribute('data-y')];
    var lift = Math.hypot(to[0] - from[0], to[1] - from[1]) * 0.18;
    var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.classList.add('bb-world__route');
    if (p.classList.contains('bb-world__point--near')) path.classList.add('bb-world__route--near');
    svg.appendChild(path);
    return { id: p.getAttribute('data-id'), point: p, path: path, from: from, to: to,
             bend: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 - lift] };
  });

  /* the route as far as the share e of its way (0 to 1) */
  function trace(r, e) {
    var a = r.from, c = r.bend, b = r.to;
    var c1 = [a[0] + (c[0] - a[0]) * e, a[1] + (c[1] - a[1]) * e];
    var c2 = [c[0] + (b[0] - c[0]) * e, c[1] + (b[1] - c[1]) * e];
    var end = [c1[0] + (c2[0] - c1[0]) * e, c1[1] + (c2[1] - c1[1]) * e];
    r.path.setAttribute('d', 'M' + a + 'Q' + c1 + ' ' + end);
  }

  /* the routes of a part (or all of them) grow out of Prague one after another; each mark appears as its
     route arrives */
  var growing = 0;
  function play(delay) {
    window.cancelAnimationFrame(growing);
    var list = routes.filter(function (r) { return !chosen || regionOf(r.id) === chosen; });
    routes.forEach(function (r) { trace(r, 1); r.point.classList.remove('bb-world__point--waiting'); });
    if (reduce.matches) return;
    list.forEach(function (r) { trace(r, 0); r.point.classList.add('bb-world__point--waiting'); });
    var start = null, GROW = 950, STEP = list.length > 6 ? 80 : 170;
    growing = window.requestAnimationFrame(function step(now) {
      if (start === null) start = now + delay;
      var done = true;
      list.forEach(function (r, i) {
        var t = Math.max(0, Math.min((now - start - i * STEP) / GROW, 1));
        trace(r, 1 - Math.pow(1 - t, 3));
        if (t < 1) done = false;
        else r.point.classList.remove('bb-world__point--waiting');
      });
      if (!done) growing = window.requestAnimationFrame(step);
    });
  }

  /* ---- picking out ---- */
  /* test: says whether a place (by id) is picked out; null shows everything alike */
  function show(test) {
    function mark(el, block, id) {
      var on = !!test && test(id);
      el.classList.toggle(block + '--active', on);
      el.classList.toggle(block + '--dimmed', !!test && !on);
    }
    routes.forEach(function (r) { mark(r.path, 'bb-world__route', r.id); });
    points.forEach(function (p) { mark(p, 'bb-world__point', p.getAttribute('data-id')); });
    countries.forEach(function (c) { mark(c, 'bb-world__country', c.getAttribute('data-id')); });
    hub.classList.remove('bb-world__point--dimmed');   /* Prague is never faded */
  }
  function showChosen() {
    show(chosen ? function (id) { return regionOf(id) === chosen; } : null);
  }
  function enterPlace(id) {
    reveal();
    byId[id].classList.add('bb-world__point--named');
    /* Prague stands for all its routes */
    show(function (other) { return id === hubId || other === id; });
  }
  function leavePlace(id) {
    byId[id].classList.remove('bb-world__point--named');
    showChosen();
  }

  /* ---- the legend ---- */
  function addEntry(text, over, out) {
    var li = document.createElement('li'), button = document.createElement('button');
    button.type = 'button';
    button.className = 'bb-world__legend-btn';
    button.textContent = text;
    ['mouseenter', 'focus'].forEach(function (e) { button.addEventListener(e, over); });
    ['mouseleave', 'blur'].forEach(function (e) { button.addEventListener(e, out); });
    li.appendChild(button);
    legend.appendChild(li);
  }
  /* the whole world is listed by its parts (there are far more countries than a legend can hold),
     a part by its countries */
  function fillLegend() {
    legend.textContent = '';
    if (!chosen) {
      tabs.slice(1).forEach(function (t) {
        var key = t.getAttribute('data-region');
        addEntry(t.textContent,
          function () { show(function (id) { return regionOf(id) === key; }); },
          showChosen);
      });
      return;
    }
    points.filter(function (p) { return p.getAttribute('data-region') === chosen; }).forEach(function (p) {
      var id = p.getAttribute('data-id');
      var over = function () { enterPlace(id); };
      addEntry(p.querySelector('.bb-world__name').textContent, over, function () { leavePlace(id); });
    });
  }

  /* ---- choosing a part ---- */
  function choose(region) {
    chosen = region;
    plate.classList.toggle('bb-world__plate--europe', region === 'evropa');
    tabs.forEach(function (t) {
      var on = t.getAttribute('data-region') === region;
      t.classList.toggle('bb-world__tab--active', on);
      t.setAttribute('aria-pressed', String(on));
    });
    points.forEach(function (p) {
      p.classList.toggle('bb-world__point--labelled', p.getAttribute('data-region') === region);
      p.classList.remove('bb-world__point--named');
    });
    showChosen();
    fillLegend();
    moveTo(fit(VIEWS[region]));
    play(region ? 550 : 250);                       /* as the map is arriving */
  }

  tabs.forEach(function (t) { t.addEventListener('click', function () { choose(t.getAttribute('data-region')); }); });
  points.concat(countries).forEach(function (el) {
    var id = el.getAttribute('data-id');
    el.addEventListener('mouseenter', function () { enterPlace(id); });
    el.addEventListener('mouseleave', function () { leavePlace(id); });
  });

  /* ---- the first appearance: once, when the map is in view ---- */
  var revealed = false;
  function reveal() { if (!revealed) { revealed = true; play(0); } }

  routes.forEach(function (r) { trace(r, 1); });
  fillLegend();
  draw();
  window.addEventListener('resize', refit);
  if ('ResizeObserver' in window) new ResizeObserver(refit).observe(svg);   /* fonts, tabs wrapping */

  if (!reduce.matches && 'IntersectionObserver' in window) {
    routes.forEach(function (r) { trace(r, 0); r.point.classList.add('bb-world__point--waiting'); });
    var seen = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      seen.disconnect();
      reveal();
    }, { threshold: 0.85 });
    seen.observe(plate.querySelector('.bb-world__map'));
  } else {
    revealed = true;
  }

  /* ---- the stop on the map ---- */
  /* while scrolling the map only stands still for a moment (CSS, sticky stage); the page is never moved on
     its own, the reader may be reading the text above. Pressing anything on the map brings it onto the screen. */
  var track = plate.closest('.bb-world__track');
  var stage = plate.closest('.bb-world__stage');

  /* how far the page is from the map filling the screen: above it > 0, past its short stop < 0, there 0 */
  function offset() {
    var style = window.getComputedStyle(stage);
    if (style.position !== 'sticky') return 0;
    var gap = track.getBoundingClientRect().top - (parseFloat(style.top) || 0);
    var hold = track.offsetHeight - stage.offsetHeight;
    if (gap > 2) return gap;
    return gap < -hold - 2 ? gap + hold : 0;
  }
  function bring(by) {
    if (by) window.scrollBy({ top: by, behavior: reduce.matches ? 'auto' : 'smooth' });
  }

  plate.addEventListener('click', function () { bring(offset()); });
})();

/* Supplier form (page "Pro dodavatele"): the same errors next to the field; not connected to e-mail yet. */
(function () {
  var form = document.getElementById('supplier-form');
  if (!form) return;
  var status = form.querySelector('.bb-form__status');
  function err(el) { var id = el.getAttribute('aria-describedby'); return id ? document.getElementById(id) : null; }
  function show(el, text) { var p = err(el); el.setAttribute('aria-invalid', 'true'); if (p) { p.textContent = text; p.hidden = false; } }
  function clear(el) { var p = err(el); el.removeAttribute('aria-invalid'); if (p) { p.textContent = ''; p.hidden = true; } }
  Array.prototype.forEach.call(form.querySelectorAll('input, textarea'), function (el) {
    el.addEventListener('input', function () { clear(el); });
    el.addEventListener('change', function () { clear(el); });
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var rules = [
      ['s-name', function (v) { return v ? '' : 'Vyplňte prosím jméno kontaktní osoby.'; }],
      ['s-company', function (v) { return v ? '' : 'Vyplňte prosím název firmy.'; }],
      ['s-email', function (v) {
        if (!v) return 'Vyplňte prosím pracovní e-mail.';
        return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Zadejte e-mail ve tvaru jmeno@firma.cz.';
      }],
      ['s-msg', function (v) { return v ? '' : 'Popište prosím svou nabídku.'; }]
    ];
    var first = null;
    rules.forEach(function (r) {
      var el = document.getElementById(r[0]);
      var m = r[1](el.value.trim());
      if (m) { show(el, m); if (!first) first = el; } else { clear(el); }
    });
    if (first) { first.focus(); return; }
    var consent = form.querySelector('.bb-consent input');
    if (!consent.checked) { show(consent, 'Pro odeslání potřebujeme váš souhlas se zpracováním údajů.'); consent.focus(); return; }
    status.textContent = 'Testovací verze: formulář zatím není propojen s e-mailem, data se neodesílají.';
    status.hidden = false;
  });
})();

/* Supplier form: files are added one after another (a new choice does not replace the earlier one), each can be removed. */
(function () {
  var input = document.getElementById('s-files');
  var list = document.getElementById('s-files-list');
  var drop = document.getElementById('s-drop');
  if (!input || !list || !window.DataTransfer) return;
  var err = document.getElementById('serr-files');
  var MAX_FILES = 10, MAX_BYTES = 10 * 1024 * 1024;
  var files = [];
  function size(n) { return n < 1048576 ? Math.max(1, Math.round(n / 1024)) + ' kB' : (n / 1048576).toFixed(1).replace('.', ',') + ' MB'; }
  function message(t) { err.textContent = t; err.hidden = !t; }
  function sync() {
    var dt = new DataTransfer();
    files.forEach(function (f) { dt.items.add(f); });
    input.files = dt.files;
    list.textContent = '';
    files.forEach(function (f, i) {
      var li = document.createElement('li');
      var name = document.createElement('span'); name.className = 'bb-drop__name'; name.textContent = f.name;
      var sz = document.createElement('span'); sz.className = 'bb-drop__size'; sz.textContent = size(f.size);
      var left = document.createElement('span'); left.className = 'bb-drop__file'; left.appendChild(name); left.appendChild(sz);
      var rm = document.createElement('button'); rm.type = 'button'; rm.className = 'bb-drop__remove'; rm.textContent = 'Odebrat';
      rm.setAttribute('aria-label', 'Odebrat soubor ' + f.name);
      rm.addEventListener('click', function () { files.splice(i, 1); message(''); sync(); });
      li.appendChild(left); li.appendChild(rm); list.appendChild(li);
    });
  }
  input.addEventListener('change', function () {
    var added = Array.prototype.slice.call(input.files), problem = '';
    added.forEach(function (f) {
      var dup = files.some(function (g) { return g.name === f.name && g.size === f.size; });
      if (dup) return;
      if (f.size > MAX_BYTES) { problem = 'Soubor „' + f.name + '“ je větší než 10 MB.'; return; }
      if (files.length >= MAX_FILES) { problem = 'Najednou můžete přiložit nejvýše 10 souborů.'; return; }
      files.push(f);
    });
    message(problem);
    sync();
  });
  ['dragenter', 'dragover'].forEach(function (e) { drop.addEventListener(e, function () { drop.classList.add('bb-drop--over'); }); });
  ['dragleave', 'drop'].forEach(function (e) { drop.addEventListener(e, function () { drop.classList.remove('bb-drop--over'); }); });
})();

/* Photo viewer (as on imholz.at): a click on a photograph with .bb-project__open opens it at full size with its caption.
   Arrows or the buttons move between the photographs of the page, Esc or a click outside closes. */
(function () {
  var viewer = document.getElementById('foto-ansicht');
  var buttons = Array.prototype.slice.call(document.querySelectorAll('.bb-project__open'));
  if (!viewer || !buttons.length) return;
  var img = viewer.querySelector('.bb-viewer__image');
  var title = viewer.querySelector('.bb-viewer__title');
  var caption = viewer.querySelector('.bb-viewer__caption');
  var count = viewer.querySelector('.bb-viewer__count');
  var prev = viewer.querySelector('.bb-viewer__nav--prev');
  var next = viewer.querySelector('.bb-viewer__nav--next');
  var current = 0, opener = null;

  function show(i) {
    current = i;
    var b = buttons[i], pic = b.querySelector('img'), cap = b.parentNode.querySelector('.bb-disclosure');
    var ev = cap && cap.querySelector('.bb-disclosure__event'), pl = cap && cap.querySelector('.bb-disclosure__place');
    img.src = pic.currentSrc || pic.src;
    img.alt = pic.alt;
    title.textContent = ev ? ev.textContent.trim() : '';
    title.hidden = !ev;
    caption.textContent = pl ? pl.textContent.trim() : '';
    count.textContent = (i + 1) + ' / ' + buttons.length;
    prev.disabled = i === 0;
    next.disabled = i === buttons.length - 1;
  }
  function open(i, from) {
    opener = from;
    show(i);
    viewer.hidden = false;
    document.body.classList.add('bb-viewer-open');
    viewer.querySelector('.bb-viewer__close').focus();
  }
  function close() {
    viewer.hidden = true;
    document.body.classList.remove('bb-viewer-open');
    if (opener) opener.focus();
  }
  buttons.forEach(function (b, i) { b.addEventListener('click', function () { open(i, b); }); });
  prev.addEventListener('click', function () { if (current > 0) show(current - 1); });
  next.addEventListener('click', function () { if (current < buttons.length - 1) show(current + 1); });
  viewer.querySelector('.bb-viewer__close').addEventListener('click', close);
  viewer.querySelector('.bb-viewer__backdrop').addEventListener('click', close);
  document.addEventListener('keydown', function (e) {
    if (viewer.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft' && current > 0) show(current - 1);
    else if (e.key === 'ArrowRight' && current < buttons.length - 1) show(current + 1);
  });
})();
