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
    'saveProject', 'exportJson', 'importFile', 'resetProgress', 'exportBtn', 'exportMenu',
    'chartWrap', 'chartCanvas', 'stats', 'legend', 'instructions',
    'progressFill', 'progressText', 'toast', 'undoBtn', 'redoBtn', 'currentSwatch', 'currentName',
    'tracker', 'trackPrev', 'trackNext', 'trackDone', 'trackLabel', 'trackDir', 'trackText', 'knitBtn',
    'blankW', 'blankH', 'blankBtn', 'blankNote',
    'startView', 'editorView', 'sideNav', 'navToggle', 'topTitle', 'topUpload', 'crumbCurrent', 'projectsList',
    'tileSaved', 'tileSavedDesc', 'tileCurrent', 'settingsForm', 'settingsSlotWizard', 'settingsSlotEditor',
    'wizPreview', 'wizStats', 'colorMode', 'colorsField', 'backBtn', 'chartTitle', 'toggleRight', 'backdrop', 'settingsBtn', 'settingsDrawer', 'settingsClose',
    'stripColors', 'stripAdd', 'stripPalette', 'paletteDlg', 'palAdd', 'palMoreBtn', 'palMoreMenu', 'palBody',
    'editDlg', 'editTitle', 'edClose', 'edSwatch', 'edPrevName', 'edPrevMeta', 'edAbbr', 'edName', 'presetGrid', 'svBox', 'svDot',
    'hueBar', 'hueDot', 'edHex', 'symGrid', 'edSym', 'edMerge', 'edDelete', 'edCancel', 'edApply',
    'knit', 'knitClose', 'knitTitle', 'knitDir', 'knitFill', 'knitStrip', 'knitCanvas', 'knitSum', 'knitRuns', 'knitPrev', 'knitDone'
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
  const ROWS_FACTOR = { sc: 1, hdc: 0.8, c2c: 1, tss: 1.2, filet: 1 };
  const CM_PER_STITCH = { sc: 3, hdc: 4, c2c: 10, tss: 3, filet: 12 };
  // Bir ilmeğin yaklaşık genişlik × yüksekliği (cm)
  const SIZE_CM = { sc: [0.6, 0.55], hdc: [0.6, 0.75], c2c: [1.3, 1.3], tss: [0.6, 0.5], filet: [1.2, 1.2] };
  const STITCH_NAMES = { sc: 'Sık iğne', hdc: 'Yarım çubuk', c2c: 'Köşeden köşeye (C2C)', tss: 'Tunus işi', filet: 'Filet' };
  const SYMBOLS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const STORE_DONE = 'ilmek-ilmek-ilerleme';
  const STORE_PROJECT = 'ilmek-ilmek-proje';
  const UNDO_LIMIT = 50;
  const MAX_COLORS = 250;
  const HIGHLIGHT = '#D6336C';
  const SHOW_TRACKER = false; // sıra takibi kapalı: şemada vurgu, tamamlandı işareti yok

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
    done: new Set(),
    cur: 0,              // takip edilen sıra / çapraz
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
      const sz = SIZE_CM[stitch()];
      el.sizeNote.textContent = H ? W + ' ilmek × ' + H + ' sıra · toplam ' + fmt(W * H) + ' ilmek · yaklaşık ' +
        Math.round(W * sz[0]) + ' × ' + Math.round(H * sz[1]) + ' cm' : '';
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
    saveDone(); showChart(); renderAll();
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
    saveDone();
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
    loadDone();
    state.cur = firstUndone();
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
    loadDone();
    state.cur = firstUndone();
    updateHeightOut();
    showChart(); renderAll();
  }

  function blankChart() {
    const W = clamp(Math.round(num(el.blankW, 30)), 5, 200);
    const H = clamp(Math.round(num(el.blankH, 30)), 5, 200);
    loadGrid(W, H, new Uint8Array(W * H), [{ r: 255, g: 255, b: 255 }, { r: 0, g: 0, b: 0 }], 1);
    if (el.chartTitle) el.chartTitle.value = 'Adsız şema';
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
    updateTracker(false);
  }

  /* ---------- Adımlar (sıra / çapraz) ---------- */
  function isC2C() { return stitch() === 'c2c'; }
  function stepCount() { return state.grid ? (isC2C() ? state.W + state.H - 1 : state.H) : 0; }
  // Hücrenin ait olduğu adım (0 tabanlı)
  function stepOf(x, y) { return isC2C() ? (state.W - 1 - x) + (state.H - 1 - y) : state.H - 1 - y; }
  function firstUndone() {
    const total = stepCount();
    for (let s = 0; s < total; s++) if (!state.done.has(s)) return s;
    return Math.max(0, total - 1);
  }

  function stepCells(s) {
    const { W, H } = state, cells = [];
    if (isC2C()) {
      // u: sağdan uzaklık, v: alttan uzaklık, u+v = s
      const uMin = Math.max(0, s - (H - 1)), uMax = Math.min(s, W - 1);
      if (s % 2 === 0) for (let u = uMin; u <= uMax; u++) cells.push([W - 1 - u, H - 1 - (s - u)]);
      else for (let u = uMax; u >= uMin; u--) cells.push([W - 1 - u, H - 1 - (s - u)]);
    } else {
      const y = H - 1 - s;
      if (s % 2 === 0) for (let x = W - 1; x >= 0; x--) cells.push([x, y]);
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
    return s % 2 ? 'soldan sağa' : 'sağdan sola';
  }
  function stepText(s, html) {
    if (isFilet()) return filetRuns(stepCells(s)).map((r) => r.n + (r.full ? ' dolu' : ' boş')).join(', ');
    return runs(stepCells(s)).map((r) => {
      const c = state.palette[r.c];
      const dot = html ? '<span class="dot" style="background:' + c.hex + '"></span>' : '';
      return dot + r.n + ' ' + (html ? esc(c.abbr) : c.abbr);
    }).join(', ');
  }

  /* ---------- İlerleme ---------- */
  function signature() {
    let h = 2166136261;
    const g = state.grid;
    for (let i = 0; i < g.length; i++) { h ^= g[i]; h = Math.imul(h, 16777619); }
    return state.W + 'x' + state.H + ':' + stitch() + ':' + (h >>> 0).toString(36);
  }
  function loadDone() {
    state.done = new Set();
    try {
      const d = JSON.parse(localStorage.getItem(STORE_DONE) || 'null');
      if (d && d.sig === signature()) state.done = new Set(d.done);
    } catch (e) { /* yok say */ }
  }
  function saveDone() {
    if (!state.grid) return;
    try { localStorage.setItem(STORE_DONE, JSON.stringify({ sig: signature(), done: [...state.done] })); } catch (e) { /* yok say */ }
  }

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
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        ctx.fillStyle = cellFill(grid[y * W + x], empty);
        ctx.fillRect(x0 + x * cell, y0 + y * cell, cell, cell);
      }
    }
    // Tamamlanan adımlar: beyaz örtü
    if (SHOW_TRACKER && opt.overlay && state.done.size) {
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        if (state.done.has(stepOf(x, y))) ctx.fillRect(x0 + x * cell, y0 + y * cell, cell, cell);
      }
    }
    if (opt.symbols && !filet && cell >= 10) {
      ctx.font = '600 ' + Math.round(cell * 0.6) + 'px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const c = palette[grid[y * W + x]];
        ctx.fillStyle = lum(c) > 140 ? 'rgba(0,0,0,0.75)' : 'rgba(255,255,255,0.9)';
        ctx.fillText(c.sym, x0 + x * cell + cell / 2, y0 + y * cell + cell / 2 + 0.5);
      }
    }
    if (opt.grid || filet) {
      // Çizgiler dolu dikdörtgen olarak, tam piksel genişliğinde çizilir (keskin görünür)
      const px = 1 / (opt.dpr || 1), gw = W * cell, gh = H * cell;
      if (cell >= 5) {
        ctx.fillStyle = filet ? 'rgba(0,0,0,0.35)' : 'rgba(0,0,0,0.2)';
        for (let x = 0; x <= W; x++) ctx.fillRect(x0 + x * cell, y0, px, gh);
        for (let y = 0; y <= H; y++) ctx.fillRect(x0, y0 + y * cell, gw, px);
      }
      // Her 10. çizgi (sağ-alt köşeden sayılır)
      const bw = Math.max(2 * px, Math.round(1.5 / px) * px);
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      for (let x = 0; x <= W; x++) if ((W - x) % 10 === 0 || x === 0 || x === W) ctx.fillRect(x0 + x * cell - (x === W ? bw - px : 0), y0, bw, gh);
      for (let y = 0; y <= H; y++) if ((H - y) % 10 === 0 || y === 0 || y === H) ctx.fillRect(x0, y0 + y * cell - (y === H ? bw - px : 0), gw, bw);
    }
    // Takip edilen sıra
    if (SHOW_TRACKER && opt.overlay && state.cur >= 0 && state.cur < stepCount()) {
      ctx.lineWidth = 2.5; ctx.strokeStyle = HIGHLIGHT;
      if (isC2C()) {
        stepCells(state.cur).forEach(([x, y]) => ctx.strokeRect(x0 + x * cell + 1, y0 + y * cell + 1, cell - 2, cell - 2));
      } else {
        const y = H - 1 - state.cur;
        ctx.strokeRect(x0 - 1, y0 + y * cell - 1, W * cell + 2, cell + 2);
      }
    }
    if (opt.numbers) {
      ctx.font = font + 'px system-ui, sans-serif';
      ctx.fillStyle = '#555'; ctx.textBaseline = 'middle';
      const step = cell >= font + 4 ? 1 : cell * 5 >= font + 4 ? 5 : 10;
      for (let r = 1; r <= H; r++) {
        if (step > 1 && r % step && r !== 1) continue;
        const cy = y0 + (H - r) * cell + cell / 2;
        if (r % 2) { ctx.textAlign = 'left'; ctx.fillText(r, x0 + W * cell + 4, cy); }
        else { ctx.textAlign = 'right'; ctx.fillText(r, x0 - 4, cy); }
      }
      const cstep = cell >= font * 1.6 ? 1 : cell * 5 >= font * 2.2 ? 5 : 10;
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      for (let col = 1; col <= W; col++) {
        if (cstep > 1 && col % cstep && col !== 1) continue;
        ctx.fillText(col, x0 + (W - col) * cell + cell / 2, y0 + H * cell + 4);
      }
    }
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
    state.layout = { m: g.m, cell };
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
  function colorTitle(c) { return c.abbr + ' · ' + c.name + ' · ' + fmt(c.count) + ' ilmek'; }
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
      parts.push('<li class="row-line' + (state.done.has(s) ? ' done' : '') + '" data-i="' + s + '">' + head + stepText(s, true) + '</li>');
    }
    let intro;
    if (c2c) intro = 'Sağ alt köşeden başla. Her çapraz, şemadaki bir köşegendir.';
    else if (isFilet()) intro = '1. sıra en alttadır. Dolu kare: 3 çubuk; boş kare: 1 çubuk + 2 zincir.';
    else intro = '1. sıra en alttaki sıradır ve sağdan sola okunur; her sırada yön değişir.';
    el.instructions.innerHTML = '<p class="hint">' + intro + '</p><ol>' + parts.join('') + '</ol>';
    updateProgress();
  }

  function updateProgress() {
    const total = stepCount();
    if (el.instructions) {
      el.instructions.querySelectorAll('li.row-line').forEach((li) => {
        const i = +li.dataset.i;
        li.classList.toggle('done', state.done.has(i));
        li.classList.toggle('current', i === state.cur);
      });
    }
    const done = state.done.size, pct = total ? Math.round(done / total * 100) : 0;
    const txt = done + ' / ' + total + (isC2C() ? ' çapraz' : ' sıra') + ' tamamlandı (%' + pct + ')';
    [el.progressFill, el.knitFill].forEach((f) => { if (f) f.style.width = pct + '%'; });
    if (el.progressText) el.progressText.textContent = txt;
  }

  /* ---------- Sıra takipçisi ---------- */
  function updateTracker(scroll) {
    if (!state.grid) return;
    const total = stepCount(), s = state.cur, word = isC2C() ? 'çapraz' : 'sıra';
    if (el.trackLabel) el.trackLabel.textContent = (isC2C() ? 'Çapraz ' : 'Sıra ') + (s + 1) + ' / ' + total;
    if (el.trackDir) el.trackDir.textContent = stepDir(s) + (state.done.has(s) ? ' · bitti' : '');
    if (el.trackText) el.trackText.innerHTML = stepText(s, true);
    if (el.trackPrev) { el.trackPrev.textContent = 'Önceki ' + word; el.trackPrev.disabled = s <= 0; }
    if (el.trackNext) { el.trackNext.textContent = 'Sonraki ' + word; el.trackNext.disabled = s >= total - 1; }
    updateProgress();
    if (scroll) scrollListTo(s);
    renderKnit();
  }
  // Sayfayı asla kaydırma: yalnızca talimat listesi kendi içinde kayıyorsa onu ayarla
  function scrollListTo(s) {
    const box = el.instructions;
    if (!box || !box.offsetParent || box.scrollHeight <= box.clientHeight + 1) return;
    const li = box.querySelector('li.row-line[data-i="' + s + '"]');
    if (!li) return;
    const br = box.getBoundingClientRect(), lr = li.getBoundingClientRect();
    if (lr.top < br.top) box.scrollTop += lr.top - br.top - 8;
    else if (lr.bottom > br.bottom) box.scrollTop += lr.bottom - br.bottom + 8;
  }
  function goStep(s, scrollList) {
    if (!state.grid) return;
    s = clamp(s, 0, stepCount() - 1);
    if (s === state.cur) return;
    state.cur = s;
    renderChart();
    updateTracker(!!scrollList);
  }
  function finishStep() {
    if (!state.grid) return;
    state.done.add(state.cur);
    saveDone();
    const total = stepCount();
    if (state.cur < total - 1) state.cur++;
    else toast('Tebrikler, şemanın tamamı bitti!');
    renderChart();
    updateTracker(true);
  }

  /* ---------- İstatistik ve tahminler ---------- */
  function renderStats() {
    if (!el.stats || !state.grid) return;
    const total = state.W * state.H;
    const sz = SIZE_CM[stitch()];
    el.stats.textContent = state.W + ' × ' + state.H + ' (yaklaşık ' + Math.round(state.W * sz[0]) + ' × ' + Math.round(state.H * sz[1]) + ' cm) · ' +
      fmt(total) + ' ilmek · ' + state.palette.length + ' renk · ~' + meters(total) + ' m iplik';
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
    if (el.wizStats) el.wizStats.textContent = state.W + ' × ' + state.H + ' ilmek · ' + state.palette.length + ' renk · ' + STITCH_NAMES[stitch()] + ' · ~' + meters(state.W * state.H) + ' m iplik';
  }

  /* ---------- Araçlar ---------- */
  const CURSORS = { pen: 'crosshair', fill: 'cell', pick: 'copy' };
  function setTool(t) {
    state.tool = t || null;
    document.querySelectorAll('.tool[data-tool]').forEach((b) => {
      const a = b.dataset.tool === state.tool;
      b.classList.toggle('active', a);
      b.setAttribute('aria-pressed', a ? 'true' : 'false');
    });
    document.body.classList.toggle('paint-mode', !!state.tool);
    if (el.chartCanvas) {
      el.chartCanvas.style.cursor = CURSORS[state.tool] || 'pointer';
    }
  }

  function updateToolbar() {
    const c = state.palette[state.selected];
    if (el.currentSwatch) el.currentSwatch.style.background = c ? c.hex : 'transparent';
    if (el.currentName) el.currentName.textContent = c ? c.abbr + ' · ' + c.name : '—';
    if (el.undoBtn) el.undoBtn.disabled = !state.undo.length;
    if (el.redoBtn) el.redoBtn.disabled = !state.redo.length;
  }

  function cellAt(e) {
    const rect = el.chartCanvas.getBoundingClientRect();
    const { m, cell } = state.layout;
    const x = Math.floor((e.clientX - rect.left - m) / cell), y = Math.floor((e.clientY - rect.top) / cell);
    if (x < 0 || y < 0 || x >= state.W || y >= state.H) return null;
    return { x, y, i: y * state.W + x };
  }

  function paintAt(e) {
    const p = cellAt(e);
    if (!p || state.grid[p.i] === state.selected) return;
    state.grid[p.i] = state.selected;
    state.strokeChanged = true;
    renderChart();
  }
  function finishPaint() {
    if (!state.painting) return;
    state.painting = false;
    if (!state.strokeChanged) { state.undo.pop(); updateToolbar(); return; }
    afterEdit();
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
    return state.W + ' × ' + state.H + ' ilmek · ' + state.palette.length + ' renk · ' + STITCH_NAMES[stitch()] + ' · Tahmini iplik: ' + meters(state.W * state.H) + ' m';
  }
  function legendRows() {
    const filet = isFilet(), empty = emptyIdx();
    return state.palette.map((c, i) => ({
      fill: cellFill(i, empty),
      ink: filet ? 'transparent' : (lum(c) > 140 ? '#000' : '#fff'),
      sym: filet ? '' : c.sym,
      label: (filet ? (i === empty ? 'Boş' : 'Dolu') + ' · ' : '') + c.name + (!filet && c.abbr !== c.sym ? ' (' + c.abbr + ')' : '') + ' · ' + fmt(c.count) + ' ilmek · ~' + meters(c.count) + ' m'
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
    // Hücreler: aynı renkli yatay parçalar tek dikdörtgen
    out.push('<g shape-rendering="crispEdges">');
    for (let y = 0; y < H; y++) {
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
    if (!filet && checked(el.symbolsInput, false)) {
      out.push('<g font-size="12" font-weight="600" text-anchor="middle" dominant-baseline="central">');
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const c = palette[grid[y * W + x]];
        out.push('<text x="' + (ox + x * cell + cell / 2) + '" y="' + (oy + y * cell + cell / 2) + '" fill="' + (lum(c) > 140 ? '#333' : '#fff') + '">' + esc(c.sym) + '</text>');
      }
      out.push('</g>');
    }
    let thin = '', thick = '';
    for (let x = 0; x <= W; x++) {
      const seg = 'M' + (ox + x * cell) + ' ' + oy + 'V' + (oy + H * cell);
      if ((W - x) % 10 === 0 || x === 0) thick += seg; else thin += seg;
    }
    for (let y = 0; y <= H; y++) {
      const seg = 'M' + ox + ' ' + (oy + y * cell) + 'H' + (ox + W * cell);
      if ((H - y) % 10 === 0 || y === 0) thick += seg; else thin += seg;
    }
    out.push('<path d="' + thin + '" stroke="#000" stroke-opacity="0.2" stroke-width="1" fill="none"/>');
    out.push('<path d="' + thick + '" stroke="#000" stroke-opacity="0.65" stroke-width="1.5" fill="none"/>');
    // Sıra ve sütun numaraları
    out.push('<g font-size="' + g.font + '" fill="#555" dominant-baseline="central">');
    for (let r = 1; r <= H; r++) {
      const cy = oy + (H - r) * cell + cell / 2;
      out.push(r % 2
        ? '<text x="' + (ox + W * cell + 4) + '" y="' + cy + '">' + r + '</text>'
        : '<text x="' + (ox - 4) + '" y="' + cy + '" text-anchor="end">' + r + '</text>');
    }
    for (let col = 1; col <= W; col++) {
      out.push('<text x="' + (ox + (W - col) * cell + cell / 2) + '" y="' + (oy + H * cell + 4 + g.font / 2) + '" text-anchor="middle">' + col + '</text>');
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
  const SETTINGS = ['widthInput', 'heightInput', 'lockRatio', 'fitMode', 'colorMode', 'colorsInput', 'brightnessInput', 'contrastInput', 'ditherInput', 'gridInput', 'numbersInput', 'stitchType'];
  function projectData() {
    const settings = {};
    SETTINGS.forEach((k) => { const n = el[k]; if (n) settings[k] = n.type === 'checkbox' ? n.checked : n.value; });
    return {
      app: 'ilmek-ilmek', v: 2, W: state.W, H: state.H, grid: Array.from(state.grid),
      palette: palData(),
      settings, done: [...state.done], cur: state.cur, cell: state.cell, src: state.src || null,
      title: chartName(), saved: Date.now()
    };
  }
  function applyProject(d) {
    if (!d || !Array.isArray(d.grid) || !Array.isArray(d.palette) || !d.palette.length || d.grid.length !== d.W * d.H) return false;
    if (d.grid.some((v) => !(v >= 0 && v < d.palette.length))) return false;
    if (state.grid) pushUndo();
    Object.keys(d.settings || {}).forEach((k) => {
      const n = el[k]; if (!n || SETTINGS.indexOf(k) < 0) return;
      if (n.type === 'checkbox') n.checked = !!d.settings[k]; else n.value = d.settings[k];
    });
    state.img = null; state.src = d.src || null;
    if (el.photoPicked) el.photoPicked.hidden = true;
    document.body.classList.remove('has-photo');
    if (el.chartTitle) el.chartTitle.value = (d.title && String(d.title).slice(0, 60)) || 'Adsız şema';
    state.W = d.W; state.H = d.H; state.grid = Uint8Array.from(d.grid);
    setPalette(d.palette); recount();
    state.done = new Set(d.done || []);
    state.cur = clamp(d.cur != null ? d.cur : firstUndone(), 0, stepCount() - 1);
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
    saveDone();
    showChart(); renderAll();
    return true;
  }

  function saveProject() {
    if (!state.grid) { toast('Kaydedilecek bir şema yok'); return; }
    try { localStorage.setItem(STORE_PROJECT, JSON.stringify(projectData())); toast('Proje bu tarayıcıya kaydedildi'); refreshSaved(); }
    catch (e) { toast('Kaydedilemedi: tarayıcı depolama alanı dolu. "Dosyaya kaydet"i dene.'); }
  }
  function loadProject() {
    let d;
    try { d = JSON.parse(localStorage.getItem(STORE_PROJECT) || 'null'); } catch (e) { d = null; }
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
    else if (state.grid) { loadDone(); state.cur = firstUndone(); renderAll(); }
  });
  ['symbolsInput', 'gridInput', 'numbersInput'].forEach((k) => on(el[k], 'change', renderChart));
  on(el.generateBtn, 'click', () => {
    if (!state.img) { toast('Önce bir fotoğraf yükle'); showStep('photo'); return; }
    clearTimeout(debounceTimer); generate();
    state.undo = []; state.redo = [];
    enterEditor(true);
  });

  const zoom = (f) => {
    state.cell = clamp(Math.round(state.cell * f * 100) / 100, 4, 40);
    renderChart();
  };
  on(el.zoomIn, 'click', () => zoom(1.25));
  on(el.zoomOut, 'click', () => zoom(1 / 1.25));
  on(el.fitBtn, 'click', () => fitZoom());

  // Araç çubuğu
  document.querySelectorAll('.tool[data-tool]').forEach((b) => on(b, 'click', () => {
    setTool(state.tool === b.dataset.tool ? null : b.dataset.tool);
  }));
  on(el.undoBtn, 'click', undo);
  on(el.redoBtn, 'click', redo);

  // Şema üzerinde tıklama
  // Tek dokunuş eylemi (kova, damlalık, sıra seçimi). Sayfa kaydırılmaz.
  function applyTap(p) {
    if (!p) return;
    if (state.tool === 'fill') {
      pushUndo();
      if (floodFill(p.i)) afterEdit(); else { state.undo.pop(); updateToolbar(); }
    } else if (state.tool === 'pick') {
      selectColor(state.grid[p.i]);
      setTool('pen');
      toast('Renk alındı: ' + state.palette[state.selected].abbr + ' · ' + state.palette[state.selected].name);
    } else {
      goStep(stepOf(p.x, p.y), false);
    }
  }

  on(el.chartCanvas, 'pointerdown', (e) => {
    if (!state.grid) return;
    if (e.pointerType === 'touch') { touchDown(e); return; }
    const p = cellAt(e);
    if (state.tool === 'pen') {
      e.preventDefault();
      pushUndo();
      state.painting = true; state.strokeChanged = false;
      try { el.chartCanvas.setPointerCapture(e.pointerId); } catch (err) { /* yok say */ }
      paintAt(e);
    } else if (p) {
      if (state.tool) e.preventDefault();
      applyTap(p);
    }
  });
  on(el.chartCanvas, 'pointermove', (e) => {
    if (e.pointerType === 'touch') { touchMove(e); return; }
    if (state.painting) paintAt(e);
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => on(el.chartCanvas, t, (e) => {
    if (e.pointerType === 'touch') touchUp(e); else finishPaint();
  }));

  /* ---------- Dokunmatik: kaydır, iki parmakla yakınlaştır, dokun ---------- */
  const touch = { pts: new Map(), mode: null, sx: 0, sy: 0, lx: 0, ly: 0, d0: 1, c0: 14, raf: 0 };
  const tList = () => [...touch.pts.values()];
  const tDist = () => { const p = tList(); return Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) || 1; };
  const tMid = () => { const p = tList(); return { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2 }; };

  function panBy(dx, dy) {
    const w = el.chartWrap;
    w.scrollLeft += dx; w.scrollTop += dy;
  }
  function touchDown(e) {
    e.preventDefault();
    touch.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touch.pts.size === 1) {
      touch.sx = touch.lx = e.clientX; touch.sy = touch.ly = e.clientY;
      touch.mode = 'tap';
      if (state.tool === 'pen') {
        pushUndo();
        state.painting = true; state.strokeChanged = false;
        touch.mode = 'paint';
        paintAt(e);
      }
    } else if (touch.pts.size === 2) {
      if (state.painting) {
        // ikinci parmak geldi: yarım kalan çizgiyi geri al
        state.painting = false;
        const snap = state.undo.pop();
        if (snap && state.strokeChanged) { state.grid = snap.grid; renderChart(); }
        updateToolbar();
      }
      touch.mode = 'pinch'; touch.d0 = tDist(); touch.c0 = state.cell;
      const m = tMid(); touch.lx = m.x; touch.ly = m.y;
    }
  }
  function touchMove(e) {
    const p = touch.pts.get(e.pointerId);
    if (!p) return;
    p.x = e.clientX; p.y = e.clientY;
    if (touch.mode === 'paint') { if (state.painting) paintAt(e); return; }
    if (touch.mode === 'pinch') { if (!touch.raf) touch.raf = requestAnimationFrame(doPinch); return; }
    if (touch.mode === 'tap' && Math.hypot(e.clientX - touch.sx, e.clientY - touch.sy) > 8) touch.mode = 'pan';
    if (touch.mode === 'pan') {
      panBy(touch.lx - e.clientX, touch.ly - e.clientY);
      touch.lx = e.clientX; touch.ly = e.clientY;
    }
  }
  function doPinch() {
    touch.raf = 0;
    if (touch.mode !== 'pinch' || touch.pts.size < 2) return;
    const m = tMid(), w = el.chartWrap, cv = el.chartCanvas;
    panBy(touch.lx - m.x, touch.ly - m.y);
    touch.lx = m.x; touch.ly = m.y;
    const cell = clamp(Math.round(touch.c0 * tDist() / touch.d0 * 4) / 4, 4, 40);
    if (cell === state.cell) return;
    const r = cv.getBoundingClientRect();
    const fx = (m.x - r.left) / r.width, fy = (m.y - r.top) / r.height;
    state.cell = cell;
    renderChart();
    const r2 = cv.getBoundingClientRect();
    w.scrollLeft += r2.left + fx * r2.width - m.x;
    w.scrollTop += r2.top + fy * r2.height - m.y;
  }
  function touchUp(e) {
    if (!touch.pts.has(e.pointerId)) return;
    touch.pts.delete(e.pointerId);
    if (touch.mode === 'tap' && e.type === 'pointerup' && !touch.pts.size) applyTap(cellAt(e));
    if (touch.mode === 'paint') finishPaint();
    if (touch.mode === 'pinch' && touch.pts.size === 1) {
      const p = tList()[0];
      touch.mode = 'pan'; touch.lx = p.x; touch.ly = p.y;
    }
    if (!touch.pts.size) touch.mode = null;
  }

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
    state.cell = cell;
    renderChart();
    w.scrollLeft = 0;
    w.scrollTop = w.scrollHeight; // 1. sıra en altta
  }

  /* ---------- Görünümler: başlangıç sihirbazı ve düzenleyici ---------- */
  const CREDIT = 'İlmek İlmek · Turhan Sarımsak tarafından yapıldı';
  const STEP_NAMES = { start: 'Yeni şema', photo: 'Fotoğraftan', settings: 'Şema ayarları', blank: 'Boş şema' };
  const PAGE_NAMES = { new: 'Yeni şema', projects: 'Projelerim', help: 'Nasıl kullanılır', about: 'Hakkında' };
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

  function savedProject() {
    try { return JSON.parse(localStorage.getItem(STORE_PROJECT) || 'null'); } catch (e) { return null; }
  }
  function savedDesc(d) {
    const date = d.saved ? new Date(d.saved).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
    return d.W + ' × ' + d.H + ' · ' + d.palette.length + ' renk' + (date ? ' · ' + date : '');
  }
  function refreshSaved() {
    const d = savedProject();
    if (el.tileSaved) el.tileSaved.hidden = !d;
    if (d && el.tileSavedDesc) el.tileSavedDesc.textContent = (d.title || 'Adsız şema') + ' · ' + savedDesc(d);
    if (el.tileCurrent) el.tileCurrent.hidden = !state.grid;
    if (currentPage === 'projects') renderProjects();
  }
  function renderProjects() {
    const box = el.projectsList;
    if (!box) return;
    const d = savedProject();
    if (!d || !Array.isArray(d.grid)) {
      box.innerHTML = '<p class="muted" style="margin:0 0 14px">Henüz kaydedilmiş bir proje yok. Düzenleyicide "Kaydet" düğmesiyle şemanı bu tarayıcıya kaydedebilirsin.</p>' +
        '<button type="button" class="btn btn-primary" data-page-go="new">Yeni şema oluştur</button>';
      return;
    }
    box.innerHTML = '<div class="proj"><canvas id="projThumb" width="64" height="64"></canvas><div class="proj-info"><strong>' + esc(d.title || 'Adsız şema') +
      '</strong><small>' + esc(savedDesc(d)) + '</small></div><button type="button" class="btn btn-primary" data-action="continue-saved">Aç</button></div>';
    const cv = $('projThumb');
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
    if (name === 'start') refreshSaved();
    if (name === 'settings') {
      updateHeightOut();
      requestAnimationFrame(drawPreview);
    }
    window.scrollTo(0, 0);
  }

  function placeSettings(slot) {
    if (el.settingsForm && slot && el.settingsForm.parentElement !== slot) slot.appendChild(el.settingsForm);
  }
  function syncToggles() {
    const b = document.body, m = isMobile(), so = b.classList.contains('settings-open');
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
    if (isMobile()) b.classList.toggle('drawer-right');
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
    if (fresh) requestAnimationFrame(() => fitZoom(isMobile() ? 0 : 14));
  }
  function leaveEditor(silent) {
    if (knitIsOpen()) closeKnit(false);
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
      if (a === 'photo') showStep(state.img ? 'settings' : 'photo');
      else if (a === 'blank') { showStep('blank'); blankNote(); }
      else if (a === 'open-file') { if (el.importFile) el.importFile.click(); }
      else if (a === 'continue-saved') loadProject();
      else if (a === 'continue-current') enterEditor(false);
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
  on(el.chartTitle, 'change', () => { if (!el.chartTitle.value.trim()) el.chartTitle.value = 'Adsız şema'; });
  on(el.chartTitle, 'keydown', (e) => { if (e.key === 'Enter') el.chartTitle.blur(); });
  if (mq.addEventListener) mq.addEventListener('change', () => { closeDrawers(); document.body.classList.remove('nav-open'); });
  on(window, 'resize', () => { if (!isEditor() && currentStep === 'settings') drawPreview(); });
  /* ---------- Örme modu ---------- */
  let wakeLock = null;
  const knitIsOpen = () => !!(el.knit && !el.knit.hidden);
  async function requestWake() {
    try {
      if ('wakeLock' in navigator && document.visibilityState === 'visible' && !wakeLock) {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => { wakeLock = null; });
      }
    } catch (e) { wakeLock = null; }
  }
  function releaseWake() {
    if (!wakeLock) return;
    try { wakeLock.release().catch(() => {}); } catch (e) { /* yok say */ }
    wakeLock = null;
  }
  function openKnit() {
    if (!state.grid || !el.knit) { toast('Önce bir şema oluştur'); return; }
    if (state.tool) setTool(null);
    el.knit.hidden = false;
    document.body.classList.add('knit-open');
    renderKnit();
    requestWake();
    try { history.pushState({ knit: 1 }, ''); } catch (e) { /* yok say */ }
    if (el.knitDone) el.knitDone.focus({ preventScroll: true });
  }
  function closeKnit(fromHistory) {
    if (!knitIsOpen()) return;
    el.knit.hidden = true;
    document.body.classList.remove('knit-open');
    releaseWake();
    if (!fromHistory && history.state && history.state.knit) history.back();
    if (el.knitBtn) el.knitBtn.focus({ preventScroll: true });
  }
  function dirArrow(s) {
    const d = stepDir(s);
    return { 'sağdan sola': '← sağdan sola', 'soldan sağa': 'soldan sağa →', 'aşağıdan yukarı': '↑ aşağıdan yukarı', 'yukarıdan aşağı': '↓ yukarıdan aşağı' }[d] || d;
  }
  function renderKnit() {
    if (!knitIsOpen() || !state.grid) return;
    const s = state.cur, total = stepCount(), c2c = isC2C();
    el.knitTitle.innerHTML = (s + 1) + '<small>. ' + (c2c ? 'çapraz' : 'sıra') + ' / ' + total + '</small>';
    el.knitDir.textContent = dirArrow(s) + (state.done.has(s) ? ' · bitti' : '');
    el.knitDir.classList.toggle('is-done', state.done.has(s));
    const cells = stepCells(s);
    let items;
    if (isFilet()) {
      items = filetRuns(cells).map((r) => ({ n: r.n, sym: r.full ? 'dolu' : 'boş', name: r.full ? 'Dolu kare' : 'Boş kare', fill: r.full ? '#2b2420' : '#ffffff', ink: r.full ? '#fff' : '#2b2420' }));
    } else {
      items = runs(cells).map((r) => {
        const c = state.palette[r.c];
        return { n: r.n, sym: c.abbr, name: c.name, fill: c.hex, ink: lum(c) > 140 ? '#2b2420' : '#ffffff' };
      });
    }
    let pos = 0;
    el.knitRuns.innerHTML = items.map((it) => {
      const from = pos + 1; pos += it.n;
      return '<li class="knit-run"><span class="kr-chip" style="background:' + it.fill + ';color:' + it.ink + '"><b>' + it.n + '</b><span>×</span><em>' + esc(it.sym) + '</em></span>' +
        '<span class="kr-meta"><strong>' + esc(it.name) + '</strong><small>' + (from === pos ? from + '. ilmek' : from + '–' + pos + '. ilmek') + '</small></span></li>';
    }).join('');
    el.knitRuns.scrollTop = 0;
    if (el.knitSum) el.knitSum.textContent = 'Bu ' + (c2c ? 'çaprazda' : 'sırada') + ' ' + pos + ' ilmek · ' + (items.length - 1) + ' renk değişimi';
    if (el.knitPrev) el.knitPrev.disabled = s <= 0;
    if (el.knitDone) el.knitDone.textContent = s >= total - 1 ? 'Tamamladım, bitir' : 'Tamamladım, sonraki';
    drawKnitStrip();
  }
  // Mevcut sıranın çevresindeki küçük şema şeridi
  function drawKnitStrip() {
    const cv = el.knitCanvas, box = el.knitStrip;
    if (!cv || !box) return;
    const avail = box.clientWidth - 14;
    if (avail <= 0) return;
    const { W, H, grid } = state, c2c = isC2C(), empty = emptyIdx();
    let cell, y0, rows;
    if (c2c) {
      cell = Math.max(1, Math.min(avail / W, 150 / H, 24));
      y0 = 0; rows = H;
    } else {
      cell = Math.max(2, Math.min(avail / W, 24));
      rows = Math.min(5, H);
      y0 = clamp(H - 1 - state.cur - 2, 0, H - rows);
    }
    const cw = W * cell, ch = rows * cell, dpr = Math.min(window.devicePixelRatio || 1, 3);
    cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
    cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cc = Math.ceil(cell);
    for (let r = 0; r < rows; r++) {
      const y = y0 + r;
      for (let x = 0; x < W; x++) {
        ctx.fillStyle = cellFill(grid[y * W + x], empty);
        ctx.fillRect(x * cell, r * cell, cc, cc);
        if (state.done.has(stepOf(x, y))) { ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(x * cell, r * cell, cc, cc); }
      }
    }
    if (cell >= 6) {
      ctx.strokeStyle = 'rgba(0,0,0,0.15)'; ctx.lineWidth = 1; ctx.beginPath();
      for (let x = 0; x <= W; x++) { ctx.moveTo(Math.round(x * cell) + 0.5, 0); ctx.lineTo(Math.round(x * cell) + 0.5, ch); }
      for (let r = 0; r <= rows; r++) { ctx.moveTo(0, Math.round(r * cell) + 0.5); ctx.lineTo(cw, Math.round(r * cell) + 0.5); }
      ctx.stroke();
    }
    ctx.strokeStyle = HIGHLIGHT; ctx.lineWidth = 2.5;
    if (c2c) {
      stepCells(state.cur).forEach(([x, y]) => ctx.strokeRect(x * cell + 1, y * cell + 1, Math.max(1, cell - 2), Math.max(1, cell - 2)));
    } else {
      const r = H - 1 - state.cur - y0;
      ctx.strokeRect(1.25, r * cell + 1.25, cw - 2.5, cell - 2.5);
    }
  }
  on(el.knitBtn, 'click', openKnit);
  on(el.knitClose, 'click', () => closeKnit(false));
  on(el.knitPrev, 'click', () => goStep(state.cur - 1));
  on(el.knitDone, 'click', finishStep);
  on(window, 'popstate', () => closeKnit(true));
  on(document, 'visibilitychange', () => { if (knitIsOpen() && document.visibilityState === 'visible') requestWake(); });
  on(window, 'resize', () => { if (knitIsOpen()) drawKnitStrip(); });
  // Sağa / sola kaydırarak sıra değiştir
  (function () {
    let sx = 0, sy = 0, active = false;
    on(el.knit, 'touchstart', (e) => {
      if (e.touches.length !== 1) { active = false; return; }
      active = true; sx = e.touches[0].clientX; sy = e.touches[0].clientY;
    }, { passive: true });
    on(el.knit, 'touchend', (e) => {
      if (!active) return;
      active = false;
      const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      goStep(state.cur + (dx < 0 ? 1 : -1));
    }, { passive: true });
  })();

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
  function syncModalClass() { document.body.classList.toggle('modal-open', paletteIsOpen() || editIsOpen()); }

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
      const cnt = ed.i >= 0 && state.palette[ed.i] ? fmt(state.palette[ed.i].count) + ' ilmek' : 'yeni renk';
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
    if (!state.tool && !penHinted) { penHinted = true; toast('Boyamak için Kalem ya da Kova\'yı seç. Çift tıklayınca renk düzenlenir.'); }
  });
  on(el.stripColors, 'dblclick', (e) => {
    const b = e.target.closest('.cs-sw');
    if (b) openEdit(+b.dataset.i, 'color');
  });
  on(el.stripAdd, 'click', () => openEdit(-1, 'color'));
  on(el.stripPalette, 'click', openPalette);

  // Talimatlar
  on(el.instructions, 'click', (e) => {
    const li = e.target.closest('li.row-line');
    if (!li || !SHOW_TRACKER) return;
    const i = +li.dataset.i;
    if (state.done.has(i)) state.done.delete(i); else state.done.add(i);
    saveDone(); renderChart(); updateTracker(false);
  });

  // Takipçi
  on(el.trackPrev, 'click', () => goStep(state.cur - 1, true));
  on(el.trackNext, 'click', () => goStep(state.cur + 1, true));
  on(el.trackDone, 'click', finishStep);

  // Boş şema ve desenler
  on(el.blankBtn, 'click', blankChart);
  const blankNote = () => {
    if (!el.blankNote) return;
    const W = clamp(Math.round(num(el.blankW, 30)), 5, 200), H = clamp(Math.round(num(el.blankH, 30)), 5, 200);
    el.blankNote.textContent = W + ' ilmek × ' + H + ' sıra · toplam ' + fmt(W * H) + ' ilmek';
  };
  on(el.blankW, 'input', blankNote);
  on(el.blankH, 'input', blankNote);

  on(el.resetProgress, 'click', () => {
    if (!state.grid) return;
    state.done.clear(); state.cur = 0; saveDone(); renderChart(); updateTracker(true);
    toast('İlerleme sıfırlandı');
  });
  on(el.downloadPng, 'click', exportPng);
  on(el.downloadSvg, 'click', exportSvg);
  on(el.printBtn, 'click', () => window.print());
  on(el.saveProject, 'click', saveProject);
  on(el.exportJson, 'click', exportJson);
  on(el.importFile, 'change', (e) => { importJson(e.target.files && e.target.files[0]); e.target.value = ''; });

  // Klavye
  on(document, 'keydown', (e) => {
    if (knitIsOpen()) {
      if (e.key === 'Escape') { e.preventDefault(); closeKnit(false); }
      else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); goStep(state.cur + 1); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); goStep(state.cur - 1); }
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
    if (e.key === 'ArrowUp') { e.preventDefault(); goStep(state.cur + 1, true); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); goStep(state.cur - 1, true); }
    else if (k === 'b') setTool(state.tool === 'pen' ? null : 'pen');
    else if (k === 'g') setTool(state.tool === 'fill' ? null : 'fill');
    else if (k === 'i') setTool(state.tool === 'pick' ? null : 'pick');
  });

  /* ---------- Başlangıç ---------- */
  setTool(null);
  updateHeightOut();
  updateProgress();
  placeSettings(el.settingsSlotWizard);
  refreshSaved();
})();
