/* ============================================================
   Shahd Mohamed - portfolio
   Only the moving parts live here: the START menu, the fade-in
   of each level, the avatar (head turn, eye follow, blink) and
   the big picture that opens when you tap a drawing.
   You do not need to touch this file to change text or colors.
   ============================================================ */
(function () {
  'use strict';

  /* ---------- 1. the START menu ---------- */
  var startBtn = document.getElementById('startBtn');
  var menu = document.getElementById('menu');

  function closeMenu() {
    menu.hidden = true;
    startBtn.setAttribute('aria-expanded', 'false');
  }

  startBtn.addEventListener('click', function (event) {
    event.stopPropagation();
    var opening = menu.hidden;
    menu.hidden = !opening;
    startBtn.setAttribute('aria-expanded', opening ? 'true' : 'false');
  });

  menu.addEventListener('click', function (event) {
    if (event.target.closest('a')) closeMenu();
  });

  document.addEventListener('click', function (event) {
    if (!menu.hidden && !menu.contains(event.target) && event.target !== startBtn) closeMenu();
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') closeMenu();
  });

  /* ---------- 2. each level fades in as it scrolls into view ---------- */
  var reveals = [].slice.call(document.querySelectorAll('.pf-reveal'));

  reveals.forEach(function (el) {
    var delay = el.getAttribute('data-delay');
    if (delay) el.style.transitionDelay = delay + 'ms';
  });

  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });
    reveals.forEach(function (el) { observer.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- 3. the avatar ----------
     Five pictures of the same head: front, left, right, up, down.
     The cursor picks which one shows; the pupils drift with it and
     the eyelids close now and then. */
  var stage = document.getElementById('stage');
  var portrait = document.getElementById('portrait');
  var glow = document.getElementById('glow');
  var svg = document.getElementById('avatarSvg');
  var poseEls = [].slice.call(document.querySelectorAll('.pf-pose'));
  var byName = {};
  poseEls.forEach(function (group) { byName[group.getAttribute('data-pose')] = group; });

  var target = { x: 0, y: 0 };   // where the cursor is, from -1 to 1
  var cur = { x: 0, y: 0 };      // smoothed so the head eases over
  var gaze = { x: 0, y: 0 };     // pupils, a little faster than the head
  var blink = { next: 1800 + Math.random() * 2000, start: -1 };
  var pose = 'front';

  function clamp(value, low, high) { return Math.max(low, Math.min(high, value)); }

  function pickPose(x, y) {
    if (Math.abs(x) < 0.3 && Math.abs(y) < 0.3) return 'front';
    if (Math.abs(x) >= Math.abs(y)) return x < 0 ? 'left' : 'right';
    return y < 0 ? 'up' : 'down';
  }

  function setPose(name) {
    if (name === pose) return;
    pose = name;
    poseEls.forEach(function (group) { group.classList.toggle('is-on', group === byName[name]); });
  }

  window.addEventListener('pointermove', function (event) {
    var box = stage.getBoundingClientRect();
    var cx = box.left + box.width / 2;
    var cy = box.top + box.height * 0.4;
    target.x = clamp((event.clientX - cx) / 450, -1, 1);
    target.y = clamp((event.clientY - cy) / 350, -1, 1);
  });

  document.addEventListener('pointerleave', function () {
    target.x = 0;
    target.y = 0;
  });

  var irises = [].slice.call(svg.querySelectorAll('[data-iris]'));
  var lids = [].slice.call(svg.querySelectorAll('[data-lid]'));
  var lashes = [].slice.call(svg.querySelectorAll('[data-lash]'));

  function tick(time) {
    cur.x += (target.x - cur.x) * 0.08;
    cur.y += (target.y - cur.y) * 0.08;

    // a slow breathing sway, so the head is never completely still
    var idleX = Math.sin(time / 1800) * 0.18;
    var idleY = Math.cos(time / 2300) * 0.12;
    var x = cur.x + idleX;
    var y = cur.y + idleY;

    portrait.style.transform = 'perspective(900px) rotateY(' + (x * 10) + 'deg) rotateX(' + (-y * 7) + 'deg)'
      + ' translate(' + (x * 8) + 'px,' + (y * 6 + Math.sin(time / 1400) * 4) + 'px)';
    glow.style.transform = 'translate(' + (x * 70) + 'px,' + (y * 45) + 'px)';

    gaze.x += (target.x - gaze.x) * 0.22;
    gaze.y += (target.y - gaze.y) * 0.22;
    var gx = clamp(gaze.x + idleX * 0.5, -1, 1) * 7;
    var gy = clamp(gaze.y + idleY * 0.5, -1, 1) * 4.5;
    irises.forEach(function (el) {
      el.setAttribute('transform', 'translate(' + gx.toFixed(2) + ' ' + gy.toFixed(2) + ')');
    });

    // blink: a random pause, then about 170 ms to close and open
    var lid = 0;
    if (blink.start < 0 && time > blink.next) blink.start = time;
    if (blink.start >= 0) {
      var k = (time - blink.start) / 170;
      if (k >= 1) {
        blink.start = -1;
        blink.next = time + 2500 + Math.random() * 3500 + (Math.random() < 0.2 ? 250 : 0);
      } else {
        lid = 1 - Math.abs(2 * k - 1);
      }
    }

    lids.forEach(function (el) {
      var ry = Number(el.dataset.lid);
      var cy = Number(el.dataset.cy);
      el.setAttribute('height', String(Math.max(0, 2 * ry * 1.25 * lid)));
      el.setAttribute('y', String(cy - ry * 1.25));
    });

    lashes.forEach(function (el) {
      var ry = Number(el.dataset.lash);
      var cy = Number(el.dataset.cy);
      el.setAttribute('y', String(cy - ry * 1.25 + 2 * ry * 1.25 * lid - 2));
      el.setAttribute('opacity', lid > 0.02 ? '1' : '0');
    });

    setPose(pickPose(cur.x, cur.y));
    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);

  /* ---------- 4. the lightbox ---------- */
  var dlg = document.getElementById('lightbox');
  var dlgImg = document.getElementById('lightboxImg');

  [].slice.call(document.querySelectorAll('.pf-cert, .pf-frame')).forEach(function (button) {
    button.addEventListener('click', function () {
      dlgImg.src = button.getAttribute('data-src');
      dlgImg.alt = button.getAttribute('data-alt') || '';
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    });
  });

  document.getElementById('lightboxClose').addEventListener('click', function () {
    dlg.close();
  });

  dlg.addEventListener('click', function (event) {
    if (event.target === dlg) dlg.close();
  });
})();
