/* Phone layout helpers (liangforstudy fork). CSS lives in styles.css under
 * "Phone layout". Does nothing visible on desktop.
 *  - Moves the 9 menus into a drop-down sheet opened by a "Menu" button.
 *  - Keeps --mbh (top bar height) up to date for the CSS.
 *  - When the touch pad is showing on a phone, adds a drag bar between the
 *    game screens and the pad; the split % is saved in localStorage.
 */
(() => {
  const root = document.documentElement;
  const bar = document.querySelector('.menubar');
  if (!bar) return;
  const phone = () => matchMedia('(max-width: 900px), (pointer: coarse)').matches;

  // ---- Menu sheet ----
  const setMbh = () => document.documentElement.style.setProperty('--mbh', bar.getBoundingClientRect().bottom + 'px');
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'menu-toggle';
  toggle.setAttribute('aria-expanded', 'false');
  toggle.innerHTML = '<span aria-hidden="true">&#9776;</span> Menu';
  const sheet = document.createElement('div');
  sheet.className = 'menu-sheet';
  const menus = [...bar.querySelectorAll(':scope > .menu')];
  bar.insertBefore(toggle, menus[0]);

  function place() {
    // Phone: menus live in the sheet. Desktop: back in the bar as before.
    if (phone()) {
      if (sheet.parentNode !== bar) bar.insertBefore(sheet, toggle.nextSibling);
      menus.forEach((m) => sheet.appendChild(m));
    } else {
      menus.forEach((m) => bar.insertBefore(m, sheet.parentNode === bar ? sheet : toggle.nextSibling));
      sheet.remove();
      setOpen(false);
    }
  }
  function setOpen(on) {
    setMbh();
    document.body.classList.toggle('menu-open', on);
    toggle.setAttribute('aria-expanded', String(on));
    if (!on) menus.forEach((m) => m.removeAttribute('open'));
  }
  toggle.addEventListener('click', (e) => {
    e.stopPropagation();
    setOpen(!document.body.classList.contains('menu-open'));
  });
  // Tap outside the sheet closes it; picking a menu action closes it too.
  document.addEventListener('pointerdown', (e) => {
    if (!document.body.classList.contains('menu-open')) return;
    if (sheet.contains(e.target) || toggle.contains(e.target)) return;
    setOpen(false);
  }, true);
  sheet.addEventListener('click', (e) => {
    const b = e.target.closest('.menu-items button');
    if (b && !b.disabled) setTimeout(() => setOpen(false), 0);
  });

  // ---- Bottom edge of the top bar, for the CSS ----
  const ro = new ResizeObserver(setMbh);
  ro.observe(bar);
  const note = document.getElementById('hosted-note');
  if (note) { ro.observe(note); new MutationObserver(setMbh).observe(note, { attributes: true }); }

  // ---- Screens / touch pad split ----
  const pad = document.getElementById('touch-controls');
  const split = document.createElement('div');
  split.className = 'split-bar';
  split.setAttribute('role', 'separator');
  split.setAttribute('aria-label', 'Drag to resize the game screens');
  document.body.appendChild(split);
  const KEY = 'mgbaSplitscreen.phoneSplitPct';
  let pct = 50;
  try {
    const s = parseFloat(localStorage.getItem(KEY));
    if (s >= 15 && s <= 85) pct = s;
  } catch (e) {}
  const kick = () => dispatchEvent(new Event('resize'));
  // Keep at least PAD_MIN px for the touch pad so no buttons get cut off.
  const PAD_MIN = 330;
  const maxPct = () => Math.max(15, Math.min(85, ((innerHeight - 44 - PAD_MIN) / innerHeight) * 100));
  const setPct = (p) => root.style.setProperty('--sp', Math.min(p, maxPct()) + 'dvh');
  setPct(pct);

  function updateSplit() {
    const on = phone() && pad && !pad.hidden;
    if (root.classList.contains('phone-split') !== on) {
      root.classList.toggle('phone-split', on);
      kick();
    }
  }
  if (pad) new MutationObserver(updateSplit).observe(pad, { attributes: true, attributeFilter: ['hidden'] });

  let drag = false;
  split.addEventListener('pointerdown', (e) => {
    drag = true;
    split.classList.add('dragging');
    split.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  split.addEventListener('pointermove', (e) => {
    if (!drag) return;
    pct = Math.max(15, Math.min(maxPct(), ((e.clientY - 22) / innerHeight) * 100));
    setPct(pct);
    kick();
  });
  const end = () => {
    if (!drag) return;
    drag = false;
    split.classList.remove('dragging');
    try { localStorage.setItem(KEY, String(pct)); } catch (e) {}
  };
  split.addEventListener('pointerup', end);
  split.addEventListener('pointercancel', end);

  let wasPhone = null;
  function onResize(e) {
    if (e && !e.isTrusted) return;
    if (phone() !== wasPhone) { wasPhone = phone(); place(); }
    setPct(pct);
    updateSplit();
    setMbh();
  }
  addEventListener('resize', onResize);
  onResize();
})();
