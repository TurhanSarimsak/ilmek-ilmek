/* İlmek İlmek — Piksel Örgü Şeması Oluşturucu
 * Made by Turhan Sarımsak
 * Saf JavaScript, kütüphane yok.
 */
(function () {
  'use strict';

  /* ---------- Yardımcılar ---------- */
  const $ = (id) => document.getElementById(id);
  const el = {};
['dropZone', 'fileInput', 'previewImg', 'photoPicked', 'widthInput', 'heightInput', 'lockRatio', 'fitMode', 'fitWrap', 'sizeNote', 'colorsInput', 'colorsOut',
    'brightnessInput', 'contrastInput', 'ditherInput', 'symbolsInput', 'gridInput', 'numbersInput',
    'stitchType', 'generateBtn', 'zoomIn', 'zoomOut', 'fitBtn', 'downloadPng', 'downloadSvg', 'printBtn',
    'saveProject', 'exportJson', 'importFile', 'exportBtn', 'exportMenu',
    'chartWrap', 'chartCanvas', 'stats', 'legend', 'instructions',
    'toast', 'undoBtn', 'redoBtn', 'currentSwatch', 'currentName',
    'trackToggle', 'trackSetBtn', 'trackBright', 'trackBar', 'trackUp', 'trackDown', 'trackKind', 'trackNum', 'trackSub', 'trackBarSet',
    'trackPanel', 'trackDlg', 'trPos', 'trExample', 'fsExit',
    'blankW', 'blankH', 'blankBtn', 'blankNote',
    'startView', 'editorView', 'sideNav', 'navToggle', 'topTitle', 'topUpload', 'crumbCurrent', 'projectsList',
    'tileSaved', 'tileSavedDesc', 'tileCurrent', 'settingsForm', 'settingsSlotWizard', 'settingsSlotEditor',
    'wizPreview', 'wizStats', 'colorMode', 'colorsField', 'backBtn', 'chartTitle', 'toggleRight', 'backdrop', 'settingsBtn', 'settingsDrawer', 'settingsClose',
    'stripColors', 'stripAdd', 'stripPalette', 'paletteDlg', 'palAdd', 'palMoreBtn', 'palMoreMenu', 'palBody',
    'editDlg', 'editTitle', 'edClose', 'edSwatch', 'edPrevName', 'edPrevMeta', 'edAbbr', 'edName', 'presetGrid', 'svBox', 'svDot',
    'hueBar', 'hueDot', 'edHex', 'symGrid', 'edSym', 'edMerge', 'edDelete', 'edCancel', 'edApply',
    'aidaInput', 'strandsInput', 'fabricInput', 'lookInput', 'lookBtn', 'pageTitle', 'tileXsSaved', 'tileXsSavedDesc'
  ].forEach((id) => { el[id] = $(id); });
  const on = (node, ev, fn, opts) => { if (node) node.addEventListener(ev, fn, opts); };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const num = (node, def) => { const v = node ? parseFloat(node.value) : NaN; return isNaN(v) ? def : v; };
  const checked = (node, def) => (node ? !!node.checked : def);
  const fmt = (n) => n.toLocaleString('tr-TR');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hex = (c) => '#' + [c.r, c.g, c.b].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();
  const parseHex = (h) => ({ r: parseInt(h.slice(1, 3), 16), g: parseInt(h.slice(3, 5), 16), b: parseInt(h.slice(5, 7), 16) });
  const lum = (c) => 0.299 * c.r + 0.587 * c.g + 0.114 * c.b;
  const isField = (t) => t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

  let toastTimer = null;
  function toast(msg) {
    if (!el.toast) return;
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('show'), 2500);
  }

  function download(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  /* ---------- Sabitler ---------- */
  const ROWS_FACTOR = { sc: 1, hdc: 0.8, c2c: 1, tss: 1.2, filet: 1, xs: 1 };
  const CM_PER_STITCH = { sc: 3, hdc: 4, c2c: 10, tss: 3, filet: 12 };
  // Bir ilmeğin yaklaşık genişlik × yüksekliği (cm)
  const SIZE_CM = { sc: [0.6, 0.55], hdc: [0.6, 0.75], c2c: [1.3, 1.3], tss: [0.6, 0.5], filet: [1.2, 1.2] };
  const STITCH_NAMES = { sc: 'Sık iğne', hdc: 'Yarım çubuk', c2c: 'Köşeden köşeye (C2C)', tss: 'Tunus işi', filet: 'Filet', xs: 'Kanaviçe' };
  const SYMBOLS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const STORE_TRACK = 'ilmek-ilmek-takip';
  const STORE_PROJECT = 'ilmek-ilmek-proje';
  const STORE_XS = 'ilmek-ilmek-kanavice';
  const UNDO_LIMIT = 50;
  const MAX_COLORS = 250;
  const HIGHLIGHT = '#D6336C';
  // Sıra takibi varsayılanları (Stitch Fiddle "Progress tracker" gibi)
  const TR_DEFAULT = {
    on: false, mode: 'row', frame: 'black', dim: 'done', dark: 0.55, panel: 'none',
    keep: true, autoNext: true, click: 'set', vdir: 'up', hdir: 'alt-rtl'
  };
  // Kanaviçe şeması kitap gibi okunur: üstten alta, soldan sağa
  const trDefaults = () => Object.assign({}, TR_DEFAULT, isXS() ? { vdir: 'down', hdir: 'ltr' } : {});
  const TR_DARK_STEPS = [0.3, 0.45, 0.6, 0.75];

  const COLOR_NAMES = [
    ['Beyaz', 255, 255, 255], ['Siyah', 20, 20, 20], ['Kırmızı', 210, 30, 40], ['Bordo', 120, 20, 35],
    ['Pembe', 240, 120, 170], ['Açık Pembe', 250, 200, 215], ['Turuncu', 245, 130, 30], ['Sarı', 250, 220, 40],
    ['Hardal', 200, 160, 40], ['Krem', 250, 240, 210], ['Bej', 220, 200, 165], ['Kahverengi', 110, 70, 40],
    ['Açık Kahve', 170, 120, 80], ['Yeşil', 40, 150, 60], ['Açık Yeşil', 150, 215, 110], ['Haki', 140, 135, 90],
    ['Mint', 170, 230, 200], ['Lacivert', 25, 35, 90], ['Mavi', 40, 100, 200], ['Açık Mavi', 150, 200, 240],
    ['Turkuaz', 40, 190, 190], ['Mor', 110, 50, 150], ['Lila', 190, 160, 220], ['Gri', 128, 128, 128],
    ['Açık Gri', 200, 200, 200], ['Koyu Gri', 70, 70, 70], ['Somon', 250, 140, 115], ['Fuşya', 220, 40, 140],
    ['Ten', 240, 200, 170], ['Zeytin', 110, 115, 40]
  ];

  /* ---------- Durum ---------- */
  const state = {
    img: null,
    src: null,           // kaydetmek için küçültülmüş fotoğraf (dataURL)
    grid: null,          // Uint8Array, palet indeksleri
    palette: [],         // {r,g,b,hex,abbr,name,sym,count}: abbr talimatta, sym şemada, name lejantta
    W: 0, H: 0,
    cell: 14,
    cur: 0,              // takip edilen sıra / çapraz (0 tabanlı, örme sırasına göre)
    st: 0,               // sıra içindeki ilmek (örme yönünde 0 tabanlı)
    tr: Object.assign({}, TR_DEFAULT),
    selected: 0,
    tool: null,          // 'pen' | 'fill' | 'pick' | null
    undo: [], redo: [],
    edited: false,
    warnedEdit: false,
    layout: { m: 0, cell: 14 },
    painting: false,
    strokeChanged: false,
    view: 'start'
  };

  const mq = window.matchMedia ? window.matchMedia('screen and (max-width: 768px)') : { matches: false };
  const isMobile = () => mq.matches;
  // Tablet ve telefon: Talimat paneli üstte açılan çekmece olur
  const mqCompact = window.matchMedia ? window.matchMedia('screen and (max-width: 1180px)') : { matches: false };
  const isCompact = () => mqCompact.matches;
  const coarse = () => !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);

  /* ---------- Renk uzayı ---------- */
  function srgbToLin(v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  const LIN = new Float32Array(256);
  for (let i = 0; i < 256; i++) LIN[i] = srgbToLin(i);
  function fLab(t) { return t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; }
  function rgb2lab(r, g, b, out, o) {
    r = LIN[clamp(Math.round(r), 0, 255)]; g = LIN[clamp(Math.round(g), 0, 255)]; b = LIN[clamp(Math.round(b), 0, 255)];
    const x = fLab((r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047);
    const y = fLab(r * 0.2126 + g * 0.7152 + b * 0.0722);
    const z = fLab((r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883);
    out[o] = 116 * y - 16; out[o + 1] = 500 * (x - y); out[o + 2] = 200 * (y - z);
  }
  const NAME_LAB = COLOR_NAMES.map((c) => { const a = [0, 0, 0]; rgb2lab(c[1], c[2], c[3], a, 0); return a; });
  function colorName(c) {
    const a = [0, 0, 0]; rgb2lab(c.r, c.g, c.b, a, 0);
    let best = 0, bd = Infinity;
    NAME_LAB.forEach((l, i) => {
      const d = (a[0] - l[0]) ** 2 + (a[1] - l[1]) ** 2 + (a[2] - l[2]) ** 2;
      if (d < bd) { bd = d; best = i; }
    });
    return COLOR_NAMES[best][0];
  }

  /* ---------- Boyut ---------- */
  function stitch() { return (el.stitchType && ROWS_FACTOR[el.stitchType.value] !== undefined) ? el.stitchType.value : 'sc'; }
  function isFilet() { return stitch() === 'filet'; }

  /* ---------- Kanaviçe ---------- */
  function isXS() { return stitch() === 'xs'; }
  const unit = () => (isXS() ? 'çarpı' : 'ilmek');
  const aida = () => clamp(Math.round(num(el.aidaInput, 14)), 6, 40);
  function sizeCm() { const a = 2.54 / aida(); return isXS() ? [a, a] : SIZE_CM[stitch()]; }
  const cm1 = (v) => v.toFixed(1).replace('.', ',');
  function sizeText(W, H) {
    const s = sizeCm();
    return isXS() ? cm1(W * s[0]) + ' × ' + cm1(H * s[1]) + ' cm' : Math.round(W * s[0]) + ' × ' + Math.round(H * s[1]) + ' cm';
  }
  // Boş kumaş kalacak renk: beyaza yakın en açık renk (yoksa -1)
  function fabricIdx() {
    if (!isXS() || !state.palette.length || !checked(el.fabricInput, true)) return -1;
    const i = emptyIdx();
    return lum(state.palette[i]) > 225 ? i : -1;
  }
  function stitchTotal() {
    const f = fabricIdx();
    return state.W * state.H - (f >= 0 ? state.palette[f].count : 0);
  }
  // Bir çarpı ≈ önde 2 çapraz + arkada 2 düz geçiş; %30 pay. Çile: 8 m, 6 kat.
  function skeins(count) {
    const cm = count * (2.54 / aida()) * (2 * Math.SQRT2 + 2) * 1.3 * clamp(num(el.strandsInput, 2), 1, 6) / 6;
    return count ? Math.max(1, Math.ceil(cm / 800)) : 0;
  }
  function yarnText(count) { return isXS() ? '~' + fmt(skeins(count)) + ' çile' : '~' + meters(count) + ' m'; }
  function yarnTotal() {
    if (!isXS()) return '~' + meters(state.W * state.H) + ' m iplik';
    const f = fabricIdx();
    return '~' + fmt(state.palette.reduce((a, c, i) => a + (i === f ? 0 : skeins(c.count)), 0)) + ' çile iplik';
  }

  // Bölümler (örgü / kanaviçe) kendi ayarlarını hatırlar
  const CRAFT_KEYS = ['stitchType', 'colorMode', 'colorsInput', 'widthInput', 'symbolsInput', 'lookInput'];
  const craftPrefs = {
    orgu: null,
    kanavice: { stitchType: 'xs', colorMode: 'color', colorsInput: '12', widthInput: '80', symbolsInput: true, lookInput: false }
  };
  let chartCraft = 'orgu'; // açık şema hangi bölüme ait
  const craft = () => (isXS() ? 'kanavice' : 'orgu');
  function setCraft(name) {
    if (name !== craft()) {
      const old = {};
      CRAFT_KEYS.forEach((k) => { const n = el[k]; if (n) old[k] = n.type === 'checkbox' ? n.checked : n.value; });
      craftPrefs[craft()] = old;
      clearTimeout(debounceTimer);
      const p = craftPrefs[name] || { stitchType: 'sc', symbolsInput: false, lookInput: false };
      Object.keys(p).forEach((k) => { const n = el[k]; if (n) { if (n.type === 'checkbox') n.checked = p[k]; else n.value = p[k]; } });
    }
    craftUI();
  }
  function craftUI() {
    const xs = isXS();
    document.body.classList.toggle('craft-xs', xs);
    document.querySelectorAll('.u-name').forEach((n) => { n.textContent = unit(); });
    if (el.pageTitle) el.pageTitle.textContent = currentStep === 'start' ? 'Yeni şema oluştur' : xs ? 'Yeni kanaviçe şeması' : 'Yeni örgü şeması';
    if (el.lookBtn) {
      el.lookBtn.setAttribute('aria-pressed', String(checked(el.lookInput, false)));
      const l = el.lookBtn.querySelector('.lbl'); if (l) l.textContent = xs ? 'Çarpı görünümü' : 'İlmek görünümü';
      el.lookBtn.title = (xs ? 'Çarpıları' : 'İlmekleri') + ' göster (V)';
    }
    updateHeightOut();
  }
  function gridSize() {
    const W = clamp(Math.round(num(el.widthInput, 50)), 10, 200);
    if (!state.img) return { W, H: 0 };
    if (!locked()) return { W, H: clamp(Math.round(num(el.heightInput, W)), 5, 200) };
    const H = clamp(Math.round(W * (state.img.height / state.img.width) * ROWS_FACTOR[stitch()]), 1, 200);
    return { W, H };
  }
  function locked() { return !el.lockRatio || el.lockRatio.checked; }
  // Oran kilitliyken yükseklik değişirse genişliği hesapla
  function widthFromHeight() {
    if (!state.img || !locked()) return;
    const H = clamp(Math.round(num(el.heightInput, 38)), 5, 200);
    el.widthInput.value = clamp(Math.round(H / ((state.img.height / state.img.width) * ROWS_FACTOR[stitch()])), 10, 200);
  }
  function updateHeightOut() {
    const { W, H } = gridSize();
    if (el.sizeNote) {
      const s = sizeCm(), u = unit();
      el.sizeNote.textContent = H ? W + ' ' + u + ' × ' + H + ' sıra · toplam ' + fmt(W * H) + ' ' + u + ' · yaklaşık ' + sizeText(W, H) +
        // Çerçeve için her kenarda 7 cm pay
        (isXS() ? ' · kesilecek kumaş en az ' + Math.ceil(W * s[0] + 14) + ' × ' + Math.ceil(H * s[1] + 14) + ' cm' : '') : '';
    }
    if (el.heightInput && locked() && H && document.activeElement !== el.heightInput) el.heightInput.value = H;
    if (el.fitWrap) el.fitWrap.hidden = locked();
    if (el.colorsOut) el.colorsOut.textContent = isFilet() ? '2' : String(num(el.colorsInput, 8));
    if (el.colorsField) el.colorsField.hidden = isBW() || isFilet();
  }

  /* ---------- Görsel yükleme ---------- */
  function shrinkToDataUrl(img, max) {
    const s = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.width * s)); c.height = Math.max(1, Math.round(img.height * s));
    const cx = c.getContext('2d');
    cx.fillStyle = '#fff'; cx.fillRect(0, 0, c.width, c.height);
    cx.imageSmoothingQuality = 'high';
    cx.drawImage(img, 0, 0, c.width, c.height);
    try { return c.toDataURL('image/jpeg', 0.85); } catch (e) { return null; }
  }

  function loadFile(file) {
    if (!file || !/^image\//.test(file.type)) { toast('Bu bir görsel dosyası değil. JPG, PNG ya da WEBP dene.'); return; }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      state.img = img;
      state.src = shrinkToDataUrl(img, 400);
      if (el.previewImg) { el.previewImg.src = url; el.previewImg.hidden = false; }
      if (el.photoPicked) el.photoPicked.hidden = false;
      state.edited = false; state.warnedEdit = false;
      if (el.chartTitle) el.chartTitle.value = titleFromFile(file.name);
      document.body.classList.add('has-photo');
      updateHeightOut();
      generate();
      state.undo = []; state.redo = [];
      if (isEditor()) { updateToolbar(); toast('Yeni fotoğraf yüklendi'); }
      else { showStep('settings'); toast('Fotoğraf yüklendi, ayarları seç'); }
    };
    img.onerror = () => toast('Bu görsel açılamadı, başka bir dosya dene');
    img.src = url;
  }

  /* ---------- Görsel işleme ---------- */
  function sampleImage(W, H) {
    let src = state.img, sw = src.width, sh = src.height;
    // Oran serbest + kırp modu: hedef orana göre ortadan kırp
    if (!locked() && (!el.fitMode || el.fitMode.value === 'crop')) {
      const want = H / (W * ROWS_FACTOR[stitch()]); // hedef görsel oranı (y/x)
      let cw = sw, ch = sh;
      if (sh / sw > want) ch = Math.round(sw * want); else cw = Math.round(sh / want);
      const c = document.createElement('canvas'); c.width = Math.max(1, cw); c.height = Math.max(1, ch);
      const cx = c.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cw, ch);
      cx.drawImage(src, Math.round((sw - cw) / 2), Math.round((sh - ch) / 2), cw, ch, 0, 0, cw, ch);
      src = c; sw = cw; sh = ch;
    }
    // Kademeli küçültme: alan ortalamasına yakın sonuç
    while (sw > W * 2 && sh > H * 2) {
      const nw = Math.max(W, Math.floor(sw / 2)), nh = Math.max(H, Math.floor(sh / 2));
      const c = document.createElement('canvas'); c.width = nw; c.height = nh;
      const cx = c.getContext('2d');
      cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
      if (src === state.img) { cx.fillStyle = '#fff'; cx.fillRect(0, 0, nw, nh); }
      cx.drawImage(src, 0, 0, sw, sh, 0, 0, nw, nh);
      src = c; sw = nw; sh = nh;
    }
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const cx = c.getContext('2d', { willReadFrequently: true });
    cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
    cx.fillStyle = '#fff'; cx.fillRect(0, 0, W, H);
    cx.drawImage(src, 0, 0, sw, sh, 0, 0, W, H);
    return cx.getImageData(0, 0, W, H).data;
  }

  function adjust(data, n) {
    const b = num(el.brightnessInput, 0) * 2.55;
    const c = num(el.contrastInput, 0) * 2.55;
    const f = (259 * (c + 255)) / (255 * (259 - c));
    const px = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 3; k++) px[i * 3 + k] = clamp(f * (data[i * 4 + k] - 128) + 128 + b, 0, 255);
    }
    return px;
  }

  function seededRandom(seed) {
    let s = seed >>> 0 || 1;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  function kmeans(px, n, k) {
    const lab = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) rgb2lab(px[i * 3], px[i * 3 + 1], px[i * 3 + 2], lab, i * 3);
    k = Math.min(k, n);
    const rnd = seededRandom(n * 31 + k);
    const cen = new Float32Array(k * 3);
    const dist = new Float32Array(n).fill(Infinity);
    // k-means++ başlangıç
    const first = Math.floor(rnd() * n);
    cen.set(lab.subarray(first * 3, first * 3 + 3), 0);
    for (let c = 1; c < k; c++) {
      let sum = 0;
      const p = (c - 1) * 3;
      for (let i = 0; i < n; i++) {
        const d = (lab[i * 3] - cen[p]) ** 2 + (lab[i * 3 + 1] - cen[p + 1]) ** 2 + (lab[i * 3 + 2] - cen[p + 2]) ** 2;
        if (d < dist[i]) dist[i] = d;
        sum += dist[i];
      }
      let r = rnd() * sum, pick = n - 1;
      for (let i = 0; i < n; i++) { r -= dist[i]; if (r <= 0) { pick = i; break; } }
      cen.set(lab.subarray(pick * 3, pick * 3 + 3), c * 3);
    }
    const assign = new Uint8Array(n);
    const sums = new Float64Array(k * 3), cnt = new Uint32Array(k);
    for (let it = 0; it < 10; it++) {
      sums.fill(0); cnt.fill(0);
      let changed = 0;
      for (let i = 0; i < n; i++) {
        let best = 0, bd = Infinity;
        for (let c = 0; c < k; c++) {
          const d = (lab[i * 3] - cen[c * 3]) ** 2 + (lab[i * 3 + 1] - cen[c * 3 + 1]) ** 2 + (lab[i * 3 + 2] - cen[c * 3 + 2]) ** 2;
          if (d < bd) { bd = d; best = c; }
        }
        if (assign[i] !== best || it === 0) changed++;
        assign[i] = best; cnt[best]++;
        sums[best * 3] += lab[i * 3]; sums[best * 3 + 1] += lab[i * 3 + 1]; sums[best * 3 + 2] += lab[i * 3 + 2];
      }
      for (let c = 0; c < k; c++) if (cnt[c]) for (let j = 0; j < 3; j++) cen[c * 3 + j] = sums[c * 3 + j] / cnt[c];
      if (!changed) break;
    }
    // Palet rengi = kümedeki gerçek RGB ortalaması
    const rgb = new Float64Array(k * 3); cnt.fill(0);
    for (let i = 0; i < n; i++) {
      const a = assign[i]; cnt[a]++;
      rgb[a * 3] += px[i * 3]; rgb[a * 3 + 1] += px[i * 3 + 1]; rgb[a * 3 + 2] += px[i * 3 + 2];
    }
    const pal = [];
    for (let c = 0; c < k; c++) if (cnt[c]) pal.push({ r: Math.round(rgb[c * 3] / cnt[c]), g: Math.round(rgb[c * 3 + 1] / cnt[c]), b: Math.round(rgb[c * 3 + 2] / cnt[c]) });
    return pal;
  }

  function mapPixels(px, W, H, pal, dither) {
    const n = W * H, grid = new Uint8Array(n);
    const plab = pal.map((c) => { const a = [0, 0, 0]; rgb2lab(c.r, c.g, c.b, a, 0); return a; });
    const tmp = [0, 0, 0];
    const nearest = (r, g, b) => {
      rgb2lab(r, g, b, tmp, 0);
      let best = 0, bd = Infinity;
      for (let c = 0; c < plab.length; c++) {
        const p = plab[c];
        const d = (tmp[0] - p[0]) ** 2 + (tmp[1] - p[1]) ** 2 + (tmp[2] - p[2]) ** 2;
        if (d < bd) { bd = d; best = c; }
      }
      return best;
    };
    const buf = dither ? Float32Array.from(px) : px;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = y * W + x, o = i * 3;
        const r = clamp(buf[o], 0, 255), g = clamp(buf[o + 1], 0, 255), b = clamp(buf[o + 2], 0, 255);
        const idx = nearest(r, g, b);
        grid[i] = idx;
        if (!dither) continue;
        const er = r - pal[idx].r, eg = g - pal[idx].g, eb = b - pal[idx].b;
        const spread = (dx, dy, w) => {
          const xx = x + dx, yy = y + dy;
          if (xx < 0 || xx >= W || yy >= H) return;
          const q = (yy * W + xx) * 3;
          buf[q] += er * w; buf[q + 1] += eg * w; buf[q + 2] += eb * w;
        };
        spread(1, 0, 7 / 16); spread(-1, 1, 3 / 16); spread(0, 1, 5 / 16); spread(1, 1, 1 / 16);
      }
    }
    return grid;
  }

  /* ---------- Palet ---------- */
  // Paleti sayıya göre sırala, boşları at
  function finalizePalette(grid, pal) {
    const counts = new Array(pal.length).fill(0);
    for (let i = 0; i < grid.length; i++) counts[grid[i]]++;
    const order = pal.map((_, i) => i).filter((i) => counts[i] > 0).sort((a, b) => counts[b] - counts[a]);
    const remap = new Uint8Array(pal.length);
    order.forEach((old, ni) => { remap[old] = ni; });
    for (let i = 0; i < grid.length; i++) grid[i] = remap[grid[i]];
    return order.map((old) => ({ r: pal[old].r, g: pal[old].g, b: pal[old].b }));
  }
  const firstChar = (s) => Array.from(String(s || '').trim())[0] || '';
  const cleanText = (s, max) => String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, '').trim().slice(0, max);
  function defaultAbbr(i) { return SYMBOLS[i] || String(i + 1); }
  // Eksik alanları varsayılanlarla doldur (eski kayıtlarla uyumlu)
  function decorate(c, i, count) {
    c.hex = hex(c); c.count = count || 0;
    c.abbr = cleanText(c.abbr, 6) || defaultAbbr(i);
    c.name = cleanText(c.name, 40) || colorName(c);
    c.sym = firstChar(c.sym) || firstChar(c.abbr) || '?';
    return c;
  }
  function setPalette(list) {
    state.palette = list.map((c, i) => decorate({ r: c.r, g: c.g, b: c.b, abbr: c.abbr, name: c.name, sym: c.sym }, i, 0));
  }
  const palData = () => state.palette.map((c) => ({ r: c.r, g: c.g, b: c.b, abbr: c.abbr, name: c.name, sym: c.sym }));
  // Kullanılmayan ilk harf
  function nextAbbr() {
    const used = new Set(state.palette.map((c) => c.abbr.toUpperCase()));
    for (let i = 0; i < SYMBOLS.length; i++) if (!used.has(SYMBOLS[i])) return SYMBOLS[i];
    let n = state.palette.length + 1;
    while (used.has(String(n))) n++;
    return String(n);
  }
  // Paleti yeniden düzenle: order = yeni sıradaki eski indeksler, map[eski] = yeni indeks
  function remapPalette(order, map) {
    const g = state.grid;
    for (let k = 0; k < g.length; k++) g[k] = map[g[k]];
    const sel = map[state.selected];
    state.palette = order.map((old) => state.palette[old]);
    state.selected = clamp(sel == null ? 0 : sel, 0, state.palette.length - 1);
  }
  // Rengi sil; target: ilmeklerin geçeceği renk (eski indeks) ya da -1
  function removeColor(i, target) {
    if (state.palette.length <= 1) { toast('En az bir renk kalmalı'); return false; }
    pushUndo();
    const order = [], map = [];
    state.palette.forEach((_, j) => { if (j !== i) { map[j] = order.length; order.push(j); } });
    map[i] = target >= 0 ? map[target] : 0;
    if (state.selected === i) state.selected = target >= 0 ? target : 0;
    remapPalette(order, map);
    afterEdit();
    return true;
  }
  function moveColor(i, dir) {
    const j = i + dir;
    if (j < 0 || j >= state.palette.length) return;
    pushUndo();
    const order = state.palette.map((_, k) => k), map = order.slice();
    order[i] = j; order[j] = i; map[i] = j; map[j] = i;
    remapPalette(order, map);
    afterEdit();
  }
  function sortByUsage() {
    const order = state.palette.map((_, k) => k).sort((a, b) => state.palette[b].count - state.palette[a].count || a - b);
    if (order.every((v, k) => v === k)) { toast('Renkler zaten kullanıma göre sıralı'); return; }
    pushUndo();
    const map = []; order.forEach((old, ni) => { map[old] = ni; });
    remapPalette(order, map);
    afterEdit();
    toast('Renkler kullanıma göre sıralandı');
  }
  function removeUnused() {
    const keep = state.palette.map((_, k) => k).filter((k) => state.palette[k].count > 0);
    if (keep.length === state.palette.length) { toast('Kullanılmayan renk yok'); return; }
    if (!keep.length) keep.push(0);
    pushUndo();
    const n = state.palette.length - keep.length, map = [];
    keep.forEach((old, ni) => { map[old] = ni; });
    state.palette.forEach((_, k) => { if (map[k] == null) map[k] = 0; });
    remapPalette(keep, map);
    afterEdit();
    toast(n + ' kullanılmayan renk silindi');
  }
  function resetAbbrs() {
    pushUndo();
    state.palette.forEach((c, i) => {
      const auto = c.sym === firstChar(c.abbr);
      c.abbr = defaultAbbr(i);
      if (auto) c.sym = firstChar(c.abbr);
    });
    state.edited = true;
    renderAll();
    toast('Kısaltmalar A, B, C… olarak sıfırlandı');
  }
  function recount() {
    state.palette.forEach((c) => { c.count = 0; });
    for (let i = 0; i < state.grid.length; i++) state.palette[state.grid[i]].count++;
  }
  // Filet: en açık renk "boş", diğerleri "dolu"
  function emptyIdx() {
    let best = 0;
    state.palette.forEach((c, i) => { if (lum(c) > lum(state.palette[best])) best = i; });
    return best;
  }
  function cellFill(idx, empty) {
    return isFilet() && idx === empty ? '#FFFFFF' : state.palette[idx].hex;
  }

  /* ---------- Geri al / Yinele ---------- */
  function snapshot() {
    return { W: state.W, H: state.H, grid: state.grid.slice(), pal: palData(), sel: state.selected };
  }
  function pushUndo() {
    if (!state.grid) return;
    state.undo.push(snapshot());
    if (state.undo.length > UNDO_LIMIT) state.undo.shift();
    state.redo = [];
    updateToolbar();
  }
  function restore(s) {
    state.W = s.W; state.H = s.H; state.grid = s.grid;
    setPalette(s.pal); recount();
    state.selected = clamp(s.sel != null ? s.sel : state.selected, 0, state.palette.length - 1);
    state.cur = clamp(state.cur, 0, stepCount() - 1);
    state.edited = true;
    showChart(); renderAll();
  }
  function undo() {
    if (!state.undo.length) { toast('Geri alınacak bir şey yok'); return; }
    state.redo.push(snapshot());
    restore(state.undo.pop());
  }
  function redo() {
    if (!state.redo.length) return;
    state.undo.push(snapshot());
    restore(state.redo.pop());
  }
  function afterEdit() {
    state.edited = true;
    recount();
    renderAll();
  }

  /* ---------- Oluşturma ---------- */
  // Pikselleri griye çevirir ve Otsu eşiğini orta griye kaydırır
  function bwPrepare(px, n) {
    const hist = new Float64Array(256), gray = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const v = 0.299 * px[i * 3] + 0.587 * px[i * 3 + 1] + 0.114 * px[i * 3 + 2];
      gray[i] = v; hist[Math.round(v)]++;
    }
    let sum = 0; for (let t = 0; t < 256; t++) sum += t * hist[t];
    let sB = 0, wB = 0, best = 0, T = 128;
    for (let t = 0; t < 256; t++) {
      wB += hist[t]; if (!wB) continue;
      const wF = n - wB; if (!wF) break;
      sB += t * hist[t];
      const mB = sB / wB, mF = (sum - sB) / wF, v = wB * wF * (mB - mF) * (mB - mF);
      if (v > best) { best = v; T = t + 0.5; }
    }
    // mapPixels Lab'de en yakını seçer: L=50 sınırı ≈ sRGB 119
    for (let i = 0; i < n; i++) {
      const g = clamp(gray[i] - T + 119, 0, 255);
      px[i * 3] = px[i * 3 + 1] = px[i * 3 + 2] = g;
    }
  }
  function isBW() { return !el.colorMode || el.colorMode.value !== 'color'; }
  function generate() {
    if (!state.img) { toast('Önce bir fotoğraf yükle'); return; }
    if (state.edited && !state.warnedEdit) {
      toast('Elle yaptığın düzenlemeler yeni ayarlarla gitti. Geri almak için Ctrl+Z.');
      state.warnedEdit = true;
    }
    if (state.grid && state.edited) pushUndo();
    state.edited = false;
    const { W, H } = gridSize();
    const n = W * H;
    const px = adjust(sampleImage(W, H), n);
    const bw = isBW();
    const k = isFilet() ? 2 : clamp(Math.round(num(el.colorsInput, 8)), 2, 24);
    let pal, grid;
    if (bw) {
      // Siyah-beyaz: renge değil parlaklığa bak; Otsu eşiği ile saf siyah / saf beyaz
      bwPrepare(px, n);
      pal = [{ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 }];
      grid = mapPixels(px, W, H, pal, checked(el.ditherInput, false));
    } else {
      pal = kmeans(px, n, k);
      grid = mapPixels(px, W, H, pal, checked(el.ditherInput, false));
    }
    setPalette(finalizePalette(grid, pal));
    state.grid = grid; state.W = W; state.H = H;
    recount();
    state.selected = 0;
    chartCraft = craft();
    loadTr();
    showChart();
    renderAll();
    drawPreview();
  }

  // Fotoğrafsız şema yükle (boş, hazır desen)
  function loadGrid(W, H, grid, pal, selected) {
    if (state.grid) pushUndo();
    state.img = null; state.src = null;
    if (el.photoPicked) el.photoPicked.hidden = true;
    document.body.classList.remove('has-photo');
    state.W = W; state.H = H; state.grid = grid;
    setPalette(pal); recount();
    state.selected = clamp(selected || 0, 0, state.palette.length - 1);
    state.edited = false;
    chartCraft = craft();
    loadTr();
    updateHeightOut();
    showChart(); renderAll();
  }

  function blankChart() {
    const W = clamp(Math.round(num(el.blankW, 30)), 5, 200);
    const H = clamp(Math.round(num(el.blankH, 30)), 5, 200);
    loadGrid(W, H, new Uint8Array(W * H), [{ r: 255, g: 255, b: 255 }, { r: 0, g: 0, b: 0 }], 1);
    if (el.chartTitle) el.chartTitle.value = 'Adsız şema';
    trApplyData(null);
    enterEditor(true);
    setTool('pen');
    toast(W + ' × ' + H + ' boş şema hazır, kalemle çizmeye başla');
  }

  function showChart() {
    if (el.tileCurrent) el.tileCurrent.hidden = false;
  }

  function renderAll() {
    renderLive();
    renderStats();
    if (paletteIsOpen()) renderPaletteTable();
  }
  // Renk adı / kısaltma değişince yenilenenler (palet tablosu hariç: odak kaybolmasın)
  function renderLive() {
    renderChart();
    renderStrip();
    renderLegend();
    renderInstructions();
    updateToolbar();
    updateTrackUI();
  }

  /* ---------- Adımlar (sıra / çapraz) ---------- */
  function isC2C() { return stitch() === 'c2c'; }
  function stepCount() { return state.grid ? (isC2C() ? state.W + state.H - 1 : state.H) : 0; }
  // Hücrenin ait olduğu adım (0 tabanlı)
  function stepOf(x, y) { return isC2C() ? (state.W - 1 - x) + (state.H - 1 - y) : (state.tr.vdir === 'down' ? y : state.H - 1 - y); }
  // Sıranın şemadaki satırı ve iş yönü (Yön ayarına göre)
  function rowY(s) { return state.tr.vdir === 'down' ? s : state.H - 1 - s; }
  function rowRtl(s) {
    const h = state.tr.hdir;
    return h === 'rtl' ? true : h === 'ltr' ? false : h === 'alt-ltr' ? s % 2 === 1 : s % 2 === 0;
  }

  function stepCells(s) {
    const { W, H } = state, cells = [];
    if (isC2C()) {
      // u: sağdan uzaklık, v: alttan uzaklık, u+v = s
      const uMin = Math.max(0, s - (H - 1)), uMax = Math.min(s, W - 1);
      if (s % 2 === 0) for (let u = uMin; u <= uMax; u++) cells.push([W - 1 - u, H - 1 - (s - u)]);
      else for (let u = uMax; u >= uMin; u--) cells.push([W - 1 - u, H - 1 - (s - u)]);
    } else {
      const y = rowY(s);
      if (rowRtl(s)) for (let x = W - 1; x >= 0; x--) cells.push([x, y]);
      else for (let x = 0; x < W; x++) cells.push([x, y]);
    }
    return cells;
  }

  function runs(cells) {
    const out = [];
    cells.forEach(([x, y]) => {
      const c = state.grid[y * state.W + x];
      if (out.length && out[out.length - 1].c === c) out[out.length - 1].n++;
      else out.push({ c, n: 1 });
    });
    return out;
  }
  // Filet: dolu/boş gruplarına göre
  function filetRuns(cells) {
    const empty = emptyIdx(), out = [];
    cells.forEach(([x, y]) => {
      const full = state.grid[y * state.W + x] !== empty;
      if (out.length && out[out.length - 1].full === full) out[out.length - 1].n++;
      else out.push({ full, n: 1 });
    });
    return out;
  }
  function stepDir(s) {
    if (isC2C()) return s % 2 ? 'aşağıdan yukarı' : 'yukarıdan aşağı';
    return rowRtl(s) ? 'sağdan sola' : 'soldan sağa';
  }
  function stepText(s, html, names) {
    if (isFilet()) return filetRuns(stepCells(s)).map((r) => r.n + (r.full ? ' dolu' : ' boş')).join(', ');
    const fab = fabricIdx();
    return runs(stepCells(s)).map((r) => {
      if (r.c === fab) return r.n + ' boş';
      const c = state.palette[r.c], label = names ? c.name : c.abbr;
      const dot = html ? '<span class="dot" style="background:' + c.hex + '"></span>' : '';
      return dot + r.n + ' ' + (html ? esc(label) : label);
    }).join(', ');
  }

  /* ---------- Sıra takibi: kayıt ---------- */
  function trKey() { return state.W + 'x' + state.H + ':' + chartName(); }
  function trData() { return { tr: Object.assign({}, state.tr), cur: state.cur, st: state.st }; }
  function trApplyData(d) {
    state.tr = Object.assign(trDefaults(), (d && d.tr) || {});
    state.cur = clamp((d && d.cur) | 0, 0, Math.max(0, stepCount() - 1));
    state.st = clamp((d && d.st) | 0, 0, Math.max(0, stepCells(state.cur).length - 1));
  }
  function loadTr() {
    let all = null;
    try { all = JSON.parse(localStorage.getItem(STORE_TRACK) || 'null'); } catch (e) { all = null; }
    trApplyData(all && all[trKey()]);
    state.trLastKey = trKey();
  }
  function saveTr() {
    if (!state.grid) return;
    try {
      const all = JSON.parse(localStorage.getItem(STORE_TRACK) || '{}') || {};
      delete all[trKey()];
      all[trKey()] = trData();
      state.trLastKey = trKey();
      const keys = Object.keys(all);
      while (keys.length > 30) delete all[keys.shift()];
      localStorage.setItem(STORE_TRACK, JSON.stringify(all));
    } catch (e) { /* yok say */ }
  }

  /* ---------- İlmek görünümü ---------- */
  // Şekiller 0–1 birimlik karede; canvas ve SVG aynı çizgileri kullanır: [yol, kalınlık, ton]
  const V_LOOK = [['M.17 .13L.5 .86', 0.24, 'base'], ['M.83 .13L.5 .86', 0.24, 'base'], ['M.15 .16L.45 .82', 0.05, 'light'], ['M.85 .16L.55 .82', 0.05, 'light']];
  const LOOKS = {
    sc: V_LOOK,
    hdc: [['M.08 .1H.92', 0.17, 'base'], ['M.2 .32L.5 .9', 0.25, 'base'], ['M.8 .32L.5 .9', 0.25, 'base'], ['M.1 .07H.9', 0.05, 'light']],
    tss: [['M.06 .88H.94', 0.14, 'base'], ['M.5 .1V.9', 0.36, 'base'], ['M.42 .12V.86', 0.07, 'light']],
    c2c: [['M.06 .12H.94', 0.15, 'base'], ['M.18 .2V.92', 0.17, 'base'], ['M.5 .2V.92', 0.17, 'base'], ['M.82 .2V.92', 0.17, 'base'], ['M.08 .09H.92', 0.04, 'light']],
    filet: [['M.02 .08H.98', 0.12, 'base'], ['M.12 .1V.98', 0.13, 'base'], ['M.38 .1V.98', 0.13, 'base'], ['M.64 .1V.98', 0.13, 'base'], ['M.9 .1V.98', 0.13, 'base']],
    filetEmpty: [['M.02 .08H.98', 0.12, 'base'], ['M.06 .1V.98', 0.13, 'base']],
    xs: [['M.17 .83L.83 .17', 0.27, 'dark'], ['M.17 .17L.83 .83', 0.27, 'base'], ['M.2 .15L.84 .79', 0.05, 'light']],
    xsEmpty: []
  };
  const FABRIC = { r: 247, g: 243, b: 232 };
  const mix = (c, t, k) => ({ r: Math.round(c.r + (t - c.r) * k), g: Math.round(c.g + (t - c.g) * k), b: Math.round(c.b + (t - c.b) * k) });
  const lookOn = () => checked(el.lookInput, false);
  // Bir palet renginin ilmek görünümü: zemin + çizgiler
  function lookOf(i) {
    const c = state.palette[i], s = stitch(), dark = lum(c) < 60;
    const tone = { base: hex(c), dark: hex(dark ? mix(c, 255, 0.16) : mix(c, 0, 0.2)), light: hex(mix(c, 255, dark ? 0.3 : 0.45)) };
    let shape = LOOKS[s], bg = hex(dark ? mix(c, 255, 0.2) : mix(c, 0, lum(c) > 200 ? 0.22 : 0.32));
    if (s === 'xs') {
      bg = hex(FABRIC);
      if (i === fabricIdx()) shape = LOOKS.xsEmpty;
    } else if (s === 'filet') {
      // Filet tek renk iplikle örülür: boş karede de aynı iplik
      const e = emptyIdx(), y = i === e ? state.palette.findIndex((_, k) => k !== e) : i;
      const yc = y >= 0 ? state.palette[y] : { r: 90, g: 90, b: 90 };
      tone.base = hex(yc); bg = '#FFFFFF';
      if (i === e) shape = LOOKS.filetEmpty;
    }
    return { bg, holes: s === 'xs', lines: shape.map(([d, w, t]) => ({ d, w, color: tone[t] })) };
  }
  function lookSprite(i, size) {
    const cv = document.createElement('canvas'), L = lookOf(i);
    cv.width = cv.height = size;
    const c = cv.getContext('2d');
    c.scale(size, size);
    c.fillStyle = L.bg; c.fillRect(0, 0, 1, 1);
    if (L.holes) {
      c.fillStyle = 'rgba(90,80,60,0.35)';
      [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 0.1, 0, 7); c.fill(); });
    }
    c.lineCap = 'round';
    L.lines.forEach((l) => { c.strokeStyle = l.color; c.lineWidth = l.w; c.stroke(new Path2D(l.d)); });
    return cv;
  }

  // Kalın çizgi ve numara düzeni: örgüde sağ alttan, kanaviçede sol üstten sayılır
  const boldCol = (x) => (isXS() ? x : state.W - x) % 10 === 0 || x === 0 || x === state.W;
  const boldRow = (y) => (isXS() ? y : state.H - y) % 10 === 0 || y === 0 || y === state.H;
  const rowOfNo = (r) => (isXS() ? r - 1 : state.H - r);
  const colOfNo = (c) => (isXS() ? c - 1 : state.W - c);

  /* ---------- Şema çizimi ---------- */
  // Ekran pikseline oturan hücre boyu: kenarlar iki piksel arasına düşüp bulanıklaşmasın
  function screenDpr() { return window.devicePixelRatio || 1; }
  function snapCell(c, dpr) { dpr = dpr || screenDpr(); return Math.max(1, Math.round(c * dpr)) / dpr; }
  function chartGeometry(cell, numbers) {
    const font = clamp(Math.round(cell * 0.55), 8, 13);
    const d = screenDpr(), m = numbers ? Math.ceil(Math.max(22, Math.ceil(font * 2.4)) * d) / d : 0;
    return { font, m, w: state.W * cell + m * 2, h: state.H * cell + m };
  }

  function drawChart(ctx, ox, oy, cell, opt) {
    const { W, H, grid, palette } = state;
    const { font, m } = chartGeometry(cell, opt.numbers);
    const x0 = ox + m, y0 = oy;
    const filet = isFilet(), empty = emptyIdx();
    // opt.region: yalnızca bu hücre aralığı çizilir (boyarken yerel yenileme)
    const R = opt.region || { x0: 0, y0: 0, x1: W, y1: H };
    const xs = isXS(), fab = fabricIdx();
    const spx = Math.round(cell * (opt.dpr || 1)), look = lookOn() && spx >= 6;
    const sprites = look ? palette.map((_, i) => lookSprite(i, spx)) : null;
    for (let y = R.y0; y < R.y1; y++) {
      for (let x = R.x0; x < R.x1; x++) {
        if (look) { ctx.drawImage(sprites[grid[y * W + x]], x0 + x * cell, y0 + y * cell, cell, cell); continue; }
        ctx.fillStyle = cellFill(grid[y * W + x], empty);
        ctx.fillRect(x0 + x * cell, y0 + y * cell, cell, cell);
      }
    }
    if (opt.symbols && !filet && !look && cell >= 10) {
      ctx.font = '600 ' + Math.round(cell * 0.6) + 'px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (let y = R.y0; y < R.y1; y++) for (let x = R.x0; x < R.x1; x++) {
        if (grid[y * W + x] === fab) continue;
        const c = palette[grid[y * W + x]];
        ctx.fillStyle = lum(c) > 140 ? 'rgba(0,0,0,0.75)' : 'rgba(255,255,255,0.9)';
        ctx.fillText(c.sym, x0 + x * cell + cell / 2, y0 + y * cell + cell / 2 + 0.5);
      }
    }
    if (opt.grid || filet) {
      // Çizgiler dolu dikdörtgen olarak, tam piksel genişliğinde çizilir (keskin görünür).
      // Koyu hücreler arasındaki çizgi beyaz, diğerleri koyu çizilir: siyah alanda da ızgara görünür.
      const px = 1 / (opt.dpr || 1);
      const lumP = palette.map((c) => lum(c));
      const dk = (x, y) => {
        if (x < 0 || y < 0 || x >= W || y >= H) return null;
        const v = grid[y * W + x];
        if (xs && look) return false;
        if (filet && v === empty) return false;
        return lumP[v] < 110;
      };
      // Kenarın iki yanındaki (var olan) hücrelerin hepsi koyuysa true
      const darkEdge = (a, b) => (a !== false && b !== false) && (a === true || b === true);
      const bw = Math.max(2 * px, Math.round(1.5 / px) * px);
      const boldX = boldCol, boldY = boldRow;
      const vx = (x, w) => x0 + x * cell - (x === W ? w - px : 0);
      const hy = (y, w) => y0 + y * cell - (y === H ? w - px : 0);
      const ex0 = R.x0, ex1 = Math.min(W, R.x1), ey0 = R.y0, ey1 = Math.min(H, R.y1);
      const pass = (light, bold) => {
        ctx.fillStyle = light ? (bold ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.5)')
          : bold ? 'rgba(0,0,0,0.65)' : (filet ? 'rgba(0,0,0,0.35)' : 'rgba(0,0,0,0.2)');
        const w = bold ? bw : px;
        for (let x = ex0; x <= ex1; x++) {
          if (bold !== boldX(x)) continue;
          for (let y = ey0; y < ey1; y++) if (darkEdge(dk(x - 1, y), dk(x, y)) === light) ctx.fillRect(vx(x, w), y0 + y * cell, w, cell);
        }
        for (let y = ey0; y <= ey1; y++) {
          if (bold !== boldY(y)) continue;
          for (let x = ex0; x < ex1; x++) if (darkEdge(dk(x, y - 1), dk(x, y)) === light) ctx.fillRect(x0 + x * cell, hy(y, w), cell, w);
        }
      };
      if (cell >= 5 && !look) { pass(false, false); pass(true, false); }
      pass(false, true); pass(true, true);
      // Kanaviçe: işlemeye ortadan başlanır, orta çizgiler kırmızı
      if (xs) {
        const w = Math.max(2 * px, Math.round(2 / px) * px);
        ctx.fillStyle = 'rgba(214,40,40,0.8)';
        ctx.fillRect(x0 + Math.floor(W / 2) * cell - w / 2, y0, w, H * cell);
        ctx.fillRect(x0, y0 + Math.floor(H / 2) * cell - w / 2, W * cell, w);
      }
    }
    // Sıra takibi: karartma ve çerçeve
    if (opt.overlay && state.tr.on && stepCount()) drawTrack(ctx, x0, y0, cell, R);
    if (opt.numbers && !opt.region) {
      ctx.font = font + 'px system-ui, sans-serif';
      ctx.fillStyle = '#555'; ctx.textBaseline = 'middle';
      const step = cell >= font + 4 ? 1 : cell * 5 >= font + 4 ? 5 : 10;
      for (let r = 1; r <= H; r++) {
        if (step > 1 && r % step && r !== 1) continue;
        // Kanaviçede 1. sıra en üsttedir: küçük hücrede numara kesilmesin
        const cy = Math.max(y0 + rowOfNo(r) * cell + cell / 2, y0 + font / 2 + 1);
        if (xs) {
          ctx.textAlign = 'left'; ctx.fillText(r, x0 + W * cell + 4, cy);
          ctx.textAlign = 'right'; ctx.fillText(r, x0 - 4, cy);
        } else if (r % 2) { ctx.textAlign = 'left'; ctx.fillText(r, x0 + W * cell + 4, cy); }
        else { ctx.textAlign = 'right'; ctx.fillText(r, x0 - 4, cy); }
      }
      const cstep = cell >= font * 1.6 ? 1 : cell * 5 >= font * 2.2 ? 5 : 10;
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      for (let col = 1; col <= W; col++) {
        if (cstep > 1 && col % cstep && col !== 1) continue;
        ctx.fillText(col, x0 + colOfNo(col) * cell + cell / 2, y0 + H * cell + 4);
      }
    }
  }

  function dimStep(s) {
    const d = state.tr.dim, c = state.cur;
    return d === 'all' ? s !== c : d === 'done' ? s < c : d === 'todo' ? s > c : false;
  }
  // Mevcut ilmek / ilmek grubu: sıra içindeki [başlangıç, bitiş)
  function trSpan() {
    const tr = state.tr;
    if (tr.mode === 'stitch') return [state.st, state.st + 1];
    if (tr.mode === 'group') return trGroup(state.cur, state.st);
    return null;
  }
  function drawTrack(ctx, x0, y0, cell, R) {
    const { W, H } = state, tr = state.tr, c2c = isC2C(), cur = state.cur;
    if (tr.dim !== 'none') {
      ctx.fillStyle = 'rgba(0,0,0,' + tr.dark + ')';
      if (c2c) {
        for (let y = R.y0; y < R.y1; y++) for (let x = R.x0; x < R.x1; x++) if (dimStep(stepOf(x, y))) ctx.fillRect(x0 + x * cell, y0 + y * cell, cell, cell);
      } else {
        for (let s = 0; s < H; s++) if (dimStep(s)) ctx.fillRect(x0, y0 + rowY(s) * cell, W * cell, cell);
      }
    }
    const cells = stepCells(cur);
    const strokeCells = (list, lw) => {
      if (!list.length) return;
      if (!c2c) {
        let a = Infinity, b = -Infinity;
        list.forEach(([x]) => { a = Math.min(a, x); b = Math.max(b, x); });
        const y = list[0][1];
        ctx.strokeRect(x0 + a * cell + lw / 2, y0 + y * cell + lw / 2, (b - a + 1) * cell - lw, cell - lw);
      } else list.forEach(([x, y]) => ctx.strokeRect(x0 + x * cell + lw / 2, y0 + y * cell + lw / 2, cell - lw, cell - lw));
    };
    ctx.save();
    if (tr.frame !== 'none') {
      const lw = clamp(Math.round(cell / 6), 2, 4);
      ctx.lineWidth = lw;
      if (tr.frame === 'dashed') {
        ctx.strokeStyle = '#fff'; strokeCells(cells, lw);
        ctx.setLineDash([lw * 2.5, lw * 2]); ctx.strokeStyle = '#000'; strokeCells(cells, lw);
        ctx.setLineDash([]);
      } else {
        ctx.strokeStyle = tr.frame === 'white' ? '#fff' : '#000';
        strokeCells(cells, lw);
      }
    }
    const span = trSpan();
    if (span) {
      const lw = clamp(Math.round(cell / 5), 2, 5);
      ctx.lineWidth = lw; ctx.strokeStyle = HIGHLIGHT;
      strokeCells(cells.slice(span[0], span[1]), lw);
    }
    ctx.restore();
  }

  function renderChart() {
    const cv = el.chartCanvas;
    if (!cv || !state.grid) return;
    const numbers = checked(el.numbersInput, true);
    let dpr = screenDpr();
    const g0 = chartGeometry(state.cell, numbers);
    dpr = Math.max(0.25, Math.min(dpr, 16000 / g0.w, 16000 / g0.h, Math.sqrt(1.2e8 / (g0.w * g0.h))));
    const cell = state.cell = snapCell(state.cell, dpr);
    const g = chartGeometry(cell, numbers);
    cv.width = Math.round(g.w * dpr); cv.height = Math.round(g.h * dpr);
    cv.style.width = g.w + 'px'; cv.style.height = g.h + 'px';
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, g.w, g.h);
    drawChart(ctx, 0, 0, cell, { numbers, symbols: checked(el.symbolsInput, false), grid: checked(el.gridInput, true), overlay: true, dpr });
    state.layout = { m: g.m, cell, dpr, numbers };
    dirty = null;
  }

  // Yalnızca değişen hücreleri (ve çevresindeki çizgileri) yeniden çiz; tüm şemayı değil
  let dirty = null, dirtyRaf = 0;
  function markDirty(x, y) {
    if (!dirty) dirty = { x0: x, y0: y, x1: x + 1, y1: y + 1 };
    else {
      if (x < dirty.x0) dirty.x0 = x; if (y < dirty.y0) dirty.y0 = y;
      if (x + 1 > dirty.x1) dirty.x1 = x + 1; if (y + 1 > dirty.y1) dirty.y1 = y + 1;
    }
    if (!dirtyRaf) dirtyRaf = requestAnimationFrame(flushDirty);
  }
  function flushDirty() {
    dirtyRaf = 0;
    const L = state.layout, cv = el.chartCanvas;
    if (!dirty || !L || !cv || !state.grid) { dirty = null; return; }
    const { W, H } = state, cell = L.cell, d = dirty;
    dirty = null;
    // Bir hücre pay: komşu kenar çizgileri ve kalın 10'luk çizgiler de yenilensin
    const r = { x0: Math.max(0, d.x0 - 1), y0: Math.max(0, d.y0 - 1), x1: Math.min(W, d.x1 + 1), y1: Math.min(H, d.y1 + 1) };
    const ctx = cv.getContext('2d');
    ctx.setTransform(L.dpr, 0, 0, L.dpr, 0, 0);
    ctx.save();
    // Kırpma alanı: değişen hücreler + 3px, şema alanının içinde (numaralar etkilenmez)
    const pad = 3, gx = L.m, gw = W * cell, gh = H * cell;
    const cx0 = Math.max(gx, gx + d.x0 * cell - pad), cy0 = Math.max(0, d.y0 * cell - pad);
    const cx1 = Math.min(gx + gw, gx + d.x1 * cell + pad), cy1 = Math.min(gh, d.y1 * cell + pad);
    ctx.beginPath(); ctx.rect(cx0, cy0, cx1 - cx0, cy1 - cy0); ctx.clip();
    drawChart(ctx, 0, 0, cell, { numbers: L.numbers, symbols: checked(el.symbolsInput, false), grid: checked(el.gridInput, true), overlay: true, dpr: L.dpr, region: r });
    ctx.restore();
  }

  /* ---------- Lejant ---------- */
  function meters(count) {
    const m = count * CM_PER_STITCH[stitch()] / 100;
    return m < 10 ? m.toFixed(1).replace('.', ',') : fmt(Math.round(m));
  }
  // Yazdırma için renk listesi
  function renderLegend() {
    if (!el.legend || !state.grid) return;
    el.legend.innerHTML = legendRows().map((r) =>
      '<div class="legend-item"><span class="lg-sw" style="background:' + r.fill + ';color:' + r.ink + '">' + esc(r.sym) + '</span>' +
      '<span class="meta"><span class="name">' + esc(r.label) + '</span></span></div>').join('');
  }

  // Sol renk şeridi
  function colorTitle(c) { return c.abbr + ' · ' + c.name + ' · ' + fmt(c.count) + ' ' + unit(); }
  function renderStrip() {
    const box = el.stripColors;
    if (!box || !state.grid) return;
    box.innerHTML = state.palette.map((c, i) =>
      '<button type="button" class="cs-sw' + (i === state.selected ? ' active' : '') + '" data-i="' + i + '" role="option" aria-selected="' + (i === state.selected) +
      '" style="background:' + c.hex + '" title="' + esc(colorTitle(c)) + '" aria-label="' + esc(colorTitle(c)) + '"></button>').join('');
  }

  function selectColor(i) {
    state.selected = clamp(i, 0, state.palette.length - 1);
    if (el.stripColors) el.stripColors.querySelectorAll('.cs-sw').forEach((n) => {
      const a = +n.dataset.i === state.selected;
      n.classList.toggle('active', a); n.setAttribute('aria-selected', String(a));
    });
    updateToolbar();
  }

  /* ---------- Talimatlar ---------- */
  function renderInstructions() {
    if (!el.instructions || !state.grid) return;
    const total = stepCount(), c2c = isC2C();
    const minD = Math.min(state.W, state.H), maxD = Math.max(state.W, state.H);
    const parts = [];
    for (let s = 0; s < total; s++) {
      let head;
      if (c2c) {
        const note = s < minD - 1 ? 'artır' : s >= maxD - 1 ? (s === total - 1 ? 'son kare' : 'azalt') : 'bir kenarda artır, diğerinde azalt';
        head = '<b>' + (s + 1) + '. Çapraz</b> (' + note + ', ' + stepDir(s) + '): ';
      } else {
        head = '<b>' + (s + 1) + '. Sıra</b> (' + stepDir(s) + '): ';
      }
      parts.push('<li class="row-line" data-i="' + s + '">' + head + stepText(s, true) + '</li>');
    }
    let intro;
    if (c2c) intro = 'Sağ alt köşeden başla. Her çapraz, şemadaki bir köşegendir.';
    else {
      const alt = state.tr.hdir.indexOf('alt') === 0;
      intro = '1. sıra en ' + (state.tr.vdir === 'down' ? 'üstteki' : 'alttaki') + ' sıradır ve ' + stepDir(0) + ' okunur' + (alt ? '; her sırada yön değişir.' : '.');
      if (isXS()) intro = 'Kumaşın ortasını bul, şemadaki kırmızı çizgilerin kesiştiği yerden işlemeye başla. Aşağıdaki sayım ' + (state.tr.vdir === 'down' ? 'üstten alta' : 'alttan üste') + ' gider. Bütün çarpıların üst ipliği aynı yöne baksın.' + (fabricIdx() >= 0 ? ' "Boş" yazan kareler işlenmez.' : '');
      if (isFilet()) intro += ' Dolu kare: 3 çubuk; boş kare: 1 çubuk + 2 zincir.';
    }
    el.instructions.innerHTML = '<p class="hint">' + intro + '</p><ol>' + parts.join('') + '</ol>';
    markInstr();
  }

  /* ---------- Sıra takibi (Stitch Fiddle "Progress tracker" gibi) ---------- */
  function markInstr() {
    if (!el.instructions) return;
    el.instructions.querySelectorAll('li.row-line').forEach((li) => {
      li.classList.toggle('current', state.tr.on && +li.dataset.i === state.cur);
    });
  }
  // Sıra içinde i. ilmeğin ait olduğu aynı renk grubu: [başlangıç, bitiş)
  function trGroup(s, i) {
    const cells = stepCells(s), g = state.grid, W = state.W;
    if (!cells.length) return [0, 1];
    i = clamp(i, 0, cells.length - 1);
    const v = (k) => g[cells[k][1] * W + cells[k][0]], c = v(i);
    let a = i, b = i + 1;
    while (a > 0 && v(a - 1) === c) a--;
    while (b < cells.length && v(b) === c) b++;
    return [a, b];
  }
  function trSet(s, i) {
    if (!state.grid) return;
    s = clamp(s, 0, stepCount() - 1);
    const n = stepCells(s).length;
    i = clamp(i || 0, 0, n - 1);
    if (state.tr.mode === 'group') i = trGroup(s, i)[0];
    state.cur = s; state.st = i;
    saveTr();
    renderChart();
    updateTrackUI();
    trScroll();
  }
  // İlmek / grup modunda ileri (+1) ya da geri (-1)
  function trForward(dir) {
    const tr = state.tr, total = stepCount();
    if (tr.mode === 'row') { trSet(state.cur + dir, 0); return; }
    let s = state.cur, i = state.st;
    const n = stepCells(s).length;
    if (tr.mode === 'stitch') i += dir;
    else { const [a, b] = trGroup(s, i); i = dir > 0 ? b : a - 1; }
    if (i >= n) {
      if (tr.autoNext && s < total - 1) { s++; i = 0; } else { i = n - 1; if (s >= total - 1) toast('Şemanın sonuna geldin'); }
    } else if (i < 0) {
      if (s > 0) { s--; i = stepCells(s).length - 1; } else i = 0;
    }
    trSet(s, i);
  }
  // ↑ / ↓: tüm sıra modunda şemada yukarı / aşağı; ilmek modlarında ileri / geri
  function trArrow(up) {
    if (!state.tr.on) return;
    if (state.tr.mode === 'row') {
      const upIsNext = isC2C() || state.tr.vdir !== 'down';
      trSet(state.cur + (up === upIsNext ? 1 : -1), 0);
    } else trForward(up ? 1 : -1);
  }
  function trTap(p) {
    const tr = state.tr;
    if (tr.click === 'next') { if (tr.mode === 'row') trSet(state.cur + 1, 0); else trForward(1); return; }
    const s = stepOf(p.x, p.y);
    const idx = stepCells(s).findIndex(([x, y]) => x === p.x && y === p.y);
    trSet(s, tr.mode === 'row' ? 0 : idx);
  }
  // Mevcut konumu çalışma alanında görünür tut (sayfa değil, yalnızca şema alanı kayar)
  function trScroll() {
    const w = el.chartWrap, cv = el.chartCanvas, L = state.layout;
    if (!state.tr.on || !state.tr.keep || !w || !cv || !L || !w.clientHeight) return;
    const cells = stepCells(state.cur), span = trSpan();
    const list = span ? cells.slice(span[0], span[1]) : cells;
    if (!list.length) return;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    list.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
    const wr = w.getBoundingClientRect(), cr = cv.getBoundingClientRect(), c = L.cell;
    const fit = (a, b, lo, size, prop) => {
      const pad = Math.min(60, size / 4);
      if (b - a > size - 2 * pad) return;
      if (a < lo + pad) w[prop] -= lo + pad - a;
      else if (b > lo + size - pad) w[prop] += b - (lo + size - pad);
    };
    fit(cr.top + y0 * c, cr.top + (y1 + 1) * c, wr.top, w.clientHeight, 'scrollTop');
    if (span || isC2C()) fit(cr.left + L.m + x0 * c, cr.left + L.m + (x1 + 1) * c, wr.left, w.clientWidth, 'scrollLeft');
  }
  function updateTrackUI() {
    const tr = state.tr, on = !!(tr.on && state.grid);
    document.body.classList.toggle('track-on', on);
    if (el.trackToggle) el.trackToggle.setAttribute('aria-pressed', String(on));
    [el.trackSetBtn, el.trackBright].forEach((b) => { if (b) b.hidden = !on; });
    if (el.trackBar) el.trackBar.hidden = !on;
    markInstr();
    if (!state.grid) return;
    const total = stepCount(), s = state.cur, n = stepCells(s).length, span = trSpan();
    if (el.trackKind) el.trackKind.textContent = isC2C() ? 'Çapraz' : 'Sıra';
    if (el.trackNum) el.trackNum.textContent = String(s + 1);
    if (el.trackSub) {
      el.trackSub.textContent = span
        ? 'İlmek ' + (span[1] - span[0] > 1 ? (span[0] + 1) + '–' + span[1] : (span[0] + 1)) + ' / ' + n
        : '/ ' + total;
    }
    if (el.trackUp && el.trackDown) {
      if (tr.mode === 'row') {
        const upIsNext = isC2C() || tr.vdir !== 'down';
        el.trackUp.disabled = upIsNext ? s >= total - 1 : s <= 0;
        el.trackDown.disabled = upIsNext ? s <= 0 : s >= total - 1;
      } else {
        el.trackUp.disabled = s >= total - 1 && span && span[1] >= n;
        el.trackDown.disabled = s <= 0 && span && span[0] <= 0;
      }
    }
    if (el.trackPanel) {
      const show = on && tr.panel !== 'none';
      el.trackPanel.hidden = !show;
      if (show && tr.panel === 'text') {
        el.trackPanel.innerHTML = '<b>' + (s + 1) + '. ' + (isC2C() ? 'Çapraz' : 'Sıra') + '</b> (' + stepDir(s) + '): ' + stepText(s, true, true);
      } else if (show) {
        el.trackPanel.innerHTML = state.palette.map((c) =>
          '<span class="tp-col"><span class="dot" style="background:' + c.hex + '"></span>' + esc(c.name) + '</span>').join('');
      }
    }
    if (el.trPos && trDlgOpen()) { el.trPos.max = String(total); el.trPos.value = String(s + 1); }
  }
  let trHinted = false;
  function setTrackOn(v) {
    if (!state.grid) return;
    state.tr.on = !!v;
    if (v) {
      if (isPaintTool()) setTool('hand');
      state.cur = clamp(state.cur, 0, stepCount() - 1);
      if (!trHinted) { trHinted = true; toast('Sıra takibi açık: şemaya dokunarak sırayı seç, ↑ ↓ ile ilerle'); }
    }
    const w = el.chartWrap, cv = el.chartCanvas;
    const fitted = w && cv && cv.offsetWidth <= w.clientWidth && cv.offsetHeight <= w.clientHeight;
    saveTr();
    renderChart();
    updateTrackUI();
    // Sağ çubuk yer kapladı: şema önceden sığıyorsa yine sığsın
    if (fitted && (cv.offsetWidth > w.clientWidth || cv.offsetHeight > w.clientHeight)) fitZoom();
    if (v) trScroll();
  }
  function cycleDark() {
    const d = state.tr.dark, next = TR_DARK_STEPS.find((v) => v > d + 0.01);
    state.tr.dark = next != null ? next : TR_DARK_STEPS[0];
    if (state.tr.dim === 'none') state.tr.dim = 'done';
    saveTr(); renderChart();
    toast('Karartma: %' + Math.round(state.tr.dark * 100));
  }

  /* Sıra takibi ayarları penceresi */
  const trDlgOpen = () => !!(el.trackDlg && !el.trackDlg.hidden);
  function trShowTab(name) {
    if (!el.trackDlg) return;
    el.trackDlg.querySelectorAll('[data-ttab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.ttab === name)));
    el.trackDlg.querySelectorAll('[data-tpane]').forEach((p) => { p.hidden = p.dataset.tpane !== name; });
  }
  function trFillForm() {
    const tr = state.tr;
    el.trackDlg.querySelectorAll('[data-tr]').forEach((n) => {
      const k = n.dataset.tr;
      if (n.type === 'radio') n.checked = n.value === String(tr[k]);
      else if (n.type === 'checkbox') n.checked = !!tr[k];
      else n.value = String(tr[k]);
    });
    if (el.trPos) { el.trPos.max = String(stepCount()); el.trPos.value = String(state.cur + 1); }
    renderTrExample();
  }
  // Yön örneği: küçük ızgara, B = başlangıç ilmeği
  function renderTrExample() {
    if (!el.trExample) return;
    const C = 6, R = 4, rows = [];
    for (let k = 0; k < R; k++) rows[state.tr.vdir === 'down' ? k : R - 1 - k] = k;
    let html = '';
    for (let y = 0; y < R; y++) {
      const k = rows[y], rtl = rowRtl(k);
      for (let x = 0; x < C; x++) {
        const start = k === 0 && x === (rtl ? C - 1 : 0);
        html += '<span class="' + (start ? 'ex-start' : k === 0 ? 'ex-first' : '') + '">' + (start ? 'B' : rtl ? '←' : '→') + '</span>';
      }
    }
    el.trExample.innerHTML = html;
  }
  function openTrDlg(tab) {
    if (!state.grid || !el.trackDlg) return;
    closeDrawers();
    trFillForm();
    trShowTab(tab || 'set');
    el.trackDlg.hidden = false;
    syncModalClass();
  }
  function closeTrDlg() {
    if (!trDlgOpen()) return;
    if (document.activeElement && el.trackDlg.contains(document.activeElement)) document.activeElement.blur();
    el.trackDlg.hidden = true;
    syncModalClass();
  }
  function trFormChange(e) {
    const n = e.target;
    if (n === el.trPos) {
      if (e.type === 'change') trSet(Math.round(num(el.trPos, 1)) - 1, 0);
      return;
    }
    const k = n.dataset && n.dataset.tr;
    if (!k || (n.type === 'radio' && !n.checked)) return;
    if (e.type === 'input' && n.type !== 'range') return;
    state.tr[k] = n.type === 'checkbox' ? n.checked : n.type === 'range' ? parseFloat(n.value) : n.value;
    if (k === 'vdir' || k === 'hdir') { renderInstructions(); renderTrExample(); }
    if (k === 'mode' || k === 'vdir' || k === 'hdir') { trSet(state.cur, state.tr.mode === 'row' ? 0 : state.st); return; }
    saveTr(); renderChart(); updateTrackUI();
  }
  // Tam ekran (desteklenmezse araç çubuklarını gizle)
  function fsFallback(v) {
    document.body.classList.toggle('fs-ui', v);
    if (el.fsExit) el.fsExit.hidden = !v;
  }
  function toggleFull() {
    const de = document.documentElement;
    if (document.body.classList.contains('fs-ui')) { fsFallback(false); return; }
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      return;
    }
    const req = de.requestFullscreen || de.webkitRequestFullscreen;
    if (!req) { fsFallback(true); return; }
    try {
      const r = req.call(de);
      if (r && r.catch) r.catch(() => fsFallback(true));
    } catch (err) { fsFallback(true); }
  }
  function fitWidth() {
    const w = el.chartWrap;
    if (!state.grid || !w || !w.clientWidth) return;
    const cs = getComputedStyle(w), numbers = checked(el.numbersInput, true), d = screenDpr();
    const aw = w.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 2;
    let c = 40;
    while (c > 4 && chartGeometry(c, numbers).w > aw) c -= 1 / d;
    state.cell = Math.max(4, Math.floor(c * d + 1e-6) / d);
    renderChart();
    w.scrollLeft = 0;
    if (state.tr.on) trScroll(); else w.scrollTop = w.scrollHeight;
  }

  // Yazdırırken karartma / çerçeve çıkmasın
  let printTr = false;
  on(window, 'beforeprint', () => { if (state.tr.on) { printTr = true; state.tr.on = false; renderChart(); } });
  on(window, 'afterprint', () => { if (printTr) { printTr = false; state.tr.on = true; renderChart(); } });
  on(el.trackToggle, 'click', () => setTrackOn(!state.tr.on));
  on(el.trackSetBtn, 'click', () => openTrDlg('set'));
  on(el.trackBarSet, 'click', () => openTrDlg('set'));
  on(el.trackBright, 'click', cycleDark);
  on(el.trackUp, 'click', () => trArrow(true));
  on(el.trackDown, 'click', () => trArrow(false));
  on(el.fsExit, 'click', () => fsFallback(false));
  if (el.trackDlg) {
    on(el.trackDlg, 'change', trFormChange);
    on(el.trackDlg, 'input', trFormChange);
    let downOut = false;
    on(el.trackDlg, 'pointerdown', (e) => { downOut = e.target === el.trackDlg; });
    on(el.trackDlg, 'click', (e) => {
      const t = e.target;
      if ((t === el.trackDlg && downOut) || t.closest('[data-close-track]')) { closeTrDlg(); return; }
      const tab = t.closest('[data-ttab]');
      if (tab) { trShowTab(tab.dataset.ttab); return; }
      const act = t.closest('[data-tr-act]');
      if (!act) return;
      const a = act.dataset.trAct;
      closeTrDlg();
      if (a === 'instr') {
        const b = document.body;
        b.classList.remove('settings-open');
        if (isCompact()) b.classList.add('drawer-right'); else b.classList.remove('right-collapsed');
        syncToggles();
      } else if (a === 'colors') openPalette();
      else if (a === 'fitw') fitWidth();
      else if (a === 'full') toggleFull();
    });
  }

  /* ---------- İstatistik ve tahminler ---------- */
  const colorCount = () => state.palette.length - (fabricIdx() >= 0 ? 1 : 0);
  function renderStats() {
    if (!el.stats || !state.grid) return;
    el.stats.textContent = state.W + ' × ' + state.H + ' (' + (isXS() ? aida() + ' ct kumaşta ' : '') + 'yaklaşık ' + sizeText(state.W, state.H) + ') · ' +
      fmt(stitchTotal()) + ' ' + unit() + ' · ' + colorCount() + ' renk · ' + yarnTotal();
  }

  // Sihirbazdaki küçük önizleme
  function drawPreview() {
    const cv = el.wizPreview;
    if (!cv || !state.grid) return;
    const box = cv.parentElement, maxW = Math.max(120, (box.clientWidth || 360) - 28), maxH = 300;
    const cell = Math.max(1, Math.min(maxW / state.W, maxH / state.H, 16));
    const w = Math.round(state.W * cell), h = Math.round(state.H * cell);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const empty = emptyIdx(), cc = Math.ceil(cell);
    for (let y = 0; y < state.H; y++) for (let x = 0; x < state.W; x++) {
      ctx.fillStyle = cellFill(state.grid[y * state.W + x], empty);
      ctx.fillRect(Math.floor(x * cell), Math.floor(y * cell), cc, cc);
    }
    if (cell >= 5) {
      ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = 1; ctx.beginPath();
      for (let x = 0; x <= state.W; x++) { ctx.moveTo(Math.floor(x * cell) + 0.5, 0); ctx.lineTo(Math.floor(x * cell) + 0.5, h); }
      for (let y = 0; y <= state.H; y++) { ctx.moveTo(0, Math.floor(y * cell) + 0.5); ctx.lineTo(w, Math.floor(y * cell) + 0.5); }
      ctx.stroke();
    }
    if (el.wizStats) el.wizStats.textContent = state.W + ' × ' + state.H + ' ' + unit() + ' · ' + colorCount() + ' renk · ' + STITCH_NAMES[stitch()] + ' · ' + yarnTotal();
  }

  /* ---------- Araçlar ---------- */
  const CURSORS = { hand: 'grab', pen: 'crosshair', fill: 'cell', pick: 'copy' };
  const PAINT_TOOLS = { pen: 1, fill: 1, pick: 1 };
  const isPaintTool = (t) => !!PAINT_TOOLS[t || state.tool];
  // Araç yoksa "El (Kaydır)" etkindir
  function setTool(t) {
    if (state.painting) cancelStroke();
    state.tool = PAINT_TOOLS[t] ? t : 'hand';
    document.querySelectorAll('.tool[data-tool]').forEach((b) => {
      const a = b.dataset.tool === state.tool;
      b.classList.toggle('active', a);
      b.setAttribute('aria-pressed', a ? 'true' : 'false');
    });
    document.body.classList.toggle('paint-mode', isPaintTool());
    if (el.chartCanvas) el.chartCanvas.style.cursor = CURSORS[state.tool] || 'default';
  }

  function updateToolbar() {
    const c = state.palette[state.selected];
    if (el.currentSwatch) el.currentSwatch.style.background = c ? c.hex : 'transparent';
    if (el.currentName) el.currentName.textContent = c ? c.abbr + ' · ' + c.name : '—';
    if (el.undoBtn) el.undoBtn.disabled = !state.undo.length;
    if (el.redoBtn) el.redoBtn.disabled = !state.redo.length;
  }

  // Ekran noktasının şemadaki (kesirli) hücre konumu; şema dışında da değer verir
  function cellPos(cx, cy) {
    const rect = el.chartCanvas.getBoundingClientRect();
    const { m, cell } = state.layout;
    return { fx: (cx - rect.left - m) / cell, fy: (cy - rect.top) / cell };
  }
  function cellAt(e) {
    const q = cellPos(e.clientX, e.clientY);
    const x = Math.floor(q.fx), y = Math.floor(q.fy);
    if (x < 0 || y < 0 || x >= state.W || y >= state.H) return null;
    return { x, y, i: y * state.W + x };
  }

  /* Çizgi (kalem darbesi): tek geri alma adımı, yerel çizim, darbe sonunda tam yenileme */
  function beginStroke() {
    state.painting = true;
    state.strokeChanged = false;
    state.strokeSnap = snapshot();
    state.strokeRedo = state.redo;
    state.strokeLast = null;
  }
  function setCell(x, y) {
    if (x < 0 || y < 0 || x >= state.W || y >= state.H) return;
    const i = y * state.W + x;
    if (state.grid[i] === state.selected) return;
    if (!state.strokeChanged) {
      // İlk değişiklikte geri alma adımı eklenir (boş dokunuş geçmişi bozmaz)
      state.strokeChanged = true;
      state.undo.push(state.strokeSnap);
      if (state.undo.length > UNDO_LIMIT) state.undo.shift();
      state.redo = [];
      updateToolbar();
    }
    state.grid[i] = state.selected;
    markDirty(x, y);
  }
  // Son konumdan yeni konuma kadar aradaki tüm hücreleri boya (hızlı çizgide boşluk kalmasın)
  function strokeTo(cx, cy) {
    if (!state.painting || !state.layout) return;
    const q = cellPos(cx, cy);
    const x1 = Math.floor(q.fx), y1 = Math.floor(q.fy);
    const last = state.strokeLast;
    state.strokeLast = { x: x1, y: y1 };
    if (!last) { setCell(x1, y1); return; }
    let x0 = last.x, y0 = last.y;
    if (x0 === x1 && y0 === y1) return;
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy, guard = 0;
    while (guard++ < 4000) {
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
      setCell(x0, y0);
    }
  }
  function strokeEvent(e) {
    const list = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
    if (list && list.length) list.forEach((c) => strokeTo(c.clientX, c.clientY));
    else strokeTo(e.clientX, e.clientY);
  }
  function finishPaint() {
    if (!state.painting) return;
    state.painting = false;
    state.strokeSnap = null;
    if (!state.strokeChanged) return;
    afterEdit();
  }
  // İkinci parmak gelince ya da kalem değişince yarım çizgiyi geri al
  function cancelStroke() {
    if (!state.painting) return;
    state.painting = false;
    if (state.strokeChanged && state.strokeSnap) {
      state.grid = state.strokeSnap.grid;
      state.undo.pop();
      state.redo = state.strokeRedo || [];
      renderChart();
      updateToolbar();
    }
    state.strokeSnap = null;
  }

  function floodFill(start) {
    const { W, H, grid } = state, from = grid[start], to = state.selected;
    if (from === to) return false;
    const stack = [start];
    while (stack.length) {
      const i = stack.pop();
      if (grid[i] !== from) continue;
      grid[i] = to;
      const x = i % W, y = (i - x) / W;
      if (x > 0) stack.push(i - 1);
      if (x < W - 1) stack.push(i + 1);
      if (y > 0) stack.push(i - W);
      if (y < H - 1) stack.push(i + W);
    }
    return true;
  }

  /* ---------- PNG dışa aktarma ---------- */
  function exportPng() {
    if (!state.grid) { toast('Önce bir şema oluştur'); return; }
    const cell = 20, pad = 30, titleH = 70, footH = 50;
    const g = chartGeometry(cell, true);
    const colW = 260, rowH = 30;
    const width = Math.max(g.w + pad * 2, 600);
    const perRow = Math.max(1, Math.floor((width - pad * 2) / colW));
    const legendH = 40 + Math.ceil(state.palette.length / perRow) * rowH;
    const height = titleH + g.h + legendH + footH + pad;
    if (width * height > 2.6e8) { toast('Şema dışa aktarmak için çok büyük'); return; }
    const cv = document.createElement('canvas'); cv.width = width; cv.height = height;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#222'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText(chartName(), pad, 42);
    ctx.font = '14px system-ui, sans-serif'; ctx.fillStyle = '#666';
    ctx.fillText(subtitle(), pad, 62);
    drawChart(ctx, Math.round((width - g.w) / 2), titleH, cell, { numbers: true, symbols: checked(el.symbolsInput, false), grid: true, overlay: false });
    let ly = titleH + g.h + 30;
    ctx.font = 'bold 16px system-ui, sans-serif'; ctx.fillStyle = '#222'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('Renkler', pad, ly); ly += 24;
    legendRows().forEach((r, i) => {
      const x = pad + (i % perRow) * colW, y = ly + Math.floor(i / perRow) * rowH;
      ctx.fillStyle = r.fill; ctx.fillRect(x, y - 10, 20, 20);
      ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y - 9.5, 19, 19);
      ctx.fillStyle = r.ink; ctx.textAlign = 'center';
      ctx.font = 'bold 12px system-ui, sans-serif'; ctx.fillText(r.sym, x + 10, y + 1);
      ctx.fillStyle = '#333'; ctx.textAlign = 'left'; ctx.font = '13px system-ui, sans-serif';
      ctx.fillText(r.label, x + 28, y);
    });
    ctx.textAlign = 'center'; ctx.fillStyle = '#999'; ctx.font = 'italic 13px system-ui, sans-serif';
    ctx.fillText(CREDIT, width / 2, height - 22);
    cv.toBlob((blob) => {
      if (!blob) { toast('PNG oluşturulamadı'); return; }
      download(blob, fileBase() + '.png');
      toast('Şema PNG olarak indirildi');
    }, 'image/png');
  }

  function subtitle() {
    if (isXS()) return state.W + ' × ' + state.H + ' çarpı · ' + colorCount() + ' renk · Kanaviçe, ' + aida() + ' ct kumaşta ' + sizeText(state.W, state.H) + ' · ' + clamp(num(el.strandsInput, 2), 1, 6) + ' kat iplik, ' + yarnTotal();
    return state.W + ' × ' + state.H + ' ilmek · ' + state.palette.length + ' renk · ' + STITCH_NAMES[stitch()] + ' · Tahmini iplik: ' + meters(state.W * state.H) + ' m';
  }
  function legendRows() {
    const filet = isFilet(), empty = emptyIdx(), fab = fabricIdx();
    return state.palette.map((c, i) => i === fab ? { fill: c.hex, ink: 'transparent', sym: '', label: 'Boş kumaş · işlenmez' } : ({
      fill: cellFill(i, empty),
      ink: filet ? 'transparent' : (lum(c) > 140 ? '#000' : '#fff'),
      sym: filet ? '' : c.sym,
      label: (filet ? (i === empty ? 'Boş' : 'Dolu') + ' · ' : '') + c.name + (!filet && c.abbr !== c.sym ? ' (' + c.abbr + ')' : '') + ' · ' + fmt(c.count) + ' ' + unit() + ' · ' + yarnText(c.count)
    }));
  }

  /* ---------- SVG dışa aktarma ---------- */
  function exportSvg() {
    if (!state.grid) { toast('Önce bir şema oluştur'); return; }
    const { W, H, grid, palette } = state;
    const cell = 20, pad = 30, titleH = 70, footH = 50, colW = 260, rowH = 30;
    const g = chartGeometry(cell, true), m = g.m;
    const width = Math.max(g.w + pad * 2, 600);
    const perRow = Math.max(1, Math.floor((width - pad * 2) / colW));
    const height = titleH + g.h + 40 + Math.ceil(palette.length / perRow) * rowH + footH + pad;
    const ox = Math.round((width - g.w) / 2) + m, oy = titleH;
    const filet = isFilet(), empty = emptyIdx();
    const out = [];
    out.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + ' ' + height + '" font-family="system-ui, sans-serif">');
    out.push('<rect width="100%" height="100%" fill="#fff"/>');
    out.push('<text x="' + pad + '" y="42" font-size="28" font-weight="bold" fill="#222">' + esc(chartName()) + '</text>');
    out.push('<text x="' + pad + '" y="62" font-size="14" fill="#666">' + esc(subtitle()) + '</text>');
    const look = lookOn(), xsS = isXS(), fabS = fabricIdx();
    if (look) {
      out.push('<defs>' + palette.map((_, i) => {
        const L = lookOf(i);
        return '<g id="c' + i + '" stroke-linecap="round" fill="none"><rect width="1" height="1" fill="' + L.bg + '"/>' +
          L.lines.map((l) => '<path d="' + l.d + '" stroke="' + l.color + '" stroke-width="' + l.w + '"/>').join('') + '</g>';
      }).join('') + '</defs><g transform="translate(' + ox + ' ' + oy + ') scale(' + cell + ')">');
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) out.push('<use href="#c' + grid[y * W + x] + '" x="' + x + '" y="' + y + '"/>');
      out.push('</g>');
    }
    // Hücreler: aynı renkli yatay parçalar tek dikdörtgen
    out.push('<g shape-rendering="crispEdges">');
    for (let y = 0; y < H && !look; y++) {
      let x = 0;
      while (x < W) {
        const v = grid[y * W + x];
        let e = x + 1;
        while (e < W && grid[y * W + e] === v) e++;
        out.push('<rect x="' + (ox + x * cell) + '" y="' + (oy + y * cell) + '" width="' + ((e - x) * cell) + '" height="' + cell + '" fill="' + cellFill(v, empty) + '"/>');
        x = e;
      }
    }
    out.push('</g>');
    if (!filet && !look && checked(el.symbolsInput, false)) {
      out.push('<g font-size="12" font-weight="600" text-anchor="middle" dominant-baseline="central">');
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        if (grid[y * W + x] === fabS) continue;
        const c = palette[grid[y * W + x]];
        out.push('<text x="' + (ox + x * cell + cell / 2) + '" y="' + (oy + y * cell + cell / 2) + '" fill="' + (lum(c) > 140 ? '#333' : '#fff') + '">' + esc(c.sym) + '</text>');
      }
      out.push('</g>');
    }
    // Koyu hücreler arasındaki çizgiler beyaz (ekrandaki gibi)
    const lumS = palette.map((c) => lum(c)), filetS = isFilet(), emptyS = emptyIdx();
    const dkS = (x, y) => {
      if (x < 0 || y < 0 || x >= W || y >= H) return null;
      const v = grid[y * W + x];
      return (filetS && v === emptyS) || (xsS && look) ? false : lumS[v] < 110;
    };
    const darkE = (a, b) => (a !== false && b !== false) && (a === true || b === true);
    const P = { dt: '', dT: '', lt: '', lT: '' };
    for (let x = 0; x <= W; x++) {
      const bold = boldCol(x);
      if (look && !bold) continue;
      for (let y = 0; y < H; y++) {
        const seg = 'M' + (ox + x * cell) + ' ' + (oy + y * cell) + 'v' + cell;
        P[(darkE(dkS(x - 1, y), dkS(x, y)) ? 'l' : 'd') + (bold ? 'T' : 't')] += seg;
      }
    }
    for (let y = 0; y <= H; y++) {
      const bold = boldRow(y);
      if (look && !bold) continue;
      for (let x = 0; x < W; x++) {
        const seg = 'M' + (ox + x * cell) + ' ' + (oy + y * cell) + 'h' + cell;
        P[(darkE(dkS(x, y - 1), dkS(x, y)) ? 'l' : 'd') + (bold ? 'T' : 't')] += seg;
      }
    }
    if (P.dt) out.push('<path d="' + P.dt + '" stroke="#000" stroke-opacity="0.2" stroke-width="1" fill="none"/>');
    if (P.lt) out.push('<path d="' + P.lt + '" stroke="#fff" stroke-opacity="0.5" stroke-width="1" fill="none"/>');
    if (P.dT) out.push('<path d="' + P.dT + '" stroke="#000" stroke-opacity="0.65" stroke-width="1.5" fill="none"/>');
    if (P.lT) out.push('<path d="' + P.lT + '" stroke="#fff" stroke-opacity="0.9" stroke-width="1.5" fill="none"/>');
    if (xsS) out.push('<path d="M' + (ox + Math.floor(W / 2) * cell) + ' ' + oy + 'v' + (H * cell) + 'M' + ox + ' ' + (oy + Math.floor(H / 2) * cell) + 'h' + (W * cell) + '" stroke="#D62828" stroke-opacity="0.8" stroke-width="2" fill="none"/>');
    // Sıra ve sütun numaraları
    out.push('<g font-size="' + g.font + '" fill="#555" dominant-baseline="central">');
    for (let r = 1; r <= H; r++) {
      const cy = oy + rowOfNo(r) * cell + cell / 2;
      if (xsS) out.push('<text x="' + (ox + W * cell + 4) + '" y="' + cy + '">' + r + '</text>');
      out.push(r % 2 && !xsS
        ? '<text x="' + (ox + W * cell + 4) + '" y="' + cy + '">' + r + '</text>'
        : '<text x="' + (ox - 4) + '" y="' + cy + '" text-anchor="end">' + r + '</text>');
    }
    for (let col = 1; col <= W; col++) {
      out.push('<text x="' + (ox + colOfNo(col) * cell + cell / 2) + '" y="' + (oy + H * cell + 4 + g.font / 2) + '" text-anchor="middle">' + col + '</text>');
    }
    out.push('</g>');
    let ly = titleH + g.h + 30;
    out.push('<text x="' + pad + '" y="' + ly + '" font-size="16" font-weight="bold" fill="#222" dominant-baseline="central">Renkler</text>');
    ly += 24;
    legendRows().forEach((r, i) => {
      const x = pad + (i % perRow) * colW, y = ly + Math.floor(i / perRow) * rowH;
      out.push('<rect x="' + x + '" y="' + (y - 10) + '" width="20" height="20" fill="' + r.fill + '" stroke="#000" stroke-opacity="0.3"/>');
      if (r.sym) out.push('<text x="' + (x + 10) + '" y="' + (y + 1) + '" font-size="12" font-weight="bold" fill="' + r.ink + '" text-anchor="middle" dominant-baseline="central">' + esc(r.sym) + '</text>');
      out.push('<text x="' + (x + 28) + '" y="' + y + '" font-size="13" fill="#333" dominant-baseline="central">' + esc(r.label) + '</text>');
    });
    out.push('<text x="' + (width / 2) + '" y="' + (height - 22) + '" font-size="13" font-style="italic" fill="#999" text-anchor="middle">' + CREDIT + '</text>');
    out.push('</svg>');
    download(new Blob([out.join('\n')], { type: 'image/svg+xml;charset=utf-8' }), fileBase() + '.svg');
    toast('Şema SVG olarak indirildi');
  }

  /* ---------- Proje kaydet / yükle ---------- */
  const SETTINGS = ['widthInput', 'heightInput', 'lockRatio', 'fitMode', 'colorMode', 'colorsInput', 'brightnessInput', 'contrastInput', 'ditherInput', 'gridInput', 'numbersInput', 'stitchType', 'aidaInput', 'strandsInput', 'fabricInput', 'lookInput'];
  function projectData() {
    const settings = {};
    SETTINGS.forEach((k) => { const n = el[k]; if (n) settings[k] = n.type === 'checkbox' ? n.checked : n.value; });
    return {
      app: 'ilmek-ilmek', v: 2, W: state.W, H: state.H, grid: Array.from(state.grid),
      palette: palData(),
      settings, tracker: trData(), cur: state.cur, cell: state.cell, src: state.src || null,
      title: chartName(), saved: Date.now()
    };
  }
  function applyProject(d) {
    if (!d || !Array.isArray(d.grid) || !Array.isArray(d.palette) || !d.palette.length || d.grid.length !== d.W * d.H) return false;
    if (d.grid.some((v) => !(v >= 0 && v < d.palette.length))) return false;
    if (state.grid) pushUndo();
    // Eski kayıtlarda bu alanlar yok: ilmek görünümü kapalı açılır
    setCraft(d.settings && d.settings.stitchType === 'xs' ? 'kanavice' : 'orgu');
    if (el.lookInput) el.lookInput.checked = false;
    Object.keys(d.settings || {}).forEach((k) => {
      const n = el[k]; if (!n || SETTINGS.indexOf(k) < 0) return;
      if (n.type === 'checkbox') n.checked = !!d.settings[k]; else n.value = d.settings[k];
    });
    chartCraft = craft();
    craftUI();
    state.img = null; state.src = d.src || null;
    if (el.photoPicked) el.photoPicked.hidden = true;
    document.body.classList.remove('has-photo');
    if (el.chartTitle) el.chartTitle.value = (d.title && String(d.title).slice(0, 60)) || 'Adsız şema';
    state.W = d.W; state.H = d.H; state.grid = Uint8Array.from(d.grid);
    setPalette(d.palette); recount();
    trApplyData(d.tracker || { cur: d.cur });
    state.cell = clamp(d.cell || 14, 4, 40);
    state.selected = 0; state.edited = false;
    if (state.src) {
      // Kayıtlı fotoğraf: ayar değişince şema yeniden hesaplanabilsin
      const img = new Image();
      img.onload = () => {
        state.img = img;
        if (el.previewImg) el.previewImg.src = state.src;
        if (el.photoPicked) el.photoPicked.hidden = false;
        document.body.classList.add('has-photo');
        updateHeightOut();
      };
      img.src = state.src;
    }
    updateHeightOut();
    saveTr();
    showChart(); renderAll();
    return true;
  }

  function saveProject() {
    if (!state.grid) { toast('Kaydedilecek bir şema yok'); return; }
    try { localStorage.setItem(isXS() ? STORE_XS : STORE_PROJECT, JSON.stringify(projectData())); toast('Proje bu tarayıcıya kaydedildi'); refreshSaved(); }
    catch (e) { toast('Kaydedilemedi: tarayıcı depolama alanı dolu. "Dosyaya kaydet"i dene.'); }
  }
  function loadProject(key) {
    const d = savedProject(key);
    if (!d) { toast('Kayıtlı proje bulunamadı'); return; }
    const ok = applyProject(d);
    if (ok) enterEditor(true);
    toast(ok ? 'Proje açıldı' : 'Kayıtlı proje bozuk görünüyor');
  }
  function exportJson() {
    if (!state.grid) { toast('Kaydedilecek bir şema yok'); return; }
    download(new Blob([JSON.stringify(projectData())], { type: 'application/json' }), fileBase() + '.json');
    toast('Proje dosyası indirildi');
  }
  function importJson(file) {
    if (!file) return;
    const r = new FileReader();
    r.onload = () => {
      let d = null;
      try { d = JSON.parse(r.result); } catch (e) { /* aşağıda */ }
      if (window.IlmekAmigurumi && window.IlmekAmigurumi.open(d)) { toast('Tarif dosyadan açıldı'); return; }
      const ok = applyProject(d);
      if (ok) enterEditor(true);
      toast(ok ? 'Proje dosyadan açıldı' : 'Bu dosya bir İlmek İlmek projesi değil');
    };
    r.onerror = () => toast('Dosya okunamadı');
    r.readAsText(file);
  }

  /* ---------- Olaylar ---------- */
  let debounceTimer = null;
  function scheduleGenerate() {
    updateHeightOut();
    if (!state.img) return;
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(generate, 250);
  }

  on(el.fileInput, 'change', (e) => { loadFile(e.target.files && e.target.files[0]); e.target.value = ''; });
  if (el.dropZone) {
    // #dropZone bir <label for="fileInput">; tıklama zaten dosya seçiciyi açar
    ['dragenter', 'dragover'].forEach((t) => on(el.dropZone, t, (e) => { e.preventDefault(); el.dropZone.classList.add('dragover'); }));
    ['dragleave', 'drop'].forEach((t) => on(el.dropZone, t, (e) => { e.preventDefault(); el.dropZone.classList.remove('dragover'); }));
    on(el.dropZone, 'drop', (e) => { const f = e.dataTransfer && e.dataTransfer.files[0]; if (f) loadFile(f); });
  }
  on(window, 'dragover', (e) => e.preventDefault());
  on(window, 'drop', (e) => e.preventDefault());
  on(document, 'paste', (e) => {
    const items = (e.clipboardData && e.clipboardData.items) || [];
    for (const it of items) {
      if (it.type && it.type.indexOf('image/') === 0) { loadFile(it.getAsFile()); e.preventDefault(); return; }
    }
  });

  ['widthInput', 'colorsInput', 'brightnessInput', 'contrastInput'].forEach((k) => on(el[k], 'input', scheduleGenerate));
  on(el.colorMode, 'change', scheduleGenerate);
  on(el.heightInput, 'input', () => { widthFromHeight(); scheduleGenerate(); });
  on(el.lockRatio, 'change', () => { updateHeightOut(); scheduleGenerate(); });
  on(el.fitMode, 'change', scheduleGenerate);
  on(el.ditherInput, 'change', scheduleGenerate);
  on(el.stitchType, 'change', () => {
    updateHeightOut();
    if (state.img) scheduleGenerate();
    else if (state.grid) { state.cur = clamp(state.cur, 0, stepCount() - 1); state.st = 0; renderAll(); }
  });
  ['symbolsInput', 'gridInput', 'numbersInput'].forEach((k) => on(el[k], 'change', renderChart));
  function lookChanged() {
    craftUI();
    renderChart();
    if (lookOn() && state.cell * screenDpr() < 6) toast((isXS() ? 'Çarpıları' : 'İlmekleri') + ' görmek için şemayı yakınlaştır');
  }
  on(el.lookInput, 'change', lookChanged);
  on(el.lookBtn, 'click', () => { el.lookInput.checked = !el.lookInput.checked; lookChanged(); });
  // Kumaş seyrekleştikçe iplik katı artar
  on(el.aidaInput, 'change', () => {
    if (el.strandsInput) el.strandsInput.value = aida() <= 11 ? 3 : aida() >= 18 ? 1 : 2;
    updateHeightOut(); if (state.grid) { renderAll(); drawPreview(); }
  });
  ['strandsInput', 'fabricInput'].forEach((k) => on(el[k], 'change', () => { if (state.grid) { renderAll(); drawPreview(); } }));
  on(el.generateBtn, 'click', () => {
    if (!state.img) { toast('Önce bir fotoğraf yükle'); showStep('photo'); return; }
    clearTimeout(debounceTimer); generate();
    state.undo = []; state.redo = [];
    enterEditor(true);
  });

  /* ---------- Yakınlaştırma: odak noktası yerinde kalır ---------- */
  function zoomTo(cell, cx, cy) {
    const w = el.chartWrap, cv = el.chartCanvas;
    if (!state.grid || !state.layout || !w) return;
    cell = clamp(cell, 4, 40);
    if (cx == null) {
      const wr = w.getBoundingClientRect();
      cx = wr.left + w.clientWidth / 2; cy = wr.top + w.clientHeight / 2;
    }
    const q = cellPos(cx, cy);
    state.cell = cell;
    renderChart();
    const r = cv.getBoundingClientRect(), L = state.layout;
    w.scrollLeft += r.left + L.m + q.fx * L.cell - cx;
    w.scrollTop += r.top + q.fy * L.cell - cy;
  }
  const zoom = (f) => zoomTo(Math.round(state.cell * f * 100) / 100);
  on(el.zoomIn, 'click', () => zoom(1.25));
  on(el.zoomOut, 'click', () => zoom(1 / 1.25));
  on(el.fitBtn, 'click', () => fitZoom());

  // Araç çubuğu
  document.querySelectorAll('.tool[data-tool]').forEach((b) => on(b, 'click', () => {
    const t = b.dataset.tool;
    setTool(t === 'hand' || state.tool === t ? 'hand' : t);
  }));
  on(el.undoBtn, 'click', undo);
  on(el.redoBtn, 'click', redo);

  // Tek dokunuş eylemi (kova, damlalık). El aracında dokunuş hiçbir şey yapmaz.
  function applyTap(p) {
    if (!p) return;
    if (state.tool === 'fill') {
      pushUndo();
      if (floodFill(p.i)) afterEdit(); else { state.undo.pop(); updateToolbar(); }
    } else if (state.tool === 'pick') {
      selectColor(state.grid[p.i]);
      setTool('pen');
      toast('Renk alındı: ' + state.palette[state.selected].abbr + ' · ' + state.palette[state.selected].name);
    } else if (state.tr.on) {
      trTap(p);
    }
  }

  /* ---------- İşaretçi hareketleri (fare, kalem, dokunmatik) ----------
   * Fare / kalem (Apple Pencil): boyama aracı seçiliyse her zaman boyar; El aracında kaydırır.
   *   Kalem basılıyken gelen dokunuşlar (avuç) yok sayılır.
   * Tek parmak: Kalem → boyar, Kova/Damlalık → dokununca uygular (sürüklenirse kaydırır), El → kaydırır.
   * İki parmak: her zaman kaydır + yakınlaştır. Çizim sırasında ikinci parmak gelirse yarım çizgi geri alınır.
   */
  const G = { pts: new Map(), mode: null, penId: null, penMode: null, lx: 0, ly: 0, sx: 0, sy: 0, pinch: null, praf: 0, samples: [], kin: 0 };
  const tPts = () => { const it = G.pts.values(); return [it.next().value, it.next().value]; };
  function panBy(dx, dy) {
    const w = el.chartWrap;
    w.scrollLeft += dx; w.scrollTop += dy;
  }
  function stopKinetic() { if (G.kin) { cancelAnimationFrame(G.kin); G.kin = 0; } }
  function trackVel(x, y) {
    const t = performance.now();
    G.samples.push({ x, y, t });
    while (G.samples.length > 2 && t - G.samples[0].t > 100) G.samples.shift();
  }
  // Parmak bırakılınca kayma biraz devam etsin (doğal kaydırma hissi)
  function startKinetic() {
    const s = G.samples, n = s.length;
    G.samples = [];
    if (n < 2) return;
    const a = s[0], b = s[n - 1], dt = b.t - a.t;
    if (dt <= 0 || performance.now() - b.t > 60) return;
    let vx = (a.x - b.x) / dt, vy = (a.y - b.y) / dt;
    if (Math.hypot(vx, vy) < 0.25) return;
    let last = performance.now();
    const step = (now) => {
      const d = Math.min(40, now - last); last = now;
      panBy(vx * d, vy * d);
      const k = Math.pow(0.94, d / 16);
      vx *= k; vy *= k;
      G.kin = Math.hypot(vx, vy) > 0.02 ? requestAnimationFrame(step) : 0;
    };
    G.kin = requestAnimationFrame(step);
  }

  // İki parmak: hareket sırasında yalnızca CSS dönüşümüyle önizleme, bitince tek ve keskin çizim
  function startPinch() {
    const [a, b] = tPts(), w = el.chartWrap, cv = el.chartCanvas;
    const m0 = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    G.pinch = {
      d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, m0, m: m0, s: 1,
      r0: cv.getBoundingClientRect(), c0: state.cell, L: state.layout,
      sl: w.scrollLeft, st: w.scrollTop
    };
    cv.style.transformOrigin = '0 0';
    cv.style.willChange = 'transform';
    G.mode = 'pinch';
  }
  function pinchFrame() {
    G.praf = 0;
    const P = G.pinch;
    if (!P || G.pts.size < 2) return;
    const [a, b] = tPts(), w = el.chartWrap;
    P.m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    P.s = clamp((Math.hypot(a.x - b.x, a.y - b.y) || 1) / P.d0, 4 / P.c0, 40 / P.c0);
    // Dönüşümsüz konum (kaydırma sınırına takılma olursa telafi edilir)
    const bx = P.r0.left - (w.scrollLeft - P.sl), by = P.r0.top - (w.scrollTop - P.st);
    const tx = P.m.x - P.s * (P.m0.x - P.r0.left) - bx, ty = P.m.y - P.s * (P.m0.y - P.r0.top) - by;
    el.chartCanvas.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + P.s + ')';
  }
  function endPinch() {
    const P = G.pinch, cv = el.chartCanvas, w = el.chartWrap;
    if (G.praf) { cancelAnimationFrame(G.praf); G.praf = 0; }
    G.pinch = null;
    cv.style.transform = ''; cv.style.willChange = '';
    if (!P) return;
    // Parmakların altındaki şema noktası
    const fx = (P.m0.x - P.r0.left - P.L.m) / P.c0, fy = (P.m0.y - P.r0.top) / P.c0;
    const cell = snapCell(clamp(P.c0 * P.s, 4, 40));
    if (Math.abs(cell - P.c0) > 1e-6) { state.cell = cell; renderChart(); }
    const r = cv.getBoundingClientRect(), L = state.layout;
    w.scrollLeft += r.left + L.m + fx * L.cell - P.m.x;
    w.scrollTop += r.top + fy * L.cell - P.m.y;
  }

  // Kalem basılıyken parmakla yapılan her şeyi iptal et
  function abortTouches() {
    if (G.mode === 'paint') cancelStroke();
    if (G.mode === 'pinch') endPinch();
    G.pts.clear(); G.mode = null; G.samples = [];
  }

  function onDown(e) {
    if (!state.grid || !state.layout) return;
    stopKinetic();
    const w = el.chartWrap, t = e.pointerType;
    if (t !== 'touch') {
      if (G.penId != null) return;
      if (t === 'mouse') {
        if (e.button !== 0 && e.button !== 1) return;
        // Kaydırma çubuğuna tıklama: tarayıcıya bırak
        if (e.target === w && (e.offsetX > w.clientWidth || e.offsetY > w.clientHeight)) return;
        if (e.button === 0 && isPaintTool() && e.target !== el.chartCanvas && state.tool !== 'pen') return;
      }
      if (G.pts.size) abortTouches();
      e.preventDefault();
      G.penId = e.pointerId;
      try { w.setPointerCapture(e.pointerId); } catch (err) { /* yok say */ }
      G.lx = G.sx = e.clientX; G.ly = G.sy = e.clientY;
      G.penBtn = e.button;
      if (e.button === 1 || !isPaintTool()) { G.penMode = 'pan'; w.classList.add('grabbing'); }
      else if (state.tool === 'pen') { G.penMode = 'paint'; beginStroke(); strokeEvent(e); }
      else { G.penMode = null; applyTap(cellAt(e)); }
      return;
    }
    // Dokunmatik
    if (G.penId != null) return; // avuç / bilek dokunuşu
    e.preventDefault();
    try { w.setPointerCapture(e.pointerId); } catch (err) { /* yok say */ }
    G.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (G.pts.size === 1) {
      G.sx = G.lx = e.clientX; G.sy = G.ly = e.clientY;
      G.samples = [];
      if (state.tool === 'pen') { G.mode = 'paint'; beginStroke(); strokeEvent(e); }
      else G.mode = 'tap'; // dokunuş: uygula (kova, damlalık, sıra seçimi); sürüklenirse kaydır
    } else if (G.pts.size === 2) {
      if (G.mode === 'paint') cancelStroke();
      startPinch();
    }
  }
  function onMove(e) {
    if (e.pointerId === G.penId) {
      if (G.penMode === 'paint') strokeEvent(e);
      else if (G.penMode === 'pan') { panBy(G.lx - e.clientX, G.ly - e.clientY); G.lx = e.clientX; G.ly = e.clientY; }
      return;
    }
    const p = G.pts.get(e.pointerId);
    if (!p) return;
    p.x = e.clientX; p.y = e.clientY;
    if (G.mode === 'paint') { strokeEvent(e); return; }
    if (G.mode === 'pinch') { if (!G.praf) G.praf = requestAnimationFrame(pinchFrame); return; }
    if (G.mode === 'tap') {
      if (Math.hypot(e.clientX - G.sx, e.clientY - G.sy) < 10) return;
      G.mode = 'pan';
    }
    if (G.mode === 'pan' || G.mode === 'pan2') {
      panBy(G.lx - e.clientX, G.ly - e.clientY);
      G.lx = e.clientX; G.ly = e.clientY;
      trackVel(e.clientX, e.clientY);
    }
  }
  function onUp(e) {
    if (e.pointerId === G.penId) {
      if (G.penMode === 'paint') finishPaint();
      // Kaydırma modunda yerinde tıklama: sıra takibinde konumu ayarlar
      else if (G.penMode === 'pan' && G.penBtn === 0 && e.type === 'pointerup' && Math.hypot(e.clientX - G.sx, e.clientY - G.sy) < 6) applyTap(cellAt(e));
      G.penId = null; G.penMode = null;
      el.chartWrap.classList.remove('grabbing');
      return;
    }
    if (!G.pts.has(e.pointerId)) return;
    G.pts.delete(e.pointerId);
    const left = G.pts.size;
    if (G.mode === 'paint') { finishPaint(); G.mode = null; }
    else if (G.mode === 'tap') { if (e.type === 'pointerup' && !left) applyTap(cellAt(e)); G.mode = left ? G.mode : null; }
    else if (G.mode === 'pinch' && left < 2) {
      endPinch();
      // Kalan parmak yalnızca kaydırır (boyamaz) — tüm parmaklar kalkana kadar
      if (left) { const p = G.pts.values().next().value; G.mode = 'pan2'; G.lx = p.x; G.ly = p.y; G.samples = []; }
      else G.mode = null;
    } else if ((G.mode === 'pan' || G.mode === 'pan2') && !left) { if (e.type === 'pointerup') startKinetic(); G.mode = null; }
    if (!left) G.mode = null;
  }
  on(el.chartWrap, 'pointerdown', onDown);
  on(el.chartWrap, 'pointermove', onMove);
  on(el.chartWrap, 'pointerup', onUp);
  on(el.chartWrap, 'pointercancel', onUp);
  on(el.chartWrap, 'lostpointercapture', (e) => { if (e.pointerId === G.penId || G.pts.has(e.pointerId)) onUp(e); });
  // Uzun basınca menü / büyüteç çıkmasın
  on(el.chartWrap, 'contextmenu', (e) => e.preventDefault());
  // Ctrl + tekerlek (ve dokunmatik yüzey kıstırma): imlecin olduğu yere yakınlaştır
  let wheelZ = null;
  on(el.chartWrap, 'wheel', (e) => {
    if (!e.ctrlKey || !state.grid) return;
    e.preventDefault();
    if (!wheelZ) {
      wheelZ = { f: 1, x: e.clientX, y: e.clientY };
      requestAnimationFrame(() => { const z = wheelZ; wheelZ = null; zoomTo(snapCell(state.cell * z.f), z.x, z.y); });
    }
    wheelZ.f *= Math.exp(-clamp(e.deltaY, -50, 50) * 0.01);
    wheelZ.x = e.clientX; wheelZ.y = e.clientY;
  }, { passive: false });
  // iOS Safari: düzenleyicide sayfa yakınlaştırması olmasın
  ['gesturestart', 'gesturechange'].forEach((t) => on(document, t, (e) => { if (isEditor()) e.preventDefault(); }, { passive: false }));
  on(el.chartWrap, 'touchmove', (e) => e.preventDefault(), { passive: false });

  /* ---------- Sığdır ---------- */
  // Şemayı çalışma alanına (genişlik ve yükseklik) sığdır
  function fitZoom(minCell) {
    const w = el.chartWrap;
    if (!state.grid || !w || !w.clientWidth) return;
    const cs = getComputedStyle(w), numbers = checked(el.numbersInput, true);
    const aw = w.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 2;
    const ah = w.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 2;
    if (aw <= 0 || ah <= 0) return;
    let cell = 40;
    while (cell > 4) {
      const g = chartGeometry(cell, numbers);
      if (g.w <= aw && g.h <= ah) break;
      cell -= 1 / screenDpr();
    }
    if (minCell) cell = Math.max(cell, minCell);
    // Telefonda çok küçük kalmasın: genişliğe göre sığdır, dikeyde kaydırılabilir
    if (isMobile() && cell < 8) {
      let c2 = 40;
      while (c2 > 4 && chartGeometry(c2, numbers).w > aw) c2 -= 0.5;
      cell = Math.max(cell, Math.min(c2, 8));
    }
    // Aşağı yuvarla: piksel oturtma şemayı alandan taşırmasın
    const d = screenDpr();
    state.cell = Math.max(4, Math.floor(cell * d + 1e-6) / d);
    renderChart();
    w.scrollLeft = 0;
    w.scrollTop = isXS() ? 0 : w.scrollHeight; // örgüde 1. sıra en altta
  }

  /* ---------- Görünümler: başlangıç sihirbazı ve düzenleyici ---------- */
  const CREDIT = 'İlmek İlmek · Turhan Sarımsak tarafından yapıldı';
  const STEP_NAMES = { start: 'Yeni şema', photo: 'Fotoğraftan', settings: 'Şema ayarları', blank: 'Boş şema' };
  const PAGE_NAMES = { new: 'Yeni şema', projects: 'Projelerim', help: 'Nasıl kullanılır', about: 'Hakkında', amigurumi: 'Amigurumi tarifi' };
  const isEditor = () => state.view === 'editor';

  function chartName() { return ((el.chartTitle && el.chartTitle.value) || '').trim() || 'Adsız şema'; }
  function titleFromFile(name) {
    const t = String(name || '').replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim().slice(0, 60);
    return t || 'Adsız şema';
  }
  function fileBase() {
    const map = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'İ': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u' };
    const s = chartName().replace(/[çğıİöşü]/gi, (c) => map[c] || map[c.toLowerCase()] || c).toLowerCase()
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
    return s || 'ilmek-sema';
  }

  function savedProject(key) {
    try { return JSON.parse(localStorage.getItem(key || STORE_PROJECT) || 'null'); } catch (e) { return null; }
  }
  function savedDesc(d) {
    const date = d.saved ? new Date(d.saved).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
    return d.W + ' × ' + d.H + ' · ' + d.palette.length + ' renk' + (date ? ' · ' + date : '');
  }
  function refreshSaved() {
    const d = savedProject();
    if (el.tileSaved) el.tileSaved.hidden = !d;
    if (d && el.tileSavedDesc) el.tileSavedDesc.textContent = (d.title || 'Adsız şema') + ' · ' + savedDesc(d);
    const x = savedProject(STORE_XS);
    if (el.tileXsSaved) el.tileXsSaved.hidden = !x;
    if (x && el.tileXsSavedDesc) el.tileXsSavedDesc.textContent = (x.title || 'Adsız şema') + ' · ' + savedDesc(x);
    if (el.tileCurrent) el.tileCurrent.hidden = !state.grid;
    if (window.IlmekAmigurumi) window.IlmekAmigurumi.refresh();
    if (currentPage === 'projects') renderProjects();
  }
  function renderProjects() {
    const box = el.projectsList;
    if (!box) return;
    const list = [[savedProject(), 'continue-saved', 'Örgü şeması'], [savedProject(STORE_XS), 'continue-xs', 'Kanaviçe']].filter(([d]) => d && Array.isArray(d.grid));
    const ami = window.IlmekAmigurumi ? window.IlmekAmigurumi.listHtml() : '';
    if (!list.length && !ami) {
      box.innerHTML = '<p class="muted" style="margin:0 0 14px">Henüz kaydedilmiş bir proje yok. Düzenleyicide "Kaydet" düğmesiyle şemanı bu tarayıcıya kaydedebilirsin.</p>' +
        '<button type="button" class="btn btn-primary" data-page-go="new">Yeni şema oluştur</button>';
      return;
    }
    box.innerHTML = list.map(([d, action, kind]) => '<div class="proj"><canvas width="64" height="64"></canvas><div class="proj-info"><strong>' + esc(d.title || 'Adsız şema') +
      '</strong><small>' + kind + ' · ' + esc(savedDesc(d)) + '</small></div><button type="button" class="btn btn-primary" data-action="' + action + '">Aç</button></div>').join('') + ami;
    list.forEach(([d], i) => drawThumb(box.querySelectorAll('canvas')[i], d));
  }
  function drawThumb(cv, d) {
    if (!cv) return;
    const cell = Math.max(0.5, Math.min(64 / d.W, 64 / d.H)), ctx = cv.getContext('2d');
    const ox = (64 - d.W * cell) / 2, oy = (64 - d.H * cell) / 2;
    for (let y = 0; y < d.H; y++) for (let x = 0; x < d.W; x++) {
      const c = d.palette[d.grid[y * d.W + x]] || { r: 255, g: 255, b: 255 };
      ctx.fillStyle = 'rgb(' + c.r + ',' + c.g + ',' + c.b + ')';
      ctx.fillRect(ox + x * cell, oy + y * cell, Math.ceil(cell), Math.ceil(cell));
    }
  }

  let currentPage = 'new', currentStep = 'start';
  function showPage(name) {
    if (!PAGE_NAMES[name]) return;
    currentPage = name;
    document.body.classList.toggle('on-ami', name === 'amigurumi');
    document.querySelectorAll('.page').forEach((p) => { p.hidden = p.dataset.page !== name; });
    document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('active', b.dataset.page === name));
    if (el.topTitle) el.topTitle.textContent = name === 'new' ? STEP_NAMES[currentStep] : PAGE_NAMES[name];
    if (name === 'projects') renderProjects();
    document.body.classList.remove('nav-open');
    window.scrollTo(0, 0);
  }
  function showStep(name) {
    if (!STEP_NAMES[name]) return;
    if (name === 'settings' && !state.img) name = 'photo';
    currentStep = name;
    if (isEditor()) leaveEditor(true);
    if (currentPage !== 'new') showPage('new');
    document.querySelectorAll('.wstep').forEach((s) => { s.hidden = s.dataset.step !== name; });
    if (el.crumbCurrent) el.crumbCurrent.textContent = STEP_NAMES[name];
    if (el.topTitle) el.topTitle.textContent = STEP_NAMES[name];
    if (name === 'start') { setCraft('orgu'); refreshSaved(); }
    craftUI();
    if (name === 'settings') {
      // Fotoğraf öbür bölümde yüklendiyse şemayı bu bölümün ayarlarıyla hesapla
      if (chartCraft !== craft()) generate();
      updateHeightOut();
      requestAnimationFrame(drawPreview);
    }
    window.scrollTo(0, 0);
  }

  function placeSettings(slot) {
    if (el.settingsForm && slot && el.settingsForm.parentElement !== slot) slot.appendChild(el.settingsForm);
  }
  function syncToggles() {
    const b = document.body, m = isCompact(), so = b.classList.contains('settings-open');
    if (el.toggleRight) el.toggleRight.setAttribute('aria-pressed', String(m ? b.classList.contains('drawer-right') : !b.classList.contains('right-collapsed')));
    if (el.settingsBtn) el.settingsBtn.setAttribute('aria-pressed', String(so));
    if (el.settingsDrawer) el.settingsDrawer.setAttribute('aria-hidden', String(!so));
    if (el.backdrop) el.backdrop.hidden = !(so || (m && b.classList.contains('drawer-right')));
  }
  function closeDrawers() {
    document.body.classList.remove('drawer-right', 'settings-open');
    syncToggles();
  }
  function togglePanel() {
    const b = document.body;
    b.classList.remove('settings-open');
    if (isCompact()) b.classList.toggle('drawer-right');
    else b.classList.toggle('right-collapsed');
    syncToggles();
  }
  function toggleSettings() {
    const b = document.body, open = !b.classList.contains('settings-open');
    b.classList.remove('drawer-right');
    b.classList.toggle('settings-open', open);
    syncToggles();
  }
  function enterEditor(fresh) {
    if (!state.grid) return;
    state.view = 'editor';
    document.body.classList.remove('view-start', 'nav-open');
    document.body.classList.add('view-editor');
    if (el.startView) el.startView.hidden = true;
    if (el.editorView) el.editorView.hidden = false;
    placeSettings(el.settingsSlotEditor);
    closeDrawers();
    window.scrollTo(0, 0);
    if (fresh) { state.undo = []; state.redo = []; }
    renderAll();
    if (fresh) requestAnimationFrame(() => fitZoom(isMobile() ? 0 : coarse() ? 12 : 14));
  }
  function leaveEditor(silent) {
    if (trDlgOpen()) closeTrDlg();
    if (editIsOpen()) closeEdit();
    if (paletteIsOpen()) closePalette();
    closeOverlays();
    state.view = 'start';
    document.body.classList.remove('view-editor');
    document.body.classList.add('view-start');
    if (el.editorView) el.editorView.hidden = true;
    if (el.startView) el.startView.hidden = false;
    placeSettings(el.settingsSlotWizard);
    if (!silent) showStep('start');
  }
  function toggleMenu(open) {
    if (!el.exportMenu) return;
    const v = open == null ? el.exportMenu.hidden : open;
    el.exportMenu.hidden = !v;
    if (el.exportBtn) el.exportBtn.setAttribute('aria-expanded', String(v));
  }
  function closeOverlays() {
    let any = false;
    if (el.exportMenu && !el.exportMenu.hidden) { toggleMenu(false); any = true; }
    const b = document.body;
    if (b.classList.contains('settings-open') || b.classList.contains('drawer-right')) { closeDrawers(); any = true; }
    if (b.classList.contains('nav-open')) { b.classList.remove('nav-open'); any = true; }
    return any;
  }

  // Sihirbaz olayları
  on(document, 'click', (e) => {
    const t = e.target;
    const act = t.closest('[data-action]');
    if (act) {
      const a = act.dataset.action;
      if (act.dataset.craft) setCraft(act.dataset.craft);
      if (a === 'photo') showStep(state.img && chartCraft === craft() ? 'settings' : 'photo');
      else if (a === 'continue-xs') loadProject(STORE_XS);
      else if (a === 'blank') { showStep('blank'); blankNote(); }
      else if (a === 'open-file') { if (el.importFile) el.importFile.click(); }
      else if (a === 'continue-saved') loadProject();
      else if (a === 'continue-current') { setCraft(chartCraft); enterEditor(false); }
      return;
    }
    const back = t.closest('[data-back]');
    if (back) { showStep(back.dataset.back); return; }
    const go = t.closest('[data-goto]');
    if (go) { showStep(go.dataset.goto); return; }
    const pg = t.closest('[data-page], [data-page-go]');
    if (pg && !pg.classList.contains('page')) {
      e.preventDefault();
      const name = pg.dataset.page || pg.dataset.pageGo;
      showPage(name);
      if (name === 'new') showStep('start');
      return;
    }
    if (t.closest('[data-close-nav]')) { document.body.classList.remove('nav-open'); return; }
    if (t.closest('[data-close-drawer]')) { closeDrawers(); return; }
    // Dışarı tıklanınca menüleri kapat
    if (el.exportMenu && !el.exportMenu.hidden && !t.closest('.dropdown')) toggleMenu(false);
    if (el.palMoreMenu && !el.palMoreMenu.hidden && !t.closest('#palMoreBtn')) palMenu(false);
    if (document.body.classList.contains('nav-open') && !t.closest('#sideNav') && !t.closest('#navToggle')) document.body.classList.remove('nav-open');
  });
  on(el.navToggle, 'click', () => {
    if (isMobile()) document.body.classList.toggle('nav-open');
    else document.body.classList.toggle('nav-collapsed');
  });
  on(el.topUpload, 'click', () => { showStep('photo'); if (el.fileInput) el.fileInput.click(); });

  // Düzenleyici olayları
  on(el.backBtn, 'click', () => leaveEditor(false));
  on(el.toggleRight, 'click', togglePanel);
  on(el.settingsBtn, 'click', toggleSettings);
  on(el.settingsClose, 'click', closeDrawers);
  on(el.backdrop, 'click', closeDrawers);
  on(el.exportBtn, 'click', (e) => { e.stopPropagation(); toggleMenu(); });
  on(el.exportMenu, 'click', (e) => { if (e.target.closest('button')) toggleMenu(false); });
  // Şema adı değişince takip konumu yeni ada taşınır (eski adla kayıt silinir)
  function renameTr() {
    if (!state.grid) return;
    const old = state.trLastKey;
    saveTr();
    if (old && old !== trKey()) {
      try {
        const all = JSON.parse(localStorage.getItem(STORE_TRACK) || '{}') || {};
        delete all[old]; localStorage.setItem(STORE_TRACK, JSON.stringify(all));
      } catch (e) { /* yok say */ }
    }
  }
  on(el.chartTitle, 'input', renameTr);
  on(el.chartTitle, 'change', () => { if (!el.chartTitle.value.trim()) el.chartTitle.value = 'Adsız şema'; renameTr(); });
  on(el.chartTitle, 'keydown', (e) => { if (e.key === 'Enter') el.chartTitle.blur(); });
  if (mq.addEventListener) mq.addEventListener('change', () => { closeDrawers(); document.body.classList.remove('nav-open'); });
  if (mqCompact.addEventListener) mqCompact.addEventListener('change', closeDrawers);
  // iOS: adres çubuğu / klavye açılınca görünür yükseklik
  const vv = window.visualViewport;
  const syncVh = () => { if (vv) document.documentElement.style.setProperty('--vvh', Math.round(vv.height) + 'px'); };
  if (vv) { vv.addEventListener('resize', syncVh); syncVh(); }
  on(window, 'resize', () => { if (!isEditor() && currentStep === 'settings') drawPreview(); });
  /* ---------- Renk şeridi, Renk paleti ve Rengi düzenle pencereleri ---------- */
  function hsv2rgb(h, s, v) {
    const f = (n) => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
    return { r: Math.round(f(5) * 255), g: Math.round(f(3) * 255), b: Math.round(f(1) * 255) };
  }
  function rgb2hsv(c) {
    const r = c.r / 255, g = c.g / 255, b = c.b / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let h = 0;
    if (d) {
      if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4;
      h *= 60; if (h < 0) h += 360;
    }
    return { h, s: mx ? d / mx : 0, v: mx };
  }
  const inkOn = (c) => (lum(c) > 140 ? '#1f2937' : '#ffffff');
  // 10 × 8 hazır renk: griler, canlı tonlar, 3 açık ton, 3 koyu ton
  const PRESET_HUES = [0, 28, 50, 90, 130, 175, 198, 222, 268, 312];
  const PRESETS = (function () {
    const out = [];
    for (let i = 0; i < 10; i++) { const v = Math.round(i * 255 / 9); out.push({ r: v, g: v, b: v }); }
    PRESET_HUES.forEach((h) => out.push(hsv2rgb(h, 1, 1)));
    [[0.14, 1], [0.3, 1], [0.52, 0.98], [0.85, 0.8], [0.9, 0.58], [0.9, 0.38]].forEach(([s, v]) => PRESET_HUES.forEach((h) => out.push(hsv2rgb(h, s, v))));
    return out.map((c) => Object.assign(c, { hex: hex(c) }));
  })();
  const SYM_OPTIONS = ['●', '▲', '■', '◆', '★', '✚', '×', '○', '△', '□', '◇', '☆', '♥', '♦', '♣', '♠', '+', '#', '=', '/', '1', '2', '3'];

  const paletteIsOpen = () => !!(el.paletteDlg && !el.paletteDlg.hidden);
  const editIsOpen = () => !!(el.editDlg && !el.editDlg.hidden);
  function pushSnap(s) {
    state.undo.push(s);
    if (state.undo.length > UNDO_LIMIT) state.undo.shift();
    state.redo = [];
    updateToolbar();
  }
  function syncModalClass() { document.body.classList.toggle('modal-open', paletteIsOpen() || editIsOpen() || trDlgOpen()); }

  function mergeChooser(i) {
    const c = state.palette[i];
    return '<strong>Bu rengin ilmekleri hangi renge geçsin?</strong>' +
      '<span class="hint">' + esc(c.abbr + ' · ' + c.name) + ' rengindeki ' + fmt(c.count) + ' ilmek seçtiğin renge geçer ve bu renk silinir.</span>' +
      '<div class="merge-opts">' + state.palette.map((o, j) => j === i ? '' :
        '<button type="button" class="merge-opt" data-merge="' + j + '"><span class="pal-sw" style="background:' + o.hex + ';color:' + inkOn(o) + '">' + esc(o.sym) + '</span>' +
        esc(o.abbr + ' · ' + o.name) + '</button>').join('') + '</div>' +
      '<button type="button" class="link-btn merge-cancel" data-merge-cancel>Vazgeç</button>';
  }

  /* Renk paleti */
  let palMerge = -1, palPending = null;
  function renderPaletteTable() {
    if (!el.palBody || !state.grid) return;
    const n = state.palette.length;
    el.palBody.innerHTML = state.palette.map((c, i) => {
      let row = '<tr data-i="' + i + '"' + (i === state.selected ? ' class="sel"' : '') + '>' +
        '<td class="t-sw"><button type="button" class="pal-sw" data-act="color" style="background:' + c.hex + ';color:' + inkOn(c) + '" title="Rengi değiştir">' + esc(c.sym) + '</button></td>' +
        '<td class="t-abbr"><input type="text" data-f="abbr" maxlength="6" value="' + esc(c.abbr) + '" aria-label="Kısaltma" autocomplete="off"></td>' +
        '<td class="t-name"><input type="text" data-f="name" maxlength="40" value="' + esc(c.name) + '" aria-label="Açıklama" autocomplete="off"></td>' +
        '<td class="pal-count" title="Bu renkteki ilmek sayısı">' + fmt(c.count) + '</td>' +
        '<td class="t-move"><span class="pal-btns"><button type="button" class="mini" data-act="up" title="Yukarı taşı" aria-label="Yukarı taşı"' + (i === 0 ? ' disabled' : '') + '><svg class="i"><use href="#i-up"/></svg></button>' +
        '<button type="button" class="mini" data-act="down" title="Aşağı taşı" aria-label="Aşağı taşı"' + (i === n - 1 ? ' disabled' : '') + '><svg class="i"><use href="#i-down"/></svg></button></span></td>' +
        '<td class="t-edit"><button type="button" class="mini" data-act="edit" title="Düzenle" aria-label="Düzenle"><svg class="i"><use href="#i-wrench"/></svg></button></td>' +
        '<td class="t-del"><button type="button" class="mini del" data-act="del" title="Sil" aria-label="Sil"' + (n <= 1 ? ' disabled' : '') + '><svg class="i"><use href="#i-close"/></svg></button></td></tr>';
      if (palMerge === i) row += '<tr class="merge-row"><td colspan="7"><div class="merge-box">' + mergeChooser(i) + '</div></td></tr>';
      return row;
    }).join('');
  }
  function openPalette() {
    if (!state.grid || !el.paletteDlg) return;
    palMerge = -1;
    closeDrawers();
    renderPaletteTable();
    el.paletteDlg.hidden = false;
    syncModalClass();
    const b = el.paletteDlg.querySelector('[data-close-modal]');
    if (b) b.focus({ preventScroll: true });
  }
  function closePalette() {
    if (!paletteIsOpen()) return;
    palMenu(false);
    if (document.activeElement && el.paletteDlg.contains(document.activeElement)) document.activeElement.blur();
    el.paletteDlg.hidden = true;
    palMerge = -1;
    syncModalClass();
  }
  function palMenu(open) {
    if (!el.palMoreMenu) return;
    const v = open == null ? el.palMoreMenu.hidden : open;
    el.palMoreMenu.hidden = !v;
    if (el.palMoreBtn) el.palMoreBtn.setAttribute('aria-expanded', String(v));
  }
  on(el.palMoreBtn, 'click', (e) => { e.stopPropagation(); palMenu(); });
  on(el.palMoreMenu, 'click', (e) => {
    const b = e.target.closest('[data-pal]');
    if (!b) return;
    palMenu(false);
    if (b.dataset.pal === 'unused') removeUnused();
    else if (b.dataset.pal === 'sort') sortByUsage();
    else if (b.dataset.pal === 'abbr') resetAbbrs();
  });
  on(el.palAdd, 'click', () => openEdit(-1, 'color'));
  on(el.palBody, 'click', (e) => {
    const m = e.target.closest('[data-merge]');
    if (m) {
      const i = palMerge; palMerge = -1;
      if (removeColor(i, +m.dataset.merge)) toast('Renkler birleştirildi');
      return;
    }
    if (e.target.closest('[data-merge-cancel]')) { palMerge = -1; renderPaletteTable(); return; }
    const b = e.target.closest('[data-act]');
    const tr = e.target.closest('tr[data-i]');
    if (!b || !tr || b.disabled) return;
    const i = +tr.dataset.i, act = b.dataset.act;
    if (act === 'color') openEdit(i, 'color');
    else if (act === 'edit') openEdit(i, 'desc');
    else if (act === 'up') moveColor(i, -1);
    else if (act === 'down') moveColor(i, 1);
    else if (act === 'del') {
      if (state.palette.length <= 1) { toast('En az bir renk kalmalı'); return; }
      if (!state.palette[i].count) { palMerge = -1; if (removeColor(i, -1)) toast('Renk silindi'); }
      else { palMerge = palMerge === i ? -1 : i; renderPaletteTable(); }
    }
  });
  on(el.palBody, 'focusin', (e) => {
    if (e.target.matches('input[data-f]')) palPending = snapshot();
  });
  on(el.palBody, 'input', (e) => {
    const inp = e.target, tr = inp.closest('tr[data-i]');
    if (!inp.matches('input[data-f]') || !tr) return;
    const c = state.palette[+tr.dataset.i];
    if (!c) return;
    const f = inp.dataset.f, v = cleanText(inp.value, f === 'abbr' ? 6 : 40);
    if (!v || v === c[f]) return;
    if (palPending) { pushSnap(palPending); palPending = null; }
    if (f === 'abbr') {
      if (c.sym === firstChar(c.abbr)) c.sym = firstChar(v);
      c.abbr = v;
      const sw = tr.querySelector('.pal-sw');
      if (sw) sw.textContent = c.sym;
    } else c.name = v;
    state.edited = true;
    renderLive();
  });
  on(el.palBody, 'change', (e) => {
    const inp = e.target, tr = inp.closest('tr[data-i]');
    if (!inp.matches('input[data-f]') || !tr) return;
    const c = state.palette[+tr.dataset.i];
    if (c && !cleanText(inp.value, 40)) inp.value = c[inp.dataset.f];
  });

  /* Rengi düzenle */
  const ed = { i: -1, r: 0, g: 0, b: 0, h: 0, s: 0, v: 0, abbr: '', name: '', sym: '', nameAuto: true, symAuto: true };
  if (el.presetGrid) {
    el.presetGrid.innerHTML = PRESETS.map((c, k) => '<button type="button" data-k="' + k + '" style="background:' + c.hex + '" title="' + c.hex + ' · ' + esc(colorName(c)) + '" aria-label="' + c.hex + '"></button>').join('');
  }
  function edShowTab(name) {
    if (!el.editDlg) return;
    el.editDlg.querySelectorAll('[data-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === name)));
    el.editDlg.querySelectorAll('[data-pane]').forEach((p) => { p.hidden = p.dataset.pane !== name; });
  }
  function edPreview() {
    const c = { r: ed.r, g: ed.g, b: ed.b };
    if (el.edSwatch) { el.edSwatch.style.background = hex(c); el.edSwatch.style.color = inkOn(c); el.edSwatch.textContent = ed.sym; }
    if (el.edPrevName) el.edPrevName.textContent = (ed.abbr || '?') + ' · ' + (ed.name || colorName(c));
    if (el.edPrevMeta) {
      const cnt = ed.i >= 0 && state.palette[ed.i] ? fmt(state.palette[ed.i].count) + ' ' + unit() : 'yeni renk';
      el.edPrevMeta.textContent = hex(c) + ' · ' + cnt;
    }
  }
  function edSymGrid() {
    if (!el.symGrid) return;
    const auto = firstChar(ed.abbr) || '?';
    el.symGrid.innerHTML = '<button type="button" data-sym="' + esc(auto) + '" data-auto="1" title="Kısaltmanın ilk harfi"' + (ed.symAuto ? ' class="active"' : '') + '>' + esc(auto) + '</button>' +
      SYM_OPTIONS.map((s) => '<button type="button" data-sym="' + s + '"' + (!ed.symAuto && ed.sym === s ? ' class="active"' : '') + '>' + s + '</button>').join('');
    if (el.edSym && document.activeElement !== el.edSym) el.edSym.value = ed.symAuto || SYM_OPTIONS.indexOf(ed.sym) >= 0 ? '' : ed.sym;
  }
  function edPaint(fromHex) {
    const c = { r: ed.r, g: ed.g, b: ed.b }, h = hex(c);
    if (el.svBox) el.svBox.style.backgroundColor = hex(hsv2rgb(ed.h, 1, 1));
    if (el.svDot) { el.svDot.style.left = (ed.s * 100) + '%'; el.svDot.style.top = ((1 - ed.v) * 100) + '%'; el.svDot.style.background = h; }
    if (el.hueDot) { el.hueDot.style.left = (ed.h / 360 * 100) + '%'; el.hueDot.style.background = hex(hsv2rgb(ed.h, 1, 1)); }
    if (el.edHex && !fromHex) el.edHex.value = h;
    if (el.presetGrid) el.presetGrid.querySelectorAll('button').forEach((b) => b.classList.toggle('active', PRESETS[+b.dataset.k].hex === h));
    edPreview();
  }
  function edSetRgb(c, keepHsv, fromHex) {
    ed.r = clamp(Math.round(c.r), 0, 255); ed.g = clamp(Math.round(c.g), 0, 255); ed.b = clamp(Math.round(c.b), 0, 255);
    if (!keepHsv) {
      const v = rgb2hsv(ed);
      if (v.s > 0 && v.v > 0) ed.h = v.h;
      ed.s = v.s; ed.v = v.v;
    }
    if (ed.nameAuto) { ed.name = colorName(ed); if (el.edName) el.edName.value = ed.name; }
    edPaint(fromHex);
  }
  function edSetHsv(h, s, v) {
    ed.h = clamp(h, 0, 359.9); ed.s = clamp(s, 0, 1); ed.v = clamp(v, 0, 1);
    edSetRgb(hsv2rgb(ed.h, ed.s, ed.v), true);
  }
  function openEdit(i, tab) {
    if (!state.grid || !el.editDlg) return;
    if (i < 0 && state.palette.length >= MAX_COLORS) { toast('En fazla ' + MAX_COLORS + ' renk eklenebilir'); return; }
    const c = i >= 0 ? state.palette[i] : null;
    if (i >= 0 && !c) return;
    ed.i = i;
    ed.abbr = c ? c.abbr : nextAbbr();
    const rgb = c ? { r: c.r, g: c.g, b: c.b } : hsv2rgb(PRESET_HUES[state.palette.length % 10], 0.75, 0.9);
    ed.name = c ? c.name : colorName(rgb);
    ed.sym = c ? c.sym : firstChar(ed.abbr);
    ed.nameAuto = !c || c.name === colorName(c);
    ed.symAuto = ed.sym === firstChar(ed.abbr);
    if (el.edAbbr) el.edAbbr.value = ed.abbr;
    if (el.edName) el.edName.value = ed.name;
    if (el.edSym) el.edSym.value = '';
    if (el.editTitle) el.editTitle.textContent = c ? 'Rengi düzenle' : 'Yeni renk';
    if (el.edDelete) el.edDelete.textContent = c ? 'Sil' : 'Vazgeç';
    if (el.edMerge) { el.edMerge.hidden = true; el.edMerge.innerHTML = ''; }
    ed.h = 0;
    edSetRgb(rgb);
    edSymGrid();
    edShowTab(tab || 'color');
    el.editDlg.hidden = false;
    syncModalClass();
    const t = el.editDlg.querySelector('[data-tab][aria-selected="true"]');
    if (t) t.focus({ preventScroll: true });
  }
  function closeEdit() {
    if (!editIsOpen()) return;
    if (document.activeElement && el.editDlg.contains(document.activeElement)) document.activeElement.blur();
    el.editDlg.hidden = true;
    if (el.edMerge) el.edMerge.hidden = true;
    syncModalClass();
  }
  // Yeni renk Uygula'ya basılana kadar palete eklenmez: İptal onu kaldırmış olur
  function cancelEdit() { closeEdit(); }
  function applyEdit() {
    if (!editIsOpen()) return;
    const isNew = ed.i < 0, c = isNew ? null : state.palette[ed.i];
    const abbr = cleanText(el.edAbbr ? el.edAbbr.value : ed.abbr, 6) || (isNew ? nextAbbr() : c.abbr);
    const name = cleanText(el.edName ? el.edName.value : ed.name, 40) || colorName(ed);
    const sym = (ed.symAuto ? firstChar(abbr) : firstChar(ed.sym)) || firstChar(abbr) || '?';
    if (isNew) {
      if (state.palette.length >= MAX_COLORS) { closeEdit(); return; }
      pushUndo();
      const n = state.palette.length;
      state.palette.push(decorate({ r: ed.r, g: ed.g, b: ed.b, abbr, name, sym }, n, 0));
      state.selected = n;
      state.edited = true;
      closeEdit();
      renderAll();
      toast('Yeni renk eklendi: ' + abbr + ' · ' + name);
      return;
    }
    if (c.r === ed.r && c.g === ed.g && c.b === ed.b && c.abbr === abbr && c.name === name && c.sym === sym) { closeEdit(); return; }
    pushUndo();
    Object.assign(c, { r: ed.r, g: ed.g, b: ed.b, abbr, name, sym });
    decorate(c, ed.i, c.count);
    state.edited = true;
    closeEdit();
    renderAll();
  }
  function edDelete() {
    if (ed.i < 0) { closeEdit(); return; }
    const c = state.palette[ed.i];
    if (!c) { closeEdit(); return; }
    if (state.palette.length <= 1) { toast('En az bir renk kalmalı'); return; }
    if (!c.count) { const i = ed.i; closeEdit(); if (removeColor(i, -1)) toast('Renk silindi'); return; }
    if (el.edMerge) {
      el.edMerge.innerHTML = mergeChooser(ed.i);
      el.edMerge.hidden = false;
      el.edMerge.scrollIntoView({ block: 'nearest' });
    }
  }
  if (el.editDlg) {
    el.editDlg.querySelectorAll('[data-tab]').forEach((b) => on(b, 'click', () => edShowTab(b.dataset.tab)));
  }
  on(el.edClose, 'click', cancelEdit);
  on(el.edCancel, 'click', cancelEdit);
  on(el.edApply, 'click', applyEdit);
  on(el.edDelete, 'click', edDelete);
  on(el.edMerge, 'click', (e) => {
    const m = e.target.closest('[data-merge]');
    if (m) {
      const i = ed.i;
      closeEdit();
      if (removeColor(i, +m.dataset.merge)) toast('Renkler birleştirildi');
      return;
    }
    if (e.target.closest('[data-merge-cancel]')) { el.edMerge.hidden = true; }
  });
  on(el.edAbbr, 'input', () => {
    ed.abbr = cleanText(el.edAbbr.value, 6);
    if (ed.symAuto) ed.sym = firstChar(ed.abbr) || '?';
    edSymGrid(); edPreview();
  });
  on(el.edName, 'input', () => { ed.nameAuto = false; ed.name = cleanText(el.edName.value, 40); edPreview(); });
  on(el.edSym, 'input', () => {
    const ch = firstChar(el.edSym.value);
    if (!ch) return;
    ed.sym = ch; ed.symAuto = false;
    edSymGrid(); edPreview();
  });
  on(el.symGrid, 'click', (e) => {
    const b = e.target.closest('[data-sym]');
    if (!b) return;
    ed.symAuto = !!b.dataset.auto;
    ed.sym = ed.symAuto ? (firstChar(ed.abbr) || '?') : b.dataset.sym;
    if (el.edSym) el.edSym.value = '';
    edSymGrid(); edPreview();
  });
  on(el.presetGrid, 'click', (e) => {
    const b = e.target.closest('[data-k]');
    if (b) edSetRgb(PRESETS[+b.dataset.k]);
  });
  on(el.edHex, 'input', () => {
    let v = el.edHex.value.trim();
    if (v[0] !== '#') v = '#' + v;
    if (/^#[0-9a-f]{3}$/i.test(v)) v = '#' + v[1] + v[1] + v[2] + v[2] + v[3] + v[3];
    if (/^#[0-9a-f]{6}$/i.test(v)) edSetRgb(parseHex(v), false, true);
  });
  on(el.edHex, 'blur', () => { el.edHex.value = hex(ed); });
  function dragger(node, fn) {
    if (!node) return;
    let active = false;
    on(node, 'pointerdown', (e) => {
      e.preventDefault();
      active = true;
      try { node.setPointerCapture(e.pointerId); } catch (err) { /* yok say */ }
      fn(e);
    });
    on(node, 'pointermove', (e) => { if (active) fn(e); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => on(node, t, () => { active = false; }));
  }
  dragger(el.svBox, (e) => {
    const r = el.svBox.getBoundingClientRect();
    edSetHsv(ed.h, (e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height);
  });
  dragger(el.hueBar, (e) => {
    const r = el.hueBar.getBoundingClientRect();
    edSetHsv(clamp((e.clientX - r.left) / r.width, 0, 1) * 359.9, ed.s, ed.v);
  });
  // Pencere dışına tıklayınca kapat (sürükleme dışarıda biterse kapatma)
  [[el.paletteDlg, closePalette], [el.editDlg, cancelEdit]].forEach(([m, close]) => {
    if (!m) return;
    let downOut = false;
    on(m, 'pointerdown', (e) => { downOut = e.target === m; });
    on(m, 'click', (e) => {
      if (e.target === m && downOut) close();
      else if (m === el.paletteDlg && e.target.closest('[data-close-modal]')) closePalette();
      downOut = false;
    });
  });

  /* Renk şeridi */
  let penHinted = false;
  on(el.stripColors, 'click', (e) => {
    const b = e.target.closest('.cs-sw');
    if (!b) return;
    selectColor(+b.dataset.i);
    if (!isPaintTool() && !penHinted) { penHinted = true; toast('Boyamak için Kalem ya da Kova\'yı seç. Çift tıklayınca renk düzenlenir.'); }
  });
  on(el.stripColors, 'dblclick', (e) => {
    const b = e.target.closest('.cs-sw');
    if (b) openEdit(+b.dataset.i, 'color');
  });
  on(el.stripAdd, 'click', () => openEdit(-1, 'color'));
  on(el.stripPalette, 'click', openPalette);

  // Talimatlar: sıra takibi açıkken satıra dokununca o sıraya git
  on(el.instructions, 'click', (e) => {
    const li = e.target.closest('li.row-line');
    if (!li || !state.tr.on) return;
    trSet(+li.dataset.i, 0);
  });

  // Boş şema ve desenler
  on(el.blankBtn, 'click', blankChart);
  const blankNote = () => {
    if (!el.blankNote) return;
    const W = clamp(Math.round(num(el.blankW, 30)), 5, 200), H = clamp(Math.round(num(el.blankH, 30)), 5, 200);
    el.blankNote.textContent = W + ' ' + unit() + ' × ' + H + ' sıra · toplam ' + fmt(W * H) + ' ' + unit() + ' · yaklaşık ' + sizeText(W, H);
  };
  on(el.blankW, 'input', blankNote);
  on(el.blankH, 'input', blankNote);

  on(el.downloadPng, 'click', exportPng);
  on(el.downloadSvg, 'click', exportSvg);
  on(el.printBtn, 'click', () => window.print());
  on(el.saveProject, 'click', saveProject);
  on(el.exportJson, 'click', exportJson);
  on(el.importFile, 'change', (e) => { importJson(e.target.files && e.target.files[0]); e.target.value = ''; });

  // Klavye
  on(document, 'keydown', (e) => {
    if (trDlgOpen()) {
      if (e.key === 'Escape') { e.preventDefault(); closeTrDlg(); }
      return;
    }
    if (editIsOpen()) {
      if (e.key === 'Escape') { e.preventDefault(); cancelEdit(); }
      else if (e.key === 'Enter' && e.target && e.target.tagName === 'INPUT') { e.preventDefault(); applyEdit(); }
      return;
    }
    if (paletteIsOpen()) {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (el.palMoreMenu && !el.palMoreMenu.hidden) palMenu(false); else closePalette();
        return;
      }
      if (isField(e.target)) { if (e.key === 'Enter') e.target.blur(); return; }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); }
      return;
    }
    if (e.key === 'Escape' && closeOverlays()) return;
    if (isField(e.target) || !state.grid || !isEditor()) return;
    const k = e.key.toLowerCase();
    if (e.ctrlKey || e.metaKey) {
      if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
      else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); redo(); }
      return;
    }
    if (e.altKey) return;
    if (k === 'v' && el.lookBtn) { el.lookBtn.click(); return; }
    if (state.tr.on && e.key === 'ArrowUp') { e.preventDefault(); trArrow(true); }
    else if (state.tr.on && e.key === 'ArrowDown') { e.preventDefault(); trArrow(false); }
    else if (k === 'h') setTool('hand');
    else if (k === 'b') setTool(state.tool === 'pen' ? null : 'pen');
    else if (k === 'g') setTool(state.tool === 'fill' ? null : 'fill');
    else if (k === 'i') setTool(state.tool === 'pick' ? null : 'pick');
  });

  /* ---------- Başlangıç ---------- */
  // Amigurumi bölümü (amigurumi.js) bunları kullanır
  window.Ilmek = { toast, download, esc, showPage, refreshSaved, credit: CREDIT };
  if (el.lookInput) el.lookInput.checked = false;
  if (isXS()) el.stitchType.value = 'sc'; // tarayıcı form hafızası
  setTool(null);
  craftUI();
  placeSettings(el.settingsSlotWizard);
  refreshSaved();
})();
