/* İlmek İlmek — Amigurumi tarifi
 * Made by Turhan Sarımsak
 * Şekil + ölçü → sıra sıra tarif, yuvarlak ilmek şeması ve sıra takibi.
 */
(function () {
  'use strict';
  const APP = 'ilmek-ilmek-amigurumi', STORE = 'ilmek-ilmek-amigurumi', MAX_SAVED = 30;
  const MAX_ST = 120, MAX_ROUNDS = 150;
  const $ = (id) => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const int = (v, a, b, def) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? clamp(n, a, b) : def; };

  const SHAPES = {
    top: 'Top (baş, gövde)', yumurta: 'Yumurta (gövde, burun)', silindir: 'Silindir (kol, bacak, kulak)',
    koni: 'Koni (şapka, gaga)', daire: 'Düz daire (taban, yanak)', ozel: 'Özel (sayıları ben yazarım)'
  };
  // Bir sık iğnenin yaklaşık eni (cm)
  const YARNS = { ince: ['İnce iplik, 2–2,5 mm tığ', 0.42], orta: ['Orta iplik, 3 mm tığ', 0.52], kalin: ['Kalın iplik, 4 mm tığ', 0.68], kadife: ['Kadife iplik, 5 mm tığ', 0.95] };
  const TERMS = {
    acik: { name: 'Açık Türkçe', sc: 'sık iğne', inc: 'artırma', dec: 'eksiltme' },
    kisa: { name: 'Kısa: x, v, a', sc: 'x', inc: 'v', dec: 'a' },
    en: { name: 'İngilizce kısaltma: sc, inc, dec', sc: 'sc', inc: 'inc', dec: 'dec' }
  };

  /* ---------- Sıra hesabı ---------- */
  // Şeklin her sıradaki ilmek sayısı
  function counts(p) {
    const out = [], n = p.n;
    const up = () => { for (let i = 1; i <= n; i++) out.push(6 * i); };
    if (p.shape === 'ozel') return p.list.slice();
    if (p.shape === 'daire') up();
    else if (p.shape === 'koni') {
      for (let i = 1; i <= n; i++) { out.push(6 * i); for (let k = 1; k < p.k; k++) out.push(6 * i); }
    } else if (p.shape === 'silindir') {
      up();
      for (let i = 0; i < p.h; i++) out.push(6 * n);
      if (p.closed) for (let i = n - 1; i >= 1; i--) out.push(6 * i);
    } else if (p.shape === 'yumurta') {
      up();
      for (let i = 0; i < Math.ceil(n * 0.8); i++) out.push(6 * n);
      // Dar uç: her eksiltme sırasından sonra bir düz sıra
      const end = p.closed ? 1 : Math.max(1, Math.round(n / 2));
      for (let i = n - 1; i >= end; i--) { out.push(6 * i); if (i > end && i > 2) out.push(6 * i); }
    } else {
      up();
      for (let i = 1; i < n; i++) out.push(6 * n);
      const end = p.closed ? 1 : Math.max(1, Math.round(n / 2));
      for (let i = n - 1; i >= end; i--) out.push(6 * i);
    }
    return out;
  }
  const isClosed = (p) => (p.shape === 'ozel' ? p.list.length > 1 && p.list[p.list.length - 1] <= 8 : (p.shape === 'daire' || p.shape === 'koni') ? false : p.closed);

  // Önceki sıradan sonrakine geçiş: [{times, plain, kind}] (kind: inc | dec | null)
  function groups(prev, next) {
    const d = next - prev;
    if (!d) return [{ times: 1, plain: prev, kind: null }];
    const k = Math.abs(d), kind = d > 0 ? 'inc' : 'dec', left = d > 0 ? prev - k : prev - 2 * k;
    const q = Math.floor(left / k), r = left % k, out = [];
    if (r) out.push({ times: r, plain: q + 1, kind });
    out.push({ times: k - r, plain: q, kind });
    return out;
  }
  // Özel sayılarda geçerlilik: bir sırada en çok iki katına çıkar, en çok yarıya iner
  function listError(list) {
    if (list.length < 2) return 'En az iki sıra yaz. Örnek: 6, 12, 18, 18, 12, 6';
    if (list.length > MAX_ROUNDS) return 'En çok ' + MAX_ROUNDS + ' sıra yazabilirsin.';
    if (list[0] < 3 || list[0] > 12) return '1. sıra 3 ile 12 ilmek arasında olmalı.';
    for (let i = 0; i < list.length; i++) {
      if (list[i] < 3 || list[i] > MAX_ST) return (i + 1) + '. sıra 3 ile ' + MAX_ST + ' ilmek arasında olmalı.';
      if (i && list[i] > 2 * list[i - 1]) return (i + 1) + '. sıra en çok ' + 2 * list[i - 1] + ' ilmek olabilir (her ilmekte bir artırma).';
      if (i && list[i] < Math.ceil(list[i - 1] / 2)) return (i + 1) + '. sıra en az ' + Math.ceil(list[i - 1] / 2) + ' ilmek olmalı (her ikilide bir eksiltme).';
    }
    return '';
  }

  // Ardışık eşit sıraları birleştir: [{from, to, n, prev, first}]
  function lines(p) {
    const c = counts(p), out = [];
    c.forEach((n, i) => {
      const prev = i ? c[i - 1] : 0, last = out[out.length - 1];
      if (i && n === prev && last.flat) { last.to = i + 1; return; }
      out.push({ from: i + 1, to: i + 1, n, prev, flat: i > 0 && n === prev });
    });
    return out;
  }
  const lineNo = (l) => (l.from === l.to ? l.from : l.from + '–' + l.to) + '.';
  function lineText(l, term) {
    const t = TERMS[term];
    if (!l.prev) return 'Sihirli halkaya ' + l.n + ' ' + t.sc;
    if (l.flat) return term === 'acik' ? 'Her ilmeğe 1 sık iğne' : l.n + ' ' + t.sc;
    return groups(l.prev, l.n).map((g) => {
      const one = '1 ' + t[g.kind];
      if (!g.plain) return g.times + ' ' + t[g.kind];
      const body = g.plain + ' ' + t.sc + ', ' + one;
      return g.times === 1 ? body : '(' + body + ') × ' + g.times;
    }).join(', ');
  }
  // Satırdan hemen önce gösterilecek uyarı: doldurma
  function stuffBefore(p, ls) {
    if (p.shape === 'daire' || !isClosed(p)) return -1;
    const small = ls.findIndex((l) => l.prev > l.n && l.n <= 18);
    return small;
  }
  function finish(p) {
    const c = counts(p), last = c[c.length - 1];
    if (isClosed(p)) return 'İpliği kes, kalan ' + last + ' ilmeğin ön ipinden geçirip çek ve deliği kapat. İpin ucunu içeri sakla.';
    if (p.shape === 'daire') return 'Kaydırma ilmekle bitir. Dikmek için uzunca iplik bırakıp kes.';
    return 'Kaydırma ilmekle bitir, ucu açık kalsın. Dikmek için uzunca iplik bırakıp kes.';
  }

  /* ---------- Ölçü ---------- */
  const width = (p, w) => Math.max.apply(null, counts(p)) * w / Math.PI;
  // Yan görünüş: her sıranın [yarıçap, yükseklik] noktası (cm). Doldurulan uçlar kubbe gibi şişer.
  function profile(p, w) {
    const c = counts(p), rad = c.map((n) => n * w / (2 * Math.PI)), pts = [[0, 0]], N = c.length;
    if (p.shape === 'daire') { rad.forEach((r) => pts.push([r, 0])); return pts; }
    let a = 0, b = N;
    while (a + 1 < N && c[a + 1] > c[a]) a++;
    if (isClosed(p)) while (b - 1 > a && c[b - 1] < c[b - 2]) b--;
    const dome = (r, R) => 0.5 * R * (1 - Math.sqrt(Math.max(0, 1 - (r / R) * (r / R))));
    for (let i = 0; i <= a; i++) pts.push([rad[i], dome(rad[i], rad[a])]);
    let y = dome(rad[a], rad[a]);
    for (let i = a + 1; i < b; i++) {
      const dr = rad[i] - rad[i - 1];
      y += Math.max(0.35 * w, Math.sqrt(Math.max(0, 0.81 * w * w - dr * dr)));
      pts.push([rad[i], y]);
    }
    if (b < N) {
      const R = rad[b - 1], top = y + 0.5 * R;
      for (let i = b; i < N; i++) pts.push([rad[i], top - dome(rad[i], R)]);
      pts.push([0, top]);
    }
    // Doldurulan top yuvarlaklaşır: aynı en ve boyda elips
    if (p.shape === 'top' && b < N) {
      const H = pts[pts.length - 1][1], R = Math.max.apply(null, rad), M = pts.length - 1;
      return pts.map((_, i) => { const q = Math.PI * i / M; return [R * Math.sin(q), H * (1 - Math.cos(q)) / 2]; });
    }
    return pts;
  }
  const cm = (v) => v.toFixed(1).replace('.', ',');
  function sizeOf(p, w) {
    const pts = profile(p, w), wd = width(p, w);
    return p.shape === 'daire' ? 'çapı yaklaşık ' + cm(wd) + ' cm' : 'eni ' + cm(wd) + ' cm, boyu ' + cm(pts[pts.length - 1][1]) + ' cm (yaklaşık)';
  }
  function shapeSvg(p, w) {
    const wd = width(p, w), pts = profile(p, w), stroke = 'rgba(0,0,0,.22)';
    if (p.shape === 'daire') {
      const R = wd / 2, m = R * 1.08;
      const rings = counts(p).map((n) => '<circle r="' + (n * w / (2 * Math.PI)).toFixed(2) + '" fill="none" stroke="' + stroke + '" stroke-width="' + (R / 60).toFixed(3) + '"/>').join('');
      return '<svg viewBox="' + [-m, -m, 2 * m, 2 * m].map((v) => v.toFixed(2)).join(' ') + '" width="140" height="140" role="img" aria-label="Üstten görünüş"><circle r="' + R.toFixed(2) + '" fill="' + p.color + '"/>' + rings + '</svg>';
    }
    const H = pts[pts.length - 1][1], m = Math.max(wd, H) * 0.05, vb = [-wd / 2 - m, -m, wd + 2 * m, H + 2 * m];
    const f = (v) => v.toFixed(2), right = pts.map(([r, y]) => f(r) + ' ' + f(y)), left = pts.slice().reverse().map(([r, y]) => f(-r) + ' ' + f(y));
    const lw = f(Math.max(wd, H) / 160);
    const rows = pts.slice(1, -1).map(([r, y]) => '<path d="M' + f(-r) + ' ' + f(y) + 'Q0 ' + f(y + r * 0.14) + ' ' + f(r) + ' ' + f(y) + '"/>').join('');
    const s = 150 / Math.max(vb[2], vb[3]);
    return '<svg viewBox="' + vb.map(f).join(' ') + '" width="' + Math.round(vb[2] * s) + '" height="' + Math.round(vb[3] * s) + '" role="img" aria-label="Yandan görünüş">' +
      '<path d="M' + right.join('L') + 'L' + left.join('L') + 'Z" fill="' + p.color + '" stroke="' + stroke + '" stroke-width="' + lw + '" stroke-linejoin="round"/>' +
      '<g fill="none" stroke="' + stroke + '" stroke-width="' + lw + '">' + rows + '</g></svg>';
  }

  /* ---------- Yuvarlak ilmek şeması ---------- */
  // Her satır bir halka; tekrarlanan düz sıralar tek halkada gösterilir.
  // Eksiltmeler ayrı şemada, kapanışa doğru dıştan içe çizilir.
  function chartSvg(p, done) {
    const ls = lines(p), d = ls.findIndex((l) => l.prev > l.n);
    if (d < 0) return ringSvg(ls, done, false);
    return '<h3>Başlangıç <span class="muted">· ortadan dışa, saat yönünün tersine</span></h3>' + ringSvg(ls.slice(0, d), done, false) +
      '<h3>Kapanış <span class="muted">· dıştan içe, saat yönünde (kapanan uca bakarak)</span></h3>' + ringSvg(ls.slice(d), done, true);
  }
  function ringSvg(list, done, inward) {
    const gap = 21, r0 = 24, ls = inward ? list.slice().reverse() : list, radii = [];
    const label = (l) => (l.from === l.to ? String(l.from) : l.from + '–' + l.to), labelW = (l) => label(l).length * 5.4 + 5;
    let r = 0;
    ls.forEach((l, i) => {
      // Semboller birbirine girmesin: ilmek başına en az 12 birim çevre
      r = Math.max(i ? r + gap : r0, (l.n * 12 + labelW(l) + 2) / (2 * Math.PI));
      radii.push(r);
    });
    const R = radii[radii.length - 1] + 15, out = [], dir = inward ? 1 : -1;
    const colors = { sc: '#374151', inc: '#1f7a45', dec: '#c02f2f' };
    out.push('<svg viewBox="' + [-R, -R, 2 * R, 2 * R].map((v) => v.toFixed(1)).join(' ') + '" style="max-width:' + Math.min(620, Math.round(R * 3.4)) + 'px" role="img" aria-label="Yuvarlak ilmek şeması">');
    ls.forEach((l, i) => {
      const fill = done >= l.to ? '#e6f2ea' : done > 0 && done + 1 >= l.from ? '#fff1c7' : i % 2 ? '#fff' : '#f1f4f8';
      out.push('<circle r="' + radii[i].toFixed(1) + '" fill="none" stroke="' + fill + '" stroke-width="' + gap + '"/>');
    });
    out.push(inward ? '<circle r="3" fill="#374151"/>' : '<circle r="6" fill="none" stroke="#374151" stroke-width="2"/>');
    ls.forEach((l, i) => {
      const rr = radii[i], seq = [], paths = { sc: '', inc: '', dec: '' };
      if (!l.prev || l.flat) for (let k = 0; k < l.n; k++) seq.push('sc');
      else groups(l.prev, l.n).forEach((g) => { for (let t = 0; t < g.times; t++) { for (let k = 0; k < g.plain; k++) seq.push('sc'); seq.push(g.kind); } });
      // Üstte sıra numarasına yer bırakılır
      const free = (labelW(l) + 2) / rr, turn = 2 * Math.PI - free;
      let slot = 0;
      seq.forEach((k) => {
        // Artırma iki ilmeklik yer kaplar; sıra üstten başlar
        const wd = k === 'inc' ? 2 : 1, a = -Math.PI / 2 + dir * (free / 2 + (slot + wd / 2) / l.n * turn);
        slot += wd;
        const ux = Math.cos(a), uy = Math.sin(a), cx = rr * ux, cy = rr * uy, f = inward ? -1 : 1;
        const pt = (s, o) => (cx - uy * s + ux * o * f).toFixed(1) + ' ' + (cy + ux * s + uy * o * f).toFixed(1);
        if (k === 'sc') paths.sc += 'M' + pt(-3.6, -3.6) + 'L' + pt(3.6, 3.6) + 'M' + pt(3.6, -3.6) + 'L' + pt(-3.6, 3.6);
        else if (k === 'inc') paths.inc += 'M' + pt(-5.5, 6) + 'L' + pt(0, -6) + 'L' + pt(5.5, 6);
        else paths.dec += 'M' + pt(-5, -6) + 'L' + pt(0, 6) + 'L' + pt(5, -6) + 'M' + pt(-2.8, -0.8) + 'L' + pt(2.8, -0.8);
      });
      Object.keys(paths).forEach((k) => { if (paths[k]) out.push('<path d="' + paths[k] + '" fill="none" stroke="' + colors[k] + '" stroke-width="' + (k === 'sc' ? 1.6 : 2.4) + '" stroke-linecap="round" stroke-linejoin="round"/>'); });
    });
    // Sıra numaraları başlangıç çizgisinin üstünde
    ls.forEach((l, i) => {
      const t = label(l), wd = labelW(l);
      out.push('<rect x="' + (-wd / 2).toFixed(1) + '" y="' + (-radii[i] - 6).toFixed(1) + '" width="' + wd.toFixed(1) + '" height="12" rx="5" fill="#234a73"/><text y="' + (-radii[i] + 3.2).toFixed(1) + '" font-size="9" font-weight="700" fill="#fff" text-anchor="middle" font-family="system-ui, sans-serif">' + t + '</text>');
    });
    out.push('</svg>');
    return out.join('');
  }

  /* ---------- Tarif (proje) ---------- */
  let P = null, sel = 0, delArmed = '';
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const part = (o) => Object.assign({ key: '', name: 'Parça', shape: 'top', n: 6, h: 8, k: 2, closed: true, list: [6, 12, 18, 18, 12, 6], color: '#C08A5A', qty: 1, done: 0 }, o);

  // Ayıcık: ölçüler boya göre ölçeklenir
  const BEAR = {
    S: { bas: { n: 6 }, govde: { n: 5 }, burun: { n: 2 }, kulak: { n: 2, h: 2 }, kol: { n: 2, h: 8 }, bacak: { n: 3, h: 6 }, kuyruk: { n: 2 } },
    M: { bas: { n: 8 }, govde: { n: 7 }, burun: { n: 3 }, kulak: { n: 3, h: 3 }, kol: { n: 3, h: 11 }, bacak: { n: 4, h: 8 }, kuyruk: { n: 2 } },
    L: { bas: { n: 11 }, govde: { n: 10 }, burun: { n: 4 }, kulak: { n: 4, h: 4 }, kol: { n: 4, h: 16 }, bacak: { n: 5, h: 12 }, kuyruk: { n: 3 } }
  };
  function bear(size) {
    const b = BEAR[size], c = '#B07B4A', l = '#EAD8BE';
    return [
      part({ key: 'bas', name: 'Baş', shape: 'top', color: c, ...b.bas }),
      part({ key: 'govde', name: 'Gövde', shape: 'yumurta', closed: false, color: c, ...b.govde }),
      part({ key: 'burun', name: 'Burun', shape: 'daire', color: l, ...b.burun }),
      part({ key: 'kulak', name: 'Kulak', shape: 'silindir', closed: false, qty: 2, color: c, ...b.kulak }),
      part({ key: 'kol', name: 'Kol', shape: 'silindir', closed: false, qty: 2, color: c, ...b.kol }),
      part({ key: 'bacak', name: 'Bacak', shape: 'silindir', closed: false, qty: 2, color: c, ...b.bacak }),
      part({ key: 'kuyruk', name: 'Kuyruk', shape: 'top', color: c, ...b.kuyruk })
    ];
  }
  function assembly() {
    const by = (k) => P.parts.find((p) => p.key === k), out = [];
    const head = by('bas'), body = by('govde');
    if (P.template !== 'ayi') return out;
    if (head) {
      const mid = lines(head).find((l) => l.flat) || { from: 2, to: 2 }, y = Math.floor((mid.from + mid.to) / 2);
      out.push('Gözler: başın ' + y + '. ve ' + (y + 1) + '. sırası arasına, aralarında ' + (head.n + 1) + ' ilmek bırakarak tak. Başı kapatmadan önce yapılır. 3 yaşından küçük çocuklar için plastik göz yerine siyah iplikle işle.');
      if (by('burun')) out.push('Burun: ortası gözlerin 2–3 sıra altına gelecek şekilde dik, dikişi bitirmeden içine biraz elyaf koy. Siyah iplikle burun ucunu ve ağzı işle.');
      if (by('kulak')) out.push('Kulaklar: doldurmadan yassılt, başın üst yanlarına, başlangıç halkasından ' + Math.max(3, head.n - 2) + ' sıra aşağıya karşılıklı dik.');
    }
    if (head && body) out.push('Gövde: sıkıca doldur, açık ucunu başın altına ortalayıp çepeçevre dik.');
    if (by('kol')) out.push('Kollar: yalnızca uçlarını doldur, açık ucunu yassıltıp gövdenin üstünden 2 sıra aşağıya iki yandan dik.');
    if (by('bacak')) out.push('Bacaklar: doldur, oturur durması için gövdenin alt önüne, aralarında ' + Math.max(3, (by('bacak').n)) + ' ilmek bırakarak dik.');
    if (by('kuyruk')) out.push('Kuyruk: gövdenin arkasında, alttan ' + Math.max(4, (body ? body.n : 6)) + '. sıraya dik; ayıcık otururken destek olur.');
    return out;
  }

  // Dosyadan / depodan gelen veriyi temizle
  function clean(d) {
    if (!d || d.app !== APP || !Array.isArray(d.parts) || !d.parts.length) return null;
    const str = (v, m, def) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, '').trim().slice(0, m) || def;
    const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
    return {
      app: APP, v: 1, id: str(d.id, 24, '').replace(/[^a-z0-9]/gi, '') || newId(), title: str(d.title, 60, 'Adsız tarif'),
      template: d.template === 'ayi' ? 'ayi' : '', size: has(BEAR, d.size) ? d.size : 'M',
      term: has(TERMS, d.term) ? d.term : 'acik', yarn: has(YARNS, d.yarn) ? d.yarn : 'orta', saved: Number(d.saved) || 0,
      parts: d.parts.slice(0, 40).map((x) => {
        x = x || {};
        const list = Array.isArray(x.list) ? x.list.slice(0, MAX_ROUNDS).map((v) => int(v, 1, MAX_ST, 6)) : [];
        const p = part({
          key: str(x.key, 12, ''), name: str(x.name, 30, 'Parça'), shape: has(SHAPES, x.shape) ? x.shape : 'top',
          n: int(x.n, 2, 15, 6), h: int(x.h, 1, 60, 8), k: int(x.k, 1, 5, 2), closed: x.closed !== false,
          color: /^#[0-9a-f]{6}$/i.test(x.color) ? x.color : '#C08A5A', qty: int(x.qty, 1, 20, 1)
        });
        if (!listError(list)) p.list = list;
        p.done = int(x.done, 0, counts(p).length, 0);
        return p;
      })
    };
  }

  /* ---------- Kayıt (otomatik) ---------- */
  function all() {
    try { const a = JSON.parse(localStorage.getItem(STORE) || '[]'); return Array.isArray(a) ? a.map(clean).filter(Boolean) : []; } catch (e) { return []; }
  }
  let warned = false;
  function store(list) {
    try { localStorage.setItem(STORE, JSON.stringify(list.slice(0, MAX_SAVED))); return true; } catch (e) {
      if (!warned) { warned = true; window.Ilmek.toast('Kaydedilemedi: tarayıcı depolama alanı dolu ya da kapalı.'); }
      return false;
    }
  }
  function save() {
    P.saved = Date.now();
    store([P].concat(all().filter((x) => x.id !== P.id)));
  }
  const partsText = (d) => d.parts.length + ' parça';

  /* ---------- Ekran ---------- */
  const esc = (s) => window.Ilmek.esc(s);
  const icon = (n) => '<svg class="i"><use href="#i-' + n + '"/></svg>';
  const options = (o, cur, f) => Object.keys(o).map((k) => '<option value="' + k + '"' + (k === cur ? ' selected' : '') + '>' + (f ? f(o[k]) : o[k]) + '</option>').join('');
  const cur = () => P.parts[sel];
  const w = () => YARNS[P.yarn][1];

  function render() {
    const root = $('amiRoot');
    if (!root || !P) return;
    sel = clamp(sel, 0, P.parts.length - 1);
    root.innerHTML =
      '<div class="ami-bar">' +
        '<div class="field wide"><label for="amiTitle">Tarifin adı</label><input type="text" id="amiTitle" maxlength="60" value="' + esc(P.title) + '"></div>' +
        (P.template ? '<div class="field"><label for="amiSize">Boy</label><select id="amiSize">' + options({ S: 'Küçük', M: 'Orta', L: 'Büyük' }, P.size) + '</select></div>' : '') +
        '<div class="field"><label for="amiYarn">İplik</label><select id="amiYarn">' + options(YARNS, P.yarn, (y) => y[0]) + '</select></div>' +
        '<div class="field"><label for="amiTerm">Yazım</label><select id="amiTerm">' + options(TERMS, P.term, (t) => t.name) + '</select></div>' +
      '</div>' +
      '<div class="ami-out"><button type="button" class="btn btn-primary" data-a="print">Yazdır / PDF</button>' +
        '<button type="button" class="btn" data-a="copy">Metni kopyala</button><button type="button" class="btn" data-a="json">Dosyaya kaydet (.json)</button>' +
        '<p class="hint">Değişiklikler bu tarayıcıya otomatik kaydedilir.</p></div>' +
      '<div class="ami-tabs" id="amiTabs" role="group" aria-label="Parçalar"></div>' +
      '<div class="ami-cols' + (P.template ? ' hazir' : '') + '"><div class="card ami-side" id="amiSide"></div><div class="ami-main"><div class="card" id="amiRecipe"></div><div class="card ami-chart" id="amiChart"></div><div class="card" id="amiAsm"></div></div></div>';
    renderPart(true);
  }
  function renderTabs() {
    $('amiTabs').innerHTML = P.parts.map((p, i) => '<button type="button" class="ami-tab" data-part="' + i + '" aria-pressed="' + (i === sel) + '"><i style="background:' + p.color + '"></i>' + esc(p.name) + (p.qty > 1 ? ' ×' + p.qty : '') +
      (p.done >= counts(p).length ? '<span class="ok" aria-label="tamamlandı">✓</span>' : '') + '</button>').join('') +
      '<button type="button" class="ami-tab" data-a="add">' + icon('plus') + 'Parça ekle</button>';
  }
  function renderSide() {
    const p = cur(), range = (id, label, min, max, step, val, out) => '<div class="field"><label for="' + id + '">' + label + ' <output class="pill" id="' + id + 'Out">' + out + '</output></label><input type="range" id="' + id + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '"></div>';
    $('amiSide').innerHTML =
      '<div class="ami-shape" id="amiShape"></div><p class="hint" id="amiDims"></p>' +
      '<div class="field"><label for="amiName">Parça adı</label><input type="text" id="amiName" maxlength="30" value="' + esc(p.name) + '"></div>' +
      '<div class="field"><label for="amiShapeSel">Şekil</label><select id="amiShapeSel">' + options(SHAPES, p.shape) + '</select></div>' +
      (p.shape === 'ozel'
        ? '<div class="field"><label for="amiList">Her sıradaki ilmek sayısı</label><input type="text" id="amiList" inputmode="text" value="' + p.list.join(', ') + '" aria-describedby="amiErr"><small class="muted">Virgülle ayır, 1. sıradan başla</small></div><p class="ami-err" id="amiErr" role="alert"></p>'
        : range('amiN', 'En geniş yeri', 12, 90, 6, p.n * 6, p.n * 6 + ' ilmek')) +
      (p.shape === 'silindir' ? range('amiH', 'Düz kısmın boyu', 1, 60, 1, p.h, p.h + ' sıra') : '') +
      (p.shape === 'koni' ? range('amiK', 'Sivrilik', 1, 5, 1, p.k, p.k === 1 ? 'yassı' : p.k + ' sırada bir artırma') : '') +
      (/^(top|yumurta|silindir)$/.test(p.shape) ? '<label class="check"><input type="checkbox" id="amiClosed"' + (p.closed ? ' checked' : '') + '> Ucu kapansın</label>' : '') +
      '<div class="field-row"><div class="field"><label for="amiQty">Adet</label><input type="number" id="amiQty" min="1" max="20" inputmode="numeric" value="' + p.qty + '"></div>' +
      '<div class="field"><label for="amiColor">Renk</label><input type="color" id="amiColor" value="' + p.color + '"></div></div>' +
      '<div class="btn-row"><button type="button" class="btn" data-a="dup">Kopyala</button><button type="button" class="btn btn-danger" data-a="del"' + (P.parts.length < 2 ? ' disabled' : '') + '>Sil</button></div>';
  }
  function renderPart(side) {
    const p = cur();
    renderTabs();
    if (side) renderSide();
    $('amiShape').innerHTML = shapeSvg(p, w());
    $('amiDims').textContent = sizeOf(p, w());
    renderRecipe();
    const asm = assembly(), box = $('amiAsm');
    box.hidden = !asm.length;
    box.innerHTML = '<h2>Birleştirme</h2><ol class="ami-steps">' + asm.map((s) => '<li>' + s + '</li>').join('') + '</ol>';
  }
  function renderRecipe() {
    const p = cur(), ls = lines(p), total = counts(p).length, stuff = stuffBefore(p, ls), fin = p.done >= total;
    const now = ls.find((l) => p.done + 1 >= l.from && p.done + 1 <= l.to);
    $('amiRecipe').innerHTML = '<h2>' + esc(p.name) + (p.qty > 1 ? ' <span class="muted">(' + p.qty + ' adet)</span>' : '') + '</h2>' +
      '<div class="ami-count"><button type="button" class="btn" data-a="minus" aria-label="Bir sıra geri"' + (p.done ? '' : ' disabled') + '>' + icon('minus') + '</button>' +
      '<div class="ami-now" aria-live="polite"><b>' + (fin ? 'Parça tamam' : (p.done + 1) + '. sıra') + '</b><span>' + (fin ? total + ' sıranın hepsi örüldü' : lineText(now, P.term) + ' · sonunda ' + now.n + ' ilmek') + '</span></div>' +
      (fin ? '<button type="button" class="btn" data-a="reset">Baştan başla</button>' : '<button type="button" class="btn btn-primary" data-a="plus">Sırayı bitirdim</button>') + '</div>' +
      '<ol class="ami-lines">' + ls.map((l, i) => {
        const st = p.done >= l.to ? ' done' : l === now ? ' now' : '';
        const mid = l === now && l.to > l.from && p.done >= l.from ? ' <span class="muted">(' + (p.done - l.from + 1) + '/' + (l.to - l.from + 1) + ')</span>' : '';
        return (i === stuff ? '<li class="ami-note">Buraya gelince içini elyafla doldur, kapanana kadar eklemeye devam et.</li>' : '') +
          '<li><button type="button" class="ami-line' + st + '" data-to="' + l.to + '" title="Buraya kadar ördüm"><span class="no">' + lineNo(l) + ' sıra</span><span class="tx">' + lineText(l, P.term) + mid + '</span><span class="tot">' + l.n + '</span></button></li>';
      }).join('') + '</ol><p class="ami-note">' + finish(p) + '</p>';
    $('amiChart').innerHTML = '<h2>Yuvarlak ilmek şeması</h2><p class="ami-key"><span><b>O</b> sihirli halka</span><span><b>X</b> sık iğne</span><span><b style="color:#1f7a45">V</b> artırma</span><span><b style="color:#c02f2f">A</b> eksiltme</span></p>' +
      '<p class="hint">Her halka bir sıradır, üstteki sıra numarasından başlanır. Aynı olan sıralar tek halkada gösterilir.</p>' + chartSvg(p, p.done);
  }

  /* ---------- Çıktı ---------- */
  function asText() {
    const out = [P.title, YARNS[P.yarn][0], ''];
    P.parts.forEach((p) => {
      const ls = lines(p), stuff = stuffBefore(p, ls);
      out.push(p.name.toLocaleUpperCase('tr-TR') + (p.qty > 1 ? ' (' + p.qty + ' adet)' : '') + ' · ' + sizeOf(p, w()));
      ls.forEach((l, i) => { if (i === stuff) out.push('   Doldurmaya başla.'); out.push(lineNo(l) + ' sıra: ' + lineText(l, P.term) + ' = ' + l.n); });
      out.push(finish(p), '');
    });
    const asm = assembly();
    if (asm.length) out.push('BİRLEŞTİRME', ...asm.map((s, i) => (i + 1) + ') ' + s), '');
    out.push(window.Ilmek.credit);
    return out.join('\n');
  }
  function buildPrint() {
    const box = $('amiPrint');
    if (!box || !P || !document.body.classList.contains('on-ami')) return;
    const asm = assembly();
    box.innerHTML = '<h1>' + esc(P.title) + '</h1><p>' + YARNS[P.yarn][0] + ' · ' + partsText(P) + '</p>' + P.parts.map((p) => {
      const ls = lines(p), stuff = stuffBefore(p, ls);
      return '<section><h2>' + esc(p.name) + (p.qty > 1 ? ' (' + p.qty + ' adet)' : '') + '</h2><p>' + sizeOf(p, w()) + '</p><ol>' +
        ls.map((l, i) => (i === stuff ? '<li><em>Doldurmaya başla.</em></li>' : '') + '<li><b>' + lineNo(l) + ' sıra:</b> ' + lineText(l, P.term) + ' <b>= ' + l.n + '</b></li>').join('') + '</ol><p>' + finish(p) + '</p>' + chartSvg(p, 0) + '</section>';
    }).join('') + (asm.length ? '<section><h2>Birleştirme</h2><ol class="steps">' + asm.map((s) => '<li>' + s + '</li>').join('') + '</ol></section>' : '') + '<p>' + esc(window.Ilmek.credit) + '</p>';
  }
  function copyText() {
    const ok = () => window.Ilmek.toast('Tarif kopyalandı'), no = () => window.Ilmek.toast('Kopyalanamadı, tarayıcı izin vermedi');
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(asText()).then(ok, no); else no();
  }
  function fileName() {
    const map = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u' };
    return P.title.toLocaleLowerCase('tr-TR').replace(/[çğıöşü]/g, (c) => map[c]).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'amigurumi-tarifi';
  }

  /* ---------- Açma ---------- */
  function show(d, part0) { P = d; sel = part0 || 0; window.Ilmek.showPage('amigurumi'); render(); }
  function start(kind) {
    if (kind === 'devam') { const d = all()[0]; if (d) show(d); return; }
    const ayi = kind === 'ayi';
    show({ app: APP, v: 1, id: newId(), title: ayi ? 'Ayıcık' : 'Adsız tarif', template: ayi ? 'ayi' : '', size: 'M', term: 'acik', yarn: 'orta', saved: 0,
      parts: ayi ? bear('M') : [part({ name: 'Parça 1' })] });
  }
  function refresh() {
    const d = all()[0], t = $('tileAmi');
    if (!t) return;
    t.hidden = !d;
    if (d) $('tileAmiDesc').textContent = d.title + ' · ' + partsText(d);
  }
  function listHtml() {
    return all().map((d) => '<div class="proj"><svg class="craft-art" style="width:64px;height:64px" viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="6" fill="#eef0f3"/><circle cx="24" cy="24" r="15" fill="' + d.parts[0].color + '"/></svg>' +
      '<div class="proj-info"><strong>' + esc(d.title) + '</strong><small>Amigurumi · ' + partsText(d) + (d.saved ? ' · ' + new Date(d.saved).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) : '') + '</small></div>' +
      '<button type="button" class="btn btn-danger" data-ami-del="' + d.id + '">' + (delArmed === d.id ? 'Emin misin?' : 'Sil') + '</button><button type="button" class="btn btn-primary" data-ami-open="' + d.id + '">Aç</button></div>').join('');
  }
  window.IlmekAmigurumi = {
    refresh, listHtml, counts, groups, lines, listError, clean, bear,
    open(d) { const c = clean(d); if (!c) return false; show(c); save(); return true; }
  };

  /* ---------- Olaylar ---------- */
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-ami],[data-ami-open],[data-ami-del]');
    if (!t) { delArmed = ''; return; }
    if (t.dataset.ami) start(t.dataset.ami);
    else if (t.dataset.amiOpen) { const d = all().find((x) => x.id === t.dataset.amiOpen); if (d) show(d); }
    else if (delArmed !== t.dataset.amiDel) { delArmed = t.dataset.amiDel; t.textContent = 'Emin misin?'; }
    else {
      store(all().filter((x) => x.id !== delArmed)); delArmed = '';
      window.Ilmek.toast('Tarif silindi'); window.Ilmek.refreshSaved();
    }
  });
  const root = $('amiRoot');
  if (!root) return;
  root.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t || !P) return;
    const p = cur(), total = counts(p).length;
    if (t.dataset.part) { sel = +t.dataset.part; renderPart(true); return; }
    if (t.dataset.to) { const to = +t.dataset.to; p.done = p.done === to ? lines(p).find((l) => l.to === to).from - 1 : to; save(); renderTabs(); renderRecipe(); return; }
    const a = t.dataset.a;
    if (a === 'plus' || a === 'minus' || a === 'reset') {
      p.done = a === 'reset' ? 0 : clamp(p.done + (a === 'plus' ? 1 : -1), 0, total);
      save(); renderTabs(); renderRecipe();
      const f = root.querySelector('.ami-count [data-a="' + a + '"]:not(:disabled)') || root.querySelector('.ami-count .btn:not(:disabled)');
      if (f) f.focus({ preventScroll: true });
    } else if (a === 'add' || a === 'dup') {
      if (P.parts.length >= 40) { window.Ilmek.toast('En çok 40 parça eklenebilir'); return; }
      P.parts.push(a === 'dup' ? Object.assign({}, p, { key: '', list: p.list.slice(), name: (p.name + ' kopya').slice(0, 30), done: 0 }) : part({ name: 'Parça ' + (P.parts.length + 1), color: p.color }));
      sel = P.parts.length - 1; save(); renderPart(true);
    } else if (a === 'del') {
      if (t.dataset.sure) { P.parts.splice(sel, 1); sel = Math.max(0, sel - 1); save(); renderPart(true); } else { t.dataset.sure = '1'; t.textContent = 'Emin misin?'; }
    } else if (a === 'print') window.print();
    else if (a === 'copy') copyText();
    else if (a === 'json') window.Ilmek.download(new Blob([JSON.stringify(P)], { type: 'application/json' }), fileName() + '.json');
  });
  root.addEventListener('input', (e) => {
    const t = e.target, p = cur(), id = t.id;
    let side = false;
    if (id === 'amiTitle') { P.title = t.value.trim().slice(0, 60) || 'Adsız tarif'; save(); return; }
    if (id === 'amiName') { p.name = t.value.trim().slice(0, 30) || 'Parça'; }
    else if (id === 'amiSize') {
      P.size = t.value;
      const b = bear(P.size);
      P.parts.forEach((x) => { const s = b.find((y) => y.key === x.key); if (s) Object.assign(x, { shape: s.shape, n: s.n, h: s.h, closed: s.closed }); });
      side = true;
    } else if (id === 'amiYarn') P.yarn = t.value;
    else if (id === 'amiTerm') P.term = t.value;
    else if (id === 'amiShapeSel') { if (t.value === 'ozel' && p.shape !== 'ozel') p.list = counts(p); p.shape = t.value; side = true; }
    else if (id === 'amiN') { p.n = int(t.value / 6, 2, 15, p.n); $('amiNOut').textContent = p.n * 6 + ' ilmek'; }
    else if (id === 'amiH') { p.h = int(t.value, 1, 60, p.h); $('amiHOut').textContent = p.h + ' sıra'; }
    else if (id === 'amiK') { p.k = int(t.value, 1, 5, p.k); $('amiKOut').textContent = p.k === 1 ? 'yassı' : p.k + ' sırada bir artırma'; }
    else if (id === 'amiClosed') p.closed = t.checked;
    else if (id === 'amiQty') p.qty = int(t.value, 1, 20, 1);
    else if (id === 'amiColor') p.color = t.value;
    else if (id === 'amiList') {
      const list = (t.value.match(/\d+/g) || []).map(Number), err = listError(list);
      $('amiErr').textContent = err;
      if (err) return;
      p.list = list;
    } else return;
    P.parts.forEach((x) => { x.done = Math.min(x.done, counts(x).length); });
    save(); renderPart(side);
  });
  window.addEventListener('beforeprint', buildPrint);
  refresh();
})();
