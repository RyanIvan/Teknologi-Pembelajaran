"use strict";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

const KEY = "RYAN_VLAN_V1";
const ROOT = document.body.dataset.root || "";
let memSave = null; // dipakai kalau localStorage diblok browser

const LEVELS = [
    { no: 1, file: "lvl/lvl-1.html", name: "Pecah Broadcast", kind: "adaptasi", from: "Misi 1 web",
        desc: "Klik PC buat kirim broadcast, lihat siapa yang nerima sebelum & sesudah VLAN, lalu ikuti frame bertag." },
    { no: 2, file: "lvl/lvl-2.html", name: "Sortir Port & IP", kind: "adaptasi", from: "Misi 1 & 2 web",
        desc: "Seret 8 port ke access 10/20/30 atau trunk, terus kelompokkan 10 IP ke VLAN-nya." },
    { no: 3, file: "lvl/lvl-3.html", name: "Winbox Bridge VLAN", kind: "adaptasi", from: "Misi 3 web",
        desc: "PVID, frame types, tabel tagged/untagged 3 VLAN, Safe Mode, lalu perintah terminal." },
    { no: 4, file: "lvl/lvl-4.html", name: "Cat Port Switch", kind: "baru", from: "game baru",
        desc: "Warnai port switch sesuai VLAN perangkatnya, lalu tebak hasil ping." },
    { no: 5, file: "lvl/lvl-5.html", name: "Kurir Inter-VLAN", kind: "baru", from: "game baru",
        desc: "Antar paket hop demi hop: satu VLAN, antar-VLAN, ke internet, dan yang di-drop firewall." },
    { no: 6, file: "lvl/lvl-6.html", name: "Dokter VLAN", kind: "baru", from: "game baru",
        desc: "Urutkan SOP troubleshooting, lalu sembuhkan 5 router yang error." }
];

/* ---------- simpan / muat ---------- */

const blankSave = () => ({ name: "", sound: true, calm: false, lvl: {}, quiz: null });

function load() {
    try {
        const raw = localStorage.getItem(KEY);
        if (raw) return Object.assign(blankSave(), JSON.parse(raw));
    } catch (e) { /* lanjut pakai memori */ }
    return memSave ? JSON.parse(JSON.stringify(memSave)) : blankSave();
}

function save(d) {
    memSave = d;
    try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* tetap jalan */ }
}

function edit(fn) {
    const d = load();
    fn(d);
    save(d);
    return d;
}

function wipe() {
    const d = load();
    save(Object.assign(blankSave(), { sound: d.sound, calm: d.calm, name: d.name }));
}

const isDone = no => !!(load().lvl[no] && load().lvl[no].done);
const isOpen = no => no <= 1 || isDone(no - 1);
const doneCount = () => LEVELS.filter(l => isDone(l.no)).length;
const starSum = () => LEVELS.reduce((t, l) => t + ((load().lvl[l.no] || {}).stars || 0), 0);
const scoreSum = () => LEVELS.reduce((t, l) => t + ((load().lvl[l.no] || {}).score || 0), 0);

/* ---------- kecil-kecil ---------- */

const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]));
const wait = ms => new Promise(r => setTimeout(r, ms));
const mmss = sec => {
    sec = Math.max(0, Math.round(sec || 0));
    return String(Math.floor(sec / 60)).padStart(2, "0") + ":" + String(sec % 60).padStart(2, "0");
};

function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

// jawaban isian: huruf kecil, spasi dirapikan, titik/kutip di ujung dibuang
const tidy = t => String(t || "").toLowerCase().replace(/["'`“”‘’]/g, "").replace(/\s+/g, " ").trim().replace(/\.+$/, "").trim();

function accept(val, list) {
    const a = tidy(val);
    if (!a) return false;
    return list.some(t => tidy(t) === a || tidy(t).replace(/\s/g, "") === a.replace(/\s/g, ""));
}

function moving() {
    let sys = false;
    try { sys = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
    return !load().calm && !sys;
}

function setNote(el, kind, html) {
    if (!el) return;
    el.className = "note" + (kind ? " is-" + kind : "");
    el.innerHTML = html;
}

function wiggle(el, cls = "shake") {
    if (!el) return;
    el.classList.remove(cls);
    void el.getBoundingClientRect();
    el.classList.add(cls);
    setTimeout(() => el.classList.remove(cls), 1100);
}

const starsHtml = (n, big) => "<span class=\"stars" + (big ? " big" : "") + "\" role=\"img\" aria-label=\"" + n + " dari 3 bintang\">" +
    [1, 2, 3].map(i => "<i class=\"" + (i <= n ? "on" : "") + "\"></i>").join("") + "</span>";

/* ---------- suara: klik kayu (noise) + nada triangle ---------- */

let ac = null;

function audio() {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === "suspended") ac.resume();
    return ac;
}

function knock(t, freq = 1700) {
    const a = audio();
    const len = Math.floor(a.sampleRate * 0.035);
    const buf = a.createBuffer(1, len, a.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4);
    const src = a.createBufferSource();
    const bp = a.createBiquadFilter();
    const g = a.createGain();
    src.buffer = buf;
    bp.type = "bandpass";
    bp.frequency.value = freq;
    bp.Q.value = 3;
    g.gain.value = 0.9;
    src.connect(bp).connect(g).connect(a.destination);
    src.start(t);
}

function tone(t, f, dur, vol = 0.12) {
    const a = audio();
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = "triangle";
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
}

function beep(kind) {
    if (!load().sound) return;
    try {
        const t = audio().currentTime;
        if (kind === "tap") knock(t);
        else if (kind === "ok") { knock(t, 2200); tone(t + 0.03, 660, 0.09); tone(t + 0.12, 990, 0.14); }
        else if (kind === "bad") { knock(t, 500); tone(t + 0.02, 220, 0.2, 0.09); }
        else if (kind === "win") [523, 659, 784, 1047].forEach((f, i) => tone(t + i * 0.11, f, 0.22));
        else if (kind === "hint") { tone(t, 440, 0.08); tone(t + 0.09, 587, 0.12); }
        else if (kind === "pkt") knock(t, 3200);
    } catch (e) { /* tanpa audio */ }
}

/* ---------- ikon ---------- */

const ICON = {
    back: "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M14 4L6 12l8 8\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"4\" stroke-linecap=\"square\"/></svg>",
    home: "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M3 11L12 3l9 8v10h-6v-6H9v6H3z\" fill=\"currentColor\"/></svg>",
    soundOn: "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M3 9h5l5-4v14l-5-4H3z\" fill=\"currentColor\"/><rect x=\"16\" y=\"8\" width=\"3\" height=\"8\" fill=\"currentColor\"/><rect x=\"20\" y=\"5\" width=\"3\" height=\"14\" fill=\"currentColor\"/></svg>",
    soundOff: "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M3 9h5l5-4v14l-5-4H3z\" fill=\"currentColor\"/><path d=\"M16 8l6 8M22 8l-6 8\" stroke=\"currentColor\" stroke-width=\"3\"/></svg>",
    lock: "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect x=\"4\" y=\"10\" width=\"16\" height=\"12\" fill=\"currentColor\"/><path d=\"M8 10V6h8v4\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\"/></svg>",
    hint: "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\"/><rect x=\"10.5\" y=\"6\" width=\"3\" height=\"8\" fill=\"currentColor\"/><rect x=\"10.5\" y=\"16\" width=\"3\" height=\"3\" fill=\"currentColor\"/></svg>",
    port: "<svg class=\"port-ico\" viewBox=\"0 0 54 40\" aria-hidden=\"true\"><path d=\"M3 3h48v26H39v8H15v-8H3z\" fill=\"#fff\" stroke=\"#000\" stroke-width=\"3\"/><g fill=\"#000\"><rect x=\"12\" y=\"8\" width=\"3\" height=\"8\"/><rect x=\"18\" y=\"8\" width=\"3\" height=\"8\"/><rect x=\"24\" y=\"8\" width=\"3\" height=\"8\"/><rect x=\"30\" y=\"8\" width=\"3\" height=\"8\"/><rect x=\"36\" y=\"8\" width=\"3\" height=\"8\"/></g></svg>"
};

/* ---------- bar atas ---------- */

function wireTopbar() {
    const btn = $("#sound-btn");
    if (!btn) return;
    const paint = () => {
        const on = load().sound;
        btn.innerHTML = (on ? ICON.soundOn : ICON.soundOff) + "<span class=\"lbl\">" + (on ? "Suara" : "Senyap") + "</span>";
        btn.setAttribute("aria-pressed", String(on));
        btn.setAttribute("aria-label", on ? "Suara nyala, klik untuk matikan" : "Suara mati, klik untuk nyalakan");
    };
    btn.addEventListener("click", () => {
        edit(d => { d.sound = !d.sound; });
        paint();
        beep("tap");
        document.dispatchEvent(new Event("save-changed"));
    });
    document.addEventListener("save-changed", paint);
    paint();
    $$(".back-big").forEach(a => { a.innerHTML = ICON.back + "<span class=\"vh\">Kembali</span>"; });
    $$(".home-btn").forEach(a => { a.innerHTML = ICON.home + "<span class=\"lbl\">Beranda</span>"; });
}

/* ---------- modal ---------- */

function modal({ title, body = "", buttons = [{ label: "Tutup" }], locked = false }) {
    const veil = document.createElement("div");
    veil.className = "veil";
    const hid = "m" + Math.random().toString(36).slice(2, 7);
    veil.innerHTML = "<div class=\"box\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"" + hid + "\"><h2 id=\"" + hid + "\">" + title + "</h2><div>" + body + "</div><div class=\"row\"></div></div>";
    const from = document.activeElement;
    const close = () => {
        veil.remove();
        document.removeEventListener("keydown", keys);
        if (from && from.focus) from.focus();
    };
    buttons.forEach(b => {
        const el = document.createElement(b.href ? "a" : "button");
        if (b.href) el.href = b.href; else el.type = "button";
        el.className = "push" + (b.cls ? " " + b.cls : "");
        if (b.id) el.id = b.id;
        el.innerHTML = b.label;
        el.addEventListener("click", ev => {
            beep("tap");
            if (b.act && b.act(ev) === false) return;
            if (!b.href) close();
        });
        $(".row", veil).appendChild(el);
    });
    function keys(e) {
        if (e.key === "Escape" && !locked) return close();
        if (e.key !== "Tab") return;
        const f = $$("button, a[href], input, select", veil);
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
    document.addEventListener("keydown", keys);
    document.body.appendChild(veil);
    const first = $("input", veil) || $(".row .push", veil);
    if (first) first.focus();
    return { close, veil };
}

/* ---------- soal pilihan ganda (level: boleh coba lagi) ---------- */

function mcq(box, q, opt = {}) {
    let order = q.opsi.map((_, i) => i);
    if (!q.fixed) order = shuffle(order);
    const el = document.createElement("div");
    el.className = "qbox";
    el.innerHTML = "<p class=\"qtext\">" + (opt.num ? "<span class=\"qnum\">" + opt.num + "</span>" : "") + q.q + "</p><div class=\"opts\" role=\"group\" aria-label=\"Pilihan jawaban\">" +
        order.map((j, k) => "<button type=\"button\" class=\"opt\" data-pick=\"" + j + "\"><span class=\"key\">" + "ABCDE"[k] + "</span><span>" + q.opsi[j] + "</span></button>").join("") +
        "</div><div class=\"note\" aria-live=\"polite\"></div>";
    const out = $(".note", el);
    let solved = false;
    $$(".opt", el).forEach(b => b.addEventListener("click", () => {
        if (solved) return;
        const j = Number(b.dataset.pick);
        if (j === q.benar) {
            solved = true;
            b.classList.add("is-right");
            $$(".opt", el).forEach(x => { x.disabled = true; });
            setNote(out, "ok", "<b class=\"ok-word\">Benar.</b> " + (q.jelas || ""));
            beep("ok");
            if (opt.onRight) opt.onRight();
        } else {
            b.classList.add("is-wrong");
            b.disabled = true;
            setNote(out, "bad", "<b class=\"bad-word\">Belum.</b> " + ((q.alasan && q.alasan[j]) || q.petunjuk || "Coba baca lagi soalnya."));
            beep("bad");
            wiggle(el);
            if (opt.onWrong) opt.onWrong();
        }
    }));
    box.appendChild(el);
    return el;
}

function mcqList(box, list, opt) {
    let left = list.length;
    list.forEach((q, i) => mcq(box, q, {
        num: i + 1,
        onWrong: opt.onWrong,
        onRight: () => { if (--left === 0 && opt.onAll) opt.onAll(); }
    }));
}

/* ---------- isian singkat ---------- */

function shortAns(box, q, opt = {}) {
    const el = document.createElement("div");
    el.className = "qbox";
    const id = "ans-" + Math.random().toString(36).slice(2, 8);
    el.innerHTML = "<p class=\"qtext\"><label for=\"" + id + "\">" + (opt.num ? "<span class=\"qnum\">" + opt.num + "</span>" : "") + q.q + "</label></p>" +
        "<div class=\"ans-row\"><input type=\"text\" id=\"" + id + "\" autocomplete=\"off\" autocapitalize=\"off\" spellcheck=\"false\" placeholder=\"" + esc(q.ph || "jawaban") + "\">" +
        "<button type=\"button\" class=\"push is-small\">Cek</button></div><div class=\"note\" aria-live=\"polite\"></div>";
    const inp = $("input", el);
    const btn = $("button", el);
    const out = $(".note", el);
    let solved = false;
    const check = () => {
        if (solved) return;
        if (!inp.value.trim()) return setNote(out, "info", "Isi dulu jawabannya.");
        if (accept(inp.value, q.terima)) {
            solved = true;
            inp.readOnly = true;
            btn.disabled = true;
            inp.classList.remove("wrong");
            inp.classList.add("right");
            setNote(out, "ok", "<b class=\"ok-word\">Benar.</b> " + (q.jelas || ""));
            beep("ok");
            if (opt.onRight) opt.onRight();
        } else {
            inp.classList.add("wrong");
            setNote(out, "bad", "<b class=\"bad-word\">Belum.</b> " + (q.petunjuk || "Cek lagi ejaannya."));
            beep("bad");
            wiggle(inp);
            if (opt.onWrong) opt.onWrong();
        }
    };
    btn.addEventListener("click", check);
    inp.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); check(); } });
    box.appendChild(el);
    return el;
}

/* ---------- seret & taruh ----------
   bisa 3 cara: seret pointer, ketuk kartu lalu ketuk kotak, atau keyboard (Enter di kartu, Enter di judul kotak) */

function dragDrop(cfg) {
    const w = cfg.box;
    if (cfg.slots) w.classList.add("slots");
    const items = cfg.keepOrder ? cfg.items : shuffle(cfg.items);
    w.innerHTML = "<p class=\"vh\">Pilih kartu dengan Enter, lalu pilih kotak tujuan dengan Enter.</p>" +
        "<div class=\"tray\" data-zone-id=\"tray\" role=\"group\" aria-label=\"Kartu belum ditaruh\">" +
        items.map(it => "<button type=\"button\" class=\"piece\" data-piece-id=\"" + it.id + "\" aria-pressed=\"false\">" + it.html + "</button>").join("") +
        "</div><div class=\"zones\">" +
        cfg.zones.map(z => "<div class=\"zone " + (z.cls || "") + "\" data-zone-id=\"" + z.id + "\"><button type=\"button\" class=\"zone-head\">" + z.title + (z.sub ? "<small>" + z.sub + "</small>" : "") + "</button><div class=\"zone-body\"></div></div>").join("") +
        "</div>";
    const tray = $(".tray", w);
    let picked = null;
    let left = cfg.items.length;
    let drag = null;
    let skipClick = false;

    const say = (kind, html) => { if (cfg.say) cfg.say(kind, html); };

    function pick(p) {
        if (picked) picked.setAttribute("aria-pressed", "false");
        picked = p && p !== picked ? p : null;
        if (!picked) return;
        picked.setAttribute("aria-pressed", "true");
        beep("tap");
        say("info", "<b>" + esc(picked.textContent.replace(/\s+/g, " ").trim()) + "</b> dipegang. Ketuk kotak tujuannya.");
    }

    function drop(p, zoneId) {
        pick(null);
        if (!p || p.disabled || zoneId === "tray") return;
        const res = cfg.check(p.dataset.pieceId, zoneId);
        if (!res.ok) {
            beep("bad");
            wiggle(p);
            say("bad", res.msg);
            return;
        }
        $(".zone[data-zone-id=\"" + zoneId + "\"] .zone-body", w).appendChild(p);
        p.classList.add("is-set");
        p.disabled = true;
        p.removeAttribute("aria-pressed");
        wiggle(p, "bump");
        beep("ok");
        say("ok", res.msg);
        left--;
        if (left === 0) {
            tray.classList.add("is-empty");
            if (cfg.done) cfg.done();
        }
    }

    function zoneAt(x, y) {
        const hit = document.elementFromPoint(x, y);
        const z = hit && hit.closest ? hit.closest(".zone") : null;
        return z && w.contains(z) ? z : null;
    }
    const unhover = () => $$(".zone.is-hover", w).forEach(z => z.classList.remove("is-hover"));

    w.addEventListener("pointerdown", e => {
        const p = e.target.closest(".piece");
        if (!p || p.disabled || e.button > 0) return;
        const r = p.getBoundingClientRect();
        drag = { p, id: e.pointerId, x: e.clientX, y: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, on: false, ghost: null };
        try { p.setPointerCapture(e.pointerId); } catch (er) {}
    });
    w.addEventListener("pointermove", e => {
        if (!drag || e.pointerId !== drag.id) return;
        if (!drag.on) {
            if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) < 8) return;
            drag.on = true;
            drag.ghost = drag.p.cloneNode(true);
            drag.ghost.classList.add("piece-ghost");
            drag.ghost.style.width = drag.p.offsetWidth + "px";
            document.body.appendChild(drag.ghost);
            drag.p.classList.add("is-lifted");
        }
        e.preventDefault();
        drag.ghost.style.left = e.clientX - drag.dx + "px";
        drag.ghost.style.top = e.clientY - drag.dy + "px";
        unhover();
        const z = zoneAt(e.clientX, e.clientY);
        if (z) z.classList.add("is-hover");
    });
    const release = (e, cancel) => {
        if (!drag || e.pointerId !== drag.id) return;
        const d = drag;
        drag = null;
        if (!d.on) return;
        skipClick = true;
        setTimeout(() => { skipClick = false; }, 60);
        d.ghost.remove();
        d.p.classList.remove("is-lifted");
        unhover();
        if (cancel) return;
        const z = zoneAt(e.clientX, e.clientY);
        if (z) drop(d.p, z.dataset.zoneId);
    };
    w.addEventListener("pointerup", e => release(e, false));
    w.addEventListener("pointercancel", e => release(e, true));
    w.addEventListener("click", e => {
        if (skipClick) { skipClick = false; return; }
        const p = e.target.closest(".piece");
        if (p) { if (!p.disabled) pick(p); return; }
        const z = e.target.closest(".zone");
        if (!z) return;
        if (picked) drop(picked, z.dataset.zoneId);
        else if (e.target.closest(".zone-head")) say("info", "Pilih kartunya dulu dari baki.");
    });
    w.addEventListener("keydown", e => { if (e.key === "Escape") pick(null); });
}

/* ---------- SVG: perangkat & paket kotak ---------- */

const SVGNS = "http://www.w3.org/2000/svg";

function svgNode(tag, attrs, parent) {
    const el = document.createElementNS(SVGNS, tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    if (parent) parent.appendChild(el);
    return el;
}

// gambar geometris sederhana, titik tengah 0,0
function shape(kind) {
    const s = "fill=\"#fff\" stroke=\"#000\" stroke-width=\"3\"";
    switch (kind) {
        case "pc": return "<rect x=\"-19\" y=\"-17\" width=\"38\" height=\"26\" " + s + "/><rect x=\"-13\" y=\"-11\" width=\"26\" height=\"14\" fill=\"#1d5fd1\"/><rect x=\"-10\" y=\"10\" width=\"20\" height=\"6\" fill=\"#000\"/>";
        case "laptop": return "<rect x=\"-16\" y=\"-16\" width=\"32\" height=\"22\" " + s + "/><rect x=\"-11\" y=\"-11\" width=\"22\" height=\"12\" fill=\"#1d8a3a\"/><rect x=\"-24\" y=\"8\" width=\"48\" height=\"7\" fill=\"#000\"/>";
        case "sw": return "<rect x=\"-34\" y=\"-12\" width=\"68\" height=\"24\" fill=\"#000\"/>" + [-26, -15, -4, 7, 18].map(x => "<rect x=\"" + x + "\" y=\"-5\" width=\"8\" height=\"9\" fill=\"#ffd23f\"/>").join("");
        case "router": return "<rect x=\"-28\" y=\"-10\" width=\"56\" height=\"24\" fill=\"#d62828\" stroke=\"#000\" stroke-width=\"3\"/><rect x=\"-20\" y=\"-26\" width=\"4\" height=\"16\" fill=\"#000\"/><rect x=\"16\" y=\"-26\" width=\"4\" height=\"16\" fill=\"#000\"/><rect x=\"-16\" y=\"-2\" width=\"8\" height=\"8\" fill=\"#ffd23f\"/><rect x=\"-4\" y=\"-2\" width=\"8\" height=\"8\" fill=\"#fff\"/>";
        case "printer": return "<rect x=\"-11\" y=\"-19\" width=\"22\" height=\"10\" " + s + "/><rect x=\"-20\" y=\"-9\" width=\"40\" height=\"18\" fill=\"#000\"/><rect x=\"-11\" y=\"5\" width=\"22\" height=\"12\" " + s + "/>";
        case "ap": return "<rect x=\"-16\" y=\"2\" width=\"32\" height=\"12\" fill=\"#000\"/><path d=\"M-14 -4h28M-9 -11h18M-4 -18h8\" stroke=\"#000\" stroke-width=\"3\"/>";
        case "server": return "<rect x=\"-15\" y=\"-20\" width=\"30\" height=\"38\" fill=\"#000\"/><rect x=\"-10\" y=\"-14\" width=\"20\" height=\"5\" fill=\"#ffd23f\"/><rect x=\"-10\" y=\"-4\" width=\"20\" height=\"5\" fill=\"#fff\"/><rect x=\"-10\" y=\"6\" width=\"20\" height=\"5\" fill=\"#fff\"/>";
        case "net": return "<rect x=\"-26\" y=\"-16\" width=\"52\" height=\"30\" fill=\"#1d5fd1\" stroke=\"#000\" stroke-width=\"3\"/><text x=\"0\" y=\"5\" font-size=\"13\" font-weight=\"800\" text-anchor=\"middle\" fill=\"#fff\">WWW</text>";
        default: return "<rect x=\"-14\" y=\"-14\" width=\"28\" height=\"28\" " + s + "/>";
    }
}

function devSvg(o) {
    const w = o.w || 92;
    const h = o.h || 74;
    const fs = o.fs || 12;
    return "<g class=\"dev\" data-dev-id=\"" + o.id + "\" transform=\"translate(" + o.x + " " + o.y + ")\" tabindex=\"0\" role=\"button\" aria-label=\"" + esc(o.aria || o.label) + "\">" +
        "<rect class=\"frame\" x=\"" + -w / 2 + "\" y=\"" + -h / 2 + "\" width=\"" + w + "\" height=\"" + h + "\"/>" +
        "<g transform=\"translate(0 -8)\">" + shape(o.kind) + "</g>" +
        "<text y=\"" + (h / 2 - 7) + "\" font-size=\"" + fs + "\" font-weight=\"700\" text-anchor=\"middle\">" + esc(o.label) + "</text>" +
        (o.sub ? "<text y=\"" + (h / 2 + 4 + fs) + "\" font-size=\"" + (fs - 1) + "\" text-anchor=\"middle\">" + esc(o.sub) + "</text>" : "") + "</g>";
}

// paket berbentuk kotak yang meluncur
function packet(svg, color = "#ffd23f") {
    const g = svgNode("g", { class: "pkt", visibility: "hidden" }, svg);
    const box = svgNode("rect", { x: -10, y: -10, width: 20, height: 20, fill: color }, g);
    const txt = svgNode("text", { y: -16, "text-anchor": "middle" }, g);
    const pos = { x: 0, y: 0 };
    const put = (x, y) => { pos.x = x; pos.y = y; g.setAttribute("transform", "translate(" + x + " " + y + ")"); };
    return {
        g,
        at(x, y) { put(x, y); g.setAttribute("visibility", "visible"); svg.appendChild(g); return this; },
        label(t, c) { txt.textContent = t || ""; if (c) box.setAttribute("fill", c); return this; },
        hide() { g.setAttribute("visibility", "hidden"); },
        slide(x, y, ms = 600) {
            ms = moving() ? ms : 40;
            const x0 = pos.x;
            const y0 = pos.y;
            let t0 = null;
            return new Promise(done => {
                const step = ts => {
                    if (t0 === null) t0 = ts;
                    const k = Math.min(1, (ts - t0) / ms);
                    const e = 1 - Math.pow(1 - k, 3);
                    put(x0 + (x - x0) * e, y0 + (y - y0) * e);
                    if (k < 1) requestAnimationFrame(step); else done();
                };
                requestAnimationFrame(step);
            });
        }
    };
}

function enterClicks(svg, onHit) {
    svg.addEventListener("keydown", e => {
        const t = e.target.closest && e.target.closest("[role=\"button\"]");
        if (t && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            onHit(t);
        }
    });
}

/* ---------- kerangka level ----------
   bintang: mulai 3, -1 kalau salah >= 3, -1 lagi kalau salah >= 6, -1 kalau pakai bantuan (min 1)
   skor: 100 - 5/salah - 10/bantuan - penalti waktu (maks 10), paling kecil 40 */

function startLevel(cfg) {
    const info = LEVELS[cfg.no - 1];
    const st = { miss: 0, hints: 0, t0: 0, done: {}, running: false, timer: null };
    const steps = {};
    cfg.steps.forEach(id => { steps[id] = $("[data-step=\"" + id + "\"]"); });
    const secs = () => (st.t0 ? (Date.now() - st.t0) / 1000 : 0);
    const current = () => cfg.steps.find(id => !st.done[id]) || null;

    function lockSteps() {
        const now = current();
        let past = false;
        cfg.steps.forEach(id => {
            const sec = steps[id];
            const locked = past && !st.done[id];
            sec.classList.toggle("is-locked", locked);
            sec.toggleAttribute("inert", locked);
            if (id === now) past = true;
        });
    }

    const kit = {
        state: st,
        miss() {
            st.miss++;
            $("#miss-count").textContent = st.miss;
        },
        stepDone(id) {
            if (st.done[id]) return;
            st.done[id] = true;
            steps[id].classList.add("is-done");
            lockSteps();
            const nxt = current();
            if (!nxt) return setTimeout(finish, 900);
            setTimeout(() => {
                const h = $("h2", steps[nxt]);
                h.setAttribute("tabindex", "-1");
                h.focus({ preventScroll: true });
                steps[nxt].scrollIntoView({ behavior: moving() ? "smooth" : "auto", block: "start" });
            }, 700);
        }
    };

    function finish() {
        clearInterval(st.timer);
        st.running = false;
        const time = Math.round(secs());
        let stars = 3;
        if (st.miss >= 3) stars--;
        if (st.miss >= 6) stars--;
        if (st.hints > 0) stars--;
        stars = Math.max(1, stars);
        const late = Math.max(0, time - cfg.target);
        const score = Math.max(40, 100 - st.miss * 5 - st.hints * 10 - Math.min(10, Math.floor(late / 15)));
        const old = load().lvl[cfg.no];
        const best = !old || score > (old.score || 0);
        edit(d => {
            const o = d.lvl[cfg.no] || {};
            d.lvl[cfg.no] = {
                done: true,
                stars: Math.max(o.stars || 0, stars),
                score: Math.max(o.score || 0, score),
                miss: best ? st.miss : o.miss,
                hints: best ? st.hints : o.hints,
                time: best ? time : o.time,
                plays: (o.plays || 0) + 1
            };
        });
        beep("win");
        const nxt = LEVELS[cfg.no];
        const btns = [
            { label: "Ulang", cls: "is-plain", id: "m-retry", act: () => location.reload() },
            { label: "Peta", cls: "is-plain", id: "m-map", href: ROOT + "page/map.html" },
            nxt ? { label: "Level " + nxt.no + " &gt;", id: "m-next", href: ROOT + nxt.file } : { label: "Kuis akhir &gt;", id: "m-next", href: ROOT + "page/quiz.html" }
        ];
        modal({
            title: "Level " + cfg.no + " beres!",
            locked: true,
            body: "<p style=\"text-align:center\">" + starsHtml(stars, true) + "</p>" +
                "<p style=\"text-align:center;font:400 1.6rem var(--head)\">SKOR " + score + (best && old ? " <span class=\"vlan-chip v30\">rekor</span>" : "") + "</p>" +
                "<table class=\"grid-tbl\"><tr><td>Salah</td><td>" + st.miss + "</td></tr><tr><td>Bantuan</td><td>" + st.hints + "</td></tr><tr><td>Waktu</td><td>" + mmss(time) + " (target " + mmss(cfg.target) + ")</td></tr></table>" +
                "<p class=\"dim\" style=\"margin-top:10px\">" + (stars === 3 ? "Full bintang, mantap." : "Ulang lagi kalau mau 3 bintang: salah lebih sedikit, tanpa bantuan.") + "</p>",
            buttons: btns
        });
    }

    // tombol bantuan
    const hb = $("#hint-btn");
    hb.innerHTML = ICON.hint + " Bantuan";
    hb.addEventListener("click", () => {
        const id = current();
        if (!id || !st.running) return;
        let text = cfg.hints[id];
        if (typeof text === "function") text = text();
        const show = () => {
            st.hints++;
            beep("hint");
            modal({ title: "Petunjuk", body: "<p>" + text + "</p>", buttons: [{ label: "Oke", id: "m-ok" }] });
        };
        if (st.hints > 0) return show();
        modal({
            title: "Pakai bantuan?",
            body: "<p>Bintang maksimal level ini turun 1 dan skor -10.</p>",
            buttons: [{ label: "Gak jadi", cls: "is-plain" }, { label: "Ya, kasih tau", id: "m-yes", act: () => { setTimeout(show, 0); } }]
        });
    });

    // layar tujuan / kunci
    const main = $("main");
    const cover = document.createElement("div");
    cover.className = "veil";
    cover.id = "goal-screen";
    main.setAttribute("inert", "");
    if (!isOpen(cfg.no)) {
        const prev = LEVELS[cfg.no - 2];
        cover.innerHTML = "<div class=\"box\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"lock-t\"><span class=\"tag-strip\">Level " + cfg.no + "</span>" +
            "<h2 id=\"lock-t\">Masih terkunci</h2><p>Beresin dulu <b>Level " + prev.no + ": " + prev.name + "</b>.</p>" +
            "<div class=\"row\"><a class=\"push\" href=\"" + ROOT + "page/map.html\">Ke peta level</a></div></div>";
        document.body.appendChild(cover);
        return kit;
    }
    const rec = load().lvl[cfg.no];
    cover.innerHTML = "<div class=\"box\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"goal-t\">" +
        "<span class=\"tag-strip\">Level " + cfg.no + " / " + (info.kind === "baru" ? "game baru" : "adaptasi " + info.from) + "</span>" +
        "<h2 id=\"goal-t\">" + info.name + "</h2><p><b>Target:</b></p><ul>" + cfg.goals.map(g => "<li>" + g + "</li>").join("") + "</ul>" +
        "<p class=\"dim\">Waktu target " + mmss(cfg.target) + ". Bintang dari jumlah salah &amp; bantuan." +
        (rec ? " Rekor kamu: skor " + rec.score + ", " + rec.stars + " bintang." : "") + "</p>" +
        "<div class=\"row\"><a class=\"push is-plain\" href=\"" + ROOT + "page/map.html\">Balik</a><button type=\"button\" class=\"push\" id=\"go-level\">Mulai</button></div></div>";
    document.body.appendChild(cover);
    $("#go-level").focus();
    $("#go-level").addEventListener("click", () => {
        beep("tap");
        cover.hidden = true;
        main.removeAttribute("inert");
        st.t0 = Date.now();
        st.running = true;
        st.timer = setInterval(() => { $("#clock").textContent = mmss(secs()); }, 1000);
        lockSteps();
        const h1 = $("h1", main);
        h1.setAttribute("tabindex", "-1");
        h1.focus();
    });
    lockSteps();
    return kit;
}

// ulang gambar SVG saat lebar layar berubah (bukan saat cuma tinggi berubah di HP)
function onWidthChange(fn) {
    let t = null;
    let lastW = innerWidth;
    addEventListener("resize", () => {
        clearTimeout(t);
        t = setTimeout(() => {
            if (innerWidth === lastW) return;
            lastW = innerWidth;
            fn();
        }, 200);
    });
}

document.addEventListener("DOMContentLoaded", () => {
    document.documentElement.classList.toggle("calm", !moving());
    wireTopbar();
});
