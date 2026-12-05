/* Efek suara ASAS SMAN 5 2026 — dibuat langsung dengan Web Audio, tanpa file audio.
   Pemakaian di halaman: SFX.play('ok' | 'bad' | 'flip' | 'done' | 'undo' | 'finish' | 'tap').
   Klik tombol/link biasa otomatis berbunyi 'tap' kecuali halaman sudah memutar suara lain. */
(function () {
  if (window.SFX) return;
  var KEY = 'asasSfx', ctx = null, master = null, last = 0;
  var on = true;
  // ikut pengaturan halaman Fisika (kunci 'asasfis-mute') kalau di sini belum pernah diatur
  try { var v = localStorage.getItem(KEY); on = v ? v !== 'off' : localStorage.getItem('asasfis-mute') !== '1'; } catch (e) {}

  function audio() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch (e) { return null; }
      master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
    return ctx;
  }
  // satu nada: frekuensi awal→akhir, mulai (detik dari sekarang), durasi, volume, bentuk gelombang
  function tone(f1, f2, start, dur, vol, type) {
    var t = ctx.currentTime + start, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f1, t);
    if (f2 !== f1) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }
  var SOUNDS = {
    tap:    function () { tone(620, 520, 0, 0.05, 0.10, 'sine'); },
    flip:   function () { tone(320, 760, 0, 0.11, 0.12, 'triangle'); },
    ok:     function () { tone(660, 660, 0, 0.09, 0.22, 'triangle'); tone(990, 990, 0.09, 0.18, 0.22, 'triangle'); },
    bad:    function () { tone(260, 240, 0, 0.12, 0.13, 'square'); tone(185, 170, 0.12, 0.22, 0.13, 'square'); },
    done:   function () { tone(523, 523, 0, 0.08, 0.18, 'triangle'); tone(659, 659, 0.07, 0.08, 0.18, 'triangle'); tone(784, 784, 0.14, 0.2, 0.2, 'triangle'); },
    undo:   function () { tone(520, 360, 0, 0.12, 0.10, 'sine'); },
    finish: function () { [523, 659, 784].forEach(function (f, i) { tone(f, f, i * 0.11, 0.12, 0.2, 'triangle'); });
                          [523, 659, 784, 1047].forEach(function (f) { tone(f, f, 0.36, 0.6, 0.12, 'triangle'); }); }
  };

  var SFX = {
    play: function (name) {
      last = Date.now();
      if (!on || document.hidden || !SOUNDS[name] || !audio()) return;
      try { SOUNDS[name](); } catch (e) {}
    },
    get enabled() { return on; },
    set: function (v) { on = !!v; try { localStorage.setItem(KEY, on ? 'on' : 'off'); localStorage.setItem('asasfis-mute', on ? '0' : '1'); } catch (e) {} paint(); }
  };
  window.SFX = SFX;

  // bunyi 'tap' untuk klik biasa, kecuali halaman baru saja memutar suara lain di klik yang sama
  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('button,a[href],summary,[role="button"]');
    if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true' || el.id === 'sfxBtn') return;
    if (Date.now() - last < 120) return;
    SFX.play('tap');
  });

  // tombol nyala/mati suara
  var btn, css = document.createElement('style');
  css.textContent = '#sfxBtn{position:fixed;left:max(12px,env(safe-area-inset-left));bottom:max(12px,env(safe-area-inset-bottom));z-index:60;width:40px;height:40px;border-radius:50%;border:1px solid rgba(255,255,255,.25);background:rgba(20,20,20,.72);color:#fff;display:grid;place-items:center;cursor:pointer;padding:0;box-shadow:0 4px 14px rgba(0,0,0,.25);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}' +
    '#sfxBtn:focus-visible{outline:3px solid #f2c230;outline-offset:2px}#sfxBtn svg{width:20px;height:20px}#sfxBtn:hover{background:rgba(20,20,20,.9)}' +
    '@media print{#sfxBtn{display:none}}';
  function paint() {
    if (!btn) return;
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.setAttribute('aria-label', on ? 'Matikan efek suara' : 'Nyalakan efek suara');
    btn.title = on ? 'Efek suara: nyala' : 'Efek suara: mati';
    btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor"/>' +
      (on ? '<path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>' : '<path d="m16 9 6 6"/><path d="m22 9-6 6"/>') + '</svg>';
  }
  function mount() {
    document.head.appendChild(css);
    btn = document.createElement('button');
    btn.id = 'sfxBtn'; btn.type = 'button';
    btn.addEventListener('click', function () { SFX.set(!on); if (on) SFX.play('ok'); });
    document.body.appendChild(btn); paint();
    // ruang di ujung bawah halaman supaya tombol tidak menutupi teks terakhir
    var kids = [].slice.call(document.body.children).filter(function (el) { return el !== btn && !/^(SCRIPT|STYLE|TEMPLATE)$/.test(el.tagName) && getComputedStyle(el).display !== 'none' && getComputedStyle(el).position !== 'fixed'; });
    var lastEl = kids[kids.length - 1];
    if (lastEl) lastEl.style.paddingBottom = 'calc(' + (getComputedStyle(lastEl).paddingBottom || '0px') + ' + 52px)';
  }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();
