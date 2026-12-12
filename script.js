/* JSON-driven portfolio: fetch -> check -> parse -> render */
(function () {
  'use strict';

  var DATA_URL = 'data/portfolio.json'; // relative path (works under a GitHub Pages subpath)
  var root = document.documentElement;

  /* ---------- tiny DOM helper ---------- */
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function el(tag, attrs) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else node.setAttribute(k, v);
    });
    for (var i = 2; i < arguments.length; i++) {
      var kids = [].concat(arguments[i]);
      kids.forEach(function (c) { if (c) node.append(c); });
    }
    return node;
  }
  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }
  function show(id) { var n = document.getElementById(id); if (n) n.hidden = false; }

  /* ---------- loading / error states ---------- */
  var statusBox = $('#status');
  var mainEl = $('#main');

  function setLoading() {
    mainEl.setAttribute('aria-busy', 'true');
    statusBox.className = 'status';
    statusBox.setAttribute('role', 'status');
    clear(statusBox);
    statusBox.append(el('span', { class: 'spinner', 'aria-hidden': 'true' }), el('p', { text: 'Loading portfolio…' }));
    statusBox.hidden = false;
  }
  function setError(err) {
    mainEl.setAttribute('aria-busy', 'false');
    statusBox.className = 'status error';
    statusBox.setAttribute('role', 'alert');
    clear(statusBox);
    var retry = el('button', { class: 'btn primary', type: 'button', text: 'Try again' });
    retry.addEventListener('click', init);
    statusBox.append(
      el('h2', { text: 'Sorry, the portfolio could not be loaded.' }),
      el('p', { text: 'Reason: ' + err.message }),
      el('p', { class: 'muted', text: 'Check that data/portfolio.json exists and is valid JSON. If you opened index.html by double-clicking it, run a local server instead (for example "python -m http.server") or use the GitHub Pages link.' }),
      retry
    );
    statusBox.hidden = false;
  }
  function clearStatus() {
    statusBox.hidden = true;
    mainEl.setAttribute('aria-busy', 'false');
  }

  /* ---------- renderers (all driven by arrays/objects from the JSON) ---------- */
  function renderHero(p) {
    var sec = $('#hero'); clear(sec);

    var tagline = el('p', { class: 'tagline' });
    var hl = p.taglineHighlight;
    if (hl && p.tagline.indexOf(hl) !== -1) {
      var parts = p.tagline.split(hl);
      tagline.append(parts[0], el('mark', { text: hl }), parts.slice(1).join(hl));
    } else {
      tagline.textContent = p.tagline;
    }

    var text = el('div', { class: 'hero-text' },
      el('p', { class: 'role', text: p.title }),
      el('h1', { id: 'name', text: p.fullName }),
      tagline,
      el('div', { class: 'cta' },
        el('a', { class: 'btn primary', href: p.ctaLink, text: p.ctaText }),
        p.secondaryCtaText ? el('a', { class: 'btn ghost', href: p.secondaryCtaLink, text: p.secondaryCtaText }) : null
      )
    );
    var img = el('img', { class: 'avatar', src: p.profileImage, alt: p.profileAlt, width: '320', height: '320' });
    sec.append(text, el('div', { class: 'hero-media' }, img));
    sec.hidden = false;

    document.title = p.fullName + ' – ' + p.title;
    $('#logo').textContent = p.initials || p.fullName;
  }

  function renderAbout(a) {
    var box = $('#about-content'); clear(box);
    var left = el('div', { class: 'about-text' },
      a.paragraphs.map(function (t) { return el('p', { text: t }); })
    );
    var right = el('div', { class: 'about-side' },
      el('h3', { text: 'Interests' }),
      el('ul', { class: 'chips' }, a.interests.map(function (i) { return el('li', { text: i }); })),
      el('h3', { text: 'Goals' }),
      el('p', { text: a.goals })
    );
    box.append(left, right);
    show('about');
  }

  function renderSkills(skills) {
    var box = $('#skills-list'); clear(box);
    skills.forEach(function (group) {
      box.append(el('article', { class: 'skill-card' },
        el('h3', { text: group.category }),
        el('ul', { class: 'chips' }, group.items.map(function (i) { return el('li', { text: i }); }))
      ));
    });
    show('skills');
  }

  function renderProjects(projects) {
    var list = $('#projects-list'); clear(list);
    projects.forEach(function (pr) {
      var card = el('article', { class: 'card', 'data-category': pr.category || '', 'data-search': [pr.title, pr.description, pr.category].concat(pr.technologies || []).join(' ').toLowerCase() },
        el('img', { src: pr.image, alt: pr.imageAlt || ('Screenshot of ' + pr.title), loading: 'lazy', width: '640', height: '400' }),
        el('div', { class: 'card-body' },
          el('p', { class: 'meta', text: [pr.category, pr.year].filter(Boolean).join(' · ') }),
          el('h3', { text: pr.title }),
          el('p', { class: 'desc', text: pr.description }),
          el('ul', { class: 'chips small', 'aria-label': 'Technologies' }, (pr.technologies || []).map(function (t) { return el('li', { text: t }); })),
          el('a', { class: 'card-link', href: pr.link, target: '_blank', rel: 'noopener noreferrer', text: 'View project', 'aria-label': 'View project: ' + pr.title })
        )
      );
      list.append(card);
    });

    // Filter buttons are generated from the categories found in the data
    var cats = [];
    projects.forEach(function (p) { if (p.category && cats.indexOf(p.category) === -1) cats.push(p.category); });
    var box = $('#filters'); clear(box);
    ['All'].concat(cats).forEach(function (c, i) {
      var b = el('button', { type: 'button', 'data-filter': c, 'aria-pressed': i === 0 ? 'true' : 'false', text: c });
      box.append(b);
    });
    show('projects');
  }

  function renderEducation(items) {
    var box = $('#education-list'); clear(box);
    items.forEach(function (e) {
      box.append(el('article', { class: 'edu' },
        el('p', { class: 'yr', text: e.years }),
        el('div', {},
          el('h3', { text: e.institution }),
          el('p', { class: 'program', text: e.program }),
          el('p', { class: 'muted', text: e.description }),
          e.highlights && e.highlights.length ? el('ul', { class: 'chips small' }, e.highlights.map(function (h) { return el('li', { text: h }); })) : null
        )
      ));
    });
    show('education');
  }

  function renderContact(email, links) {
    var mail = $('#email');
    mail.href = 'mailto:' + email; mail.textContent = email;
    var box = $('#social-list'); clear(box);
    links.forEach(function (l) {
      box.append(el('li', {}, el('a', { href: l.url, target: '_blank', rel: 'noopener noreferrer', text: l.label })));
    });
    show('contact');
  }

  function renderFooter(name, f) {
    var box = $('#footer-content'); clear(box);
    box.append(el('p', { text: '© ' + new Date().getFullYear() + ' ' + name + '. ' + (f && f.text ? f.text : '') }));
  }

  function renderAll(data) {
    renderHero(data.personalInfo);
    renderAbout(data.about);
    renderSkills(data.skills);
    renderProjects(data.projects);
    renderEducation(data.education);
    renderContact(data.personalInfo.email, data.socialLinks);
    renderFooter(data.personalInfo.fullName, data.footer);
  }

  /* ---------- fetch + parse + error handling ---------- */
  async function init() {
    setLoading();
    try {
      var response = await fetch(DATA_URL, { cache: 'no-cache' });
      if (!response.ok) {
        throw new Error('Server responded with ' + response.status + ' ' + response.statusText);
      }
      var data = await response.json();
      ['personalInfo', 'about', 'skills', 'projects', 'education', 'socialLinks'].forEach(function (k) {
        if (!(k in data)) throw new Error('portfolio.json is missing the "' + k + '" section');
      });
      renderAll(data);
      clearStatus();
      setupReveal();
      setupActiveNav();
    } catch (err) {
      console.error('Portfolio load failed:', err);
      setError(err);
    }
  }

  /* ---------- Feature 1: dark / light theme (remembered) ---------- */
  try { var saved = localStorage.getItem('theme'); if (saved) root.setAttribute('data-theme', saved); } catch (e) {}
  $('#theme').addEventListener('click', function () {
    var cur = root.getAttribute('data-theme');
    var dark = cur === 'dark' || (!cur && matchMedia('(prefers-color-scheme: dark)').matches);
    var next = dark ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
  });

  /* ---------- Feature 2: responsive mobile menu ---------- */
  var menuBtn = $('#menuBtn'), menu = $('#menu');
  function setMenu(open) {
    menu.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  menuBtn.addEventListener('click', function (e) { e.stopPropagation(); setMenu(!menu.classList.contains('open')); });
  menu.addEventListener('click', function (e) { if (e.target.tagName === 'A') setMenu(false); });
  document.addEventListener('click', function (e) { if (menu.classList.contains('open') && !menu.contains(e.target)) setMenu(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
  });

  /* ---------- Feature 3 + 4: project category filter and search ---------- */
  var activeFilter = 'All';
  function applyFilters() {
    var q = $('#search').value.trim().toLowerCase();
    var visible = 0;
    document.querySelectorAll('#projects-list .card').forEach(function (card) {
      var okCat = activeFilter === 'All' || card.getAttribute('data-category') === activeFilter;
      var okSearch = !q || card.getAttribute('data-search').indexOf(q) !== -1;
      card.hidden = !(okCat && okSearch);
      if (!card.hidden) visible++;
    });
    $('#no-results').hidden = visible !== 0;
  }
  $('#filters').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-filter]');
    if (!b) return;
    activeFilter = b.getAttribute('data-filter');
    document.querySelectorAll('#filters button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
    applyFilters();
  });
  $('#search').addEventListener('input', applyFilters);

  /* ---------- Feature 5: back-to-top button ---------- */
  var toTop = $('#toTop');
  window.addEventListener('scroll', function () { toTop.hidden = window.scrollY < 500; }, { passive: true });
  toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });

  /* ---------- Feature 6: active navigation link ---------- */
  function setupActiveNav() {
    if (!('IntersectionObserver' in window)) return;
    var links = {};
    document.querySelectorAll('#menu a').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          Object.keys(links).forEach(function (k) { links[k].removeAttribute('aria-current'); });
          if (links[en.target.id]) links[en.target.id].setAttribute('aria-current', 'true');
        }
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    Object.keys(links).forEach(function (id) { var s = document.getElementById(id); if (s) io.observe(s); });
  }

  /* ---------- Scroll reveal (progressive enhancement) ---------- */
  function setupReveal() {
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.12 });
    document.querySelectorAll('section h2, .card, .skill-card, .edu').forEach(function (n) { n.classList.add('reveal'); io.observe(n); });
  }

  init();
})();
