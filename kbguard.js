/* kbguard.js - the editor keyboard only opens when you tap the code area.
   Scripts that focus the editor (undo, search, switching files, tools...)
   no longer pop the keyboard up, and once you close the keyboard it stays
   closed until you tap the code again. */
(function () {
  'use strict';

  if (!('ontouchstart' in window)) return; /* phones and tablets only */

  var ta = document.getElementById('editorTextarea');
  if (!ta) return;

  var vv = window.visualViewport;
  var sx = 0, sy = 0, t0 = 0, moved = false;
  var base = 0, kbOpen = false;

  function cur() { return vv ? vv.height : window.innerHeight; }
  function arm() { ta.setAttribute('inputmode', 'none'); }   /* keyboard blocked */
  function allow() { ta.setAttribute('inputmode', 'text'); } /* keyboard allowed */

  arm();

  /* a blur always blocks the keyboard again */
  ta.addEventListener('blur', function () { arm(); kbOpen = false; });

  ta.addEventListener('focus', function () { base = cur(); });

  /* a real tap (not a scroll or a long press) allows the keyboard */
  ta.addEventListener('touchstart', function (e) {
    var t = e.touches[0];
    sx = t.clientX; sy = t.clientY; t0 = Date.now(); moved = false;
  }, { passive: true });

  ta.addEventListener('touchmove', function (e) {
    var t = e.touches[0];
    if (Math.abs(t.clientX - sx) > 10 || Math.abs(t.clientY - sy) > 10) moved = true;
  }, { passive: true });

  ta.addEventListener('touchend', function () {
    if (moved || Date.now() - t0 > 600) return;
    var a = ta.selectionStart, b = ta.selectionEnd;
    allow();
    if (document.activeElement === ta) {
      /* already focused but the keyboard was closed: focus again so it reopens */
      ta.blur();
      allow();
      ta.focus({ preventScroll: true });
      try { ta.setSelectionRange(a, b); } catch (e) {}
    }
  }, { passive: true });

  /* the keyboard was closed (for example with the back button) while the
     editor still had focus: let go of focus so it stays closed */
  function onResize() {
    if (document.activeElement !== ta) { kbOpen = false; return; }
    var open = cur() < base - 120;
    if (kbOpen && !open) { arm(); ta.blur(); }
    kbOpen = open;
  }
  if (vv) vv.addEventListener('resize', onResize);
  else window.addEventListener('resize', onResize);
})();
