"use strict";

// level 1: broadcast sebelum/sesudah VLAN, frame bertag lewat trunk, soal konsep

const L1_DEVS = [
    { id: "g1", label: "Guru 1", kind: "pc", vlan: 10 },
    { id: "g2", label: "Guru 2", kind: "pc", vlan: 10 },
    { id: "pr", label: "Printer", kind: "printer", vlan: 10 },
    { id: "s1", label: "Siswa 1", kind: "pc", vlan: 20 },
    { id: "s2", label: "Siswa 2", kind: "pc", vlan: 20 },
    { id: "tm", label: "Tamu", kind: "laptop", vlan: 30 }
];
const L1_COLOR = { 10: "#1d5fd1", 20: "#d62828", 30: "#1d8a3a" };

// tiap ronde: mode, pengirim, siapa yang bener nerima
const L1_ROUNDS = [
    { vlan: true, from: "s1", got: ["s2"] },
    { vlan: true, from: "pr", got: ["g1", "g2"] },
    { vlan: false, from: "tm", got: ["g1", "g2", "pr", "s1", "s2"] },
    { vlan: true, from: "tm", got: [] }
];

const TAG_OPTS = ["Tanpa tag", "Bertag VLAN 10", "Bertag VLAN 20", "Bertag VLAN 30"];
const L1_TAG_Q = [
    { q: "Frame dari Siswa A ke SW1 (port access ether3) dikirim&hellip;", opsi: TAG_OPTS, benar: 0, fixed: true,
        jelas: "PC gak kenal tag. SW1 yang masukin frame ke VLAN 20 karena PVID ether3 = 20.",
        alasan: { 1: "PC gak pernah ngasih tag sendiri.", 2: "Tag baru ditambah switch waktu frame mau masuk trunk, bukan sama PC.", 3: "Siswa A bukan VLAN 30, dan PC gak ngasih tag." } },
    { q: "Waktu lewat trunk SW1 &gt; SW2, frame itu&hellip;", opsi: TAG_OPTS, benar: 2, fixed: true,
        jelas: "Di trunk tiap frame bawa tag 802.1Q biar SW2 tahu VLAN-nya.",
        alasan: { 0: "Tanpa tag, SW2 gak bisa bedain frame guru & siswa di kabel yang sama.", 1: "Siswa A anggota VLAN 20, bukan 10.", 3: "Siswa A anggota VLAN 20, bukan 30." } },
    { q: "Waktu keluar dari SW2 ke Siswa B, frame itu&hellip;", opsi: TAG_OPTS, benar: 0, fixed: true,
        jelas: "Port access melepas tag sebelum frame sampai PC.", petunjuk: "PC gak kenal tag, jadi port access selalu kirim frame tanpa tag." },
    { q: "Port SW2 mana yang boleh ngeluarin frame dari Siswa A?", opsi: ["Port Guru B (access 10)", "Port Siswa B (access 20)", "Port Tamu B (access 30)", "Ketiganya"], benar: 1,
        jelas: "Frame VLAN 20 cuma keluar di port anggota VLAN 20.", petunjuk: "Frame bertag 20 cuma boleh keluar di port yang VLAN-nya sama." },
    { q: "Guru A kirim data ke Guru B. Di kabel trunk, frame itu&hellip;", opsi: TAG_OPTS, benar: 1, fixed: true,
        jelas: "PVID ether2 = 10, jadi SW1 ngasih tag 10 di trunk.", petunjuk: "Lihat PVID port Guru A, atau putar animasi Guru A &gt; Guru B." },
    { q: "Gimana SW1 tahu frame Siswa A itu VLAN 20, padahal PC gak ngasih tag?", opsi: ["Dari PVID port ether3 = 20", "Dari MAC Siswa A", "Dari tag buatan PC", "Dari panjang kabel trunk"], benar: 0,
        jelas: "PVID = VLAN yang dikasih ke frame tanpa tag yang masuk port.", petunjuk: "Frame tanpa tag yang masuk port dikasih VLAN sesuai setelan port itu." }
];
const L1_CONCEPT_Q = [
    { q: "VLAN ID yang bisa dipakai ada di rentang&hellip;", opsi: ["1&ndash;4094", "0&ndash;255", "1&ndash;100", "1&ndash;65535"], benar: 0,
        jelas: "VLAN ID 12 bit (0&ndash;4095); 0 dan 4095 dicadangkan, jadi 1&ndash;4094.", petunjuk: "VLAN ID panjangnya 12 bit." },
    { q: "Besar tag 802.1Q yang disisipkan ke frame Ethernet adalah&hellip;", opsi: ["4 byte", "1 bit", "64 byte", "1 KB"], benar: 0,
        jelas: "Tag 802.1Q = 4 byte (32 bit), 12 bit di antaranya VLAN ID.", petunjuk: "Lihat tab Frame bertag di Materi." },
    { q: "Di analogi gedung bertingkat, port trunk itu ibarat&hellip;", opsi: ["Lift yang melayani semua lantai", "Lantai gedung", "Resepsionis", "Pintu ke satu ruangan"], benar: 0,
        jelas: "Lantai = VLAN, lift = trunk, resepsionis = router.",
        alasan: { 1: "Lantai itu VLAN.", 2: "Resepsionis itu router yang nganter antar-lantai.", 3: "Pintu ke satu ruangan lebih mirip port access." } }
];
window.LVL_DATA = { rounds: L1_ROUNDS, tagQ: L1_TAG_Q, conceptQ: L1_CONCEPT_Q };

const l1Dev = id => L1_DEVS.find(d => d.id === id);
const l1Node = (svg, id) => $("[data-dev-id=\"" + id + "\"]", svg);

document.addEventListener("DOMContentLoaded", () => {
    const lv = startLevel({
        no: 1,
        target: 300,
        steps: ["a", "b", "c"],
        goals: [
            "Buktiin VLAN mecah satu switch jadi beberapa broadcast domain.",
            "Tentuin frame bertag atau nggak di port access &amp; trunk.",
            "Ingat istilah kunci: VLAN ID, tag 802.1Q, analogi gedung."
        ],
        hints: {
            a: "Pilih mode sesuai soal, terus klik PC pengirim. Pakai VLAN: broadcast cuma nyampe ke yang warnanya sama. Tanpa VLAN: semua nerima. Kalau gak ada yang satu VLAN, pilih \"Gak ada\".",
            b: "PC gak pernah ngasih tag. Switch nambah tag waktu frame masuk trunk (sesuai PVID port asal), terus lepas lagi di port access tujuan.",
            c: "Tag 802.1Q = 4 byte, VLAN ID 12 bit (0 &amp; 4095 dicadangkan). Lantai = VLAN, lift = trunk, resepsionis = router."
        }
    });

    /* ----- A: broadcast ----- */
    const svg = $("#l1-svg");
    let vlanMode = false;
    let busy = false;
    let lay = null;

    function layout() {
        if (svg.parentNode.clientWidth < 560) {
            return { vb: "0 0 380 380", sw: [190, 190], pos: [[65, 70], [190, 70], [315, 70], [65, 310], [190, 310], [315, 310]] };
        }
        return { vb: "0 0 720 320", sw: [360, 60], pos: [[65, 240], [183, 240], [301, 240], [419, 240], [537, 240], [655, 240]] };
    }

    function draw() {
        lay = layout();
        svg.setAttribute("viewBox", lay.vb);
        let h = "";
        L1_DEVS.forEach((d, i) => {
            h += "<path class=\"wire" + (vlanMode ? " v" + d.vlan : "") + "\" d=\"M" + lay.sw.join(" ") + " L" + lay.pos[i].join(" ") + "\"/>";
        });
        h += devSvg({ id: "sw", kind: "sw", x: lay.sw[0], y: lay.sw[1], label: "Switch lab", w: 110, h: 66 });
        L1_DEVS.forEach((d, i) => {
            h += devSvg({ id: d.id, kind: d.kind, x: lay.pos[i][0], y: lay.pos[i][1], label: d.label, sub: vlanMode ? "VLAN " + d.vlan : "satu jaringan", w: 96, h: 70,
                aria: d.label + (vlanMode ? ", VLAN " + d.vlan : "") + ". Klik buat kirim broadcast." });
        });
        svg.innerHTML = h;
        if (vlanMode) L1_DEVS.forEach(d => { $(".frame", l1Node(svg, d.id)).style.stroke = L1_COLOR[d.vlan]; });
    }

    function setMode(v) {
        if (busy) return;
        vlanMode = v;
        $("#l1-flat").setAttribute("aria-pressed", String(!v));
        $("#l1-vlan").setAttribute("aria-pressed", String(v));
        $("#l1-info").textContent = v ? "Pakai VLAN: guru & printer VLAN 10, siswa VLAN 20, tamu VLAN 30." : "Tanpa VLAN: semua satu broadcast domain.";
        beep("tap");
        draw();
    }

    const receivers = (from, v) => L1_DEVS.filter(d => d.id !== from && (!v || d.vlan === l1Dev(from).vlan)).map(d => d.id);

    async function sendBc(from) {
        if (busy) return;
        busy = true;
        const src = l1Dev(from);
        const color = vlanMode ? L1_COLOR[src.vlan] : "#ffd23f";
        const at = lay.pos[L1_DEVS.indexOf(src)];
        wiggle(l1Node(svg, from), "me");
        beep("pkt");
        const pk = packet(svg, color).label("broadcast").at(at[0], at[1]);
        await pk.slide(lay.sw[0], lay.sw[1], 500);
        pk.g.remove();
        const got = receivers(from, vlanMode);
        await Promise.all(got.map(async id => {
            const to = lay.pos[L1_DEVS.indexOf(l1Dev(id))];
            const p2 = packet(svg, color).at(lay.sw[0], lay.sw[1]);
            await p2.slide(to[0], to[1], 520);
            p2.g.remove();
            wiggle(l1Node(svg, id), "got");
        }));
        busy = false;
        $("#l1-info").textContent = "Broadcast " + src.label + " diterima: " + (got.length ? got.map(id => l1Dev(id).label).join(", ") : "gak ada") + ".";
    }

    function devHit(el) {
        const id = el.dataset.devId;
        if (id !== "sw") return sendBc(id);
        wiggle(el, "flash");
        beep("tap");
        $("#l1-info").textContent = "Switch nerusin broadcast ke semua port yang VLAN-nya sama dengan port asal.";
    }

    $("#l1-flat").addEventListener("click", () => setMode(false));
    $("#l1-vlan").addEventListener("click", () => setMode(true));
    svg.addEventListener("click", e => { const d = e.target.closest(".dev"); if (d) devHit(d); });
    enterClicks(svg, devHit);

    /* ronde tebak penerima */
    let round = 0;
    const box = $("#l1-round");

    function showRound() {
        const r = L1_ROUNDS[round];
        const src = l1Dev(r.from);
        box.innerHTML = "<p class=\"qtext\"><span class=\"qnum\">" + (round + 1) + "/" + L1_ROUNDS.length + "</span>Mode <b>" + (r.vlan ? "PAKAI VLAN" : "TANPA VLAN") + "</b>. " +
            src.label + (r.vlan ? " (VLAN " + src.vlan + ")" : "") + " kirim broadcast. Siapa aja yang nerima?</p>" +
            "<div class=\"toggles\" role=\"group\" aria-label=\"Pilih penerima\">" +
            L1_DEVS.filter(d => d.id !== r.from).map(d => "<button type=\"button\" class=\"tgl\" data-pick-id=\"" + d.id + "\" aria-pressed=\"false\">" + d.label + "</button>").join("") +
            "<button type=\"button\" class=\"tgl\" data-pick-id=\"none\" aria-pressed=\"false\">Gak ada</button></div>" +
            "<div class=\"row\"><button type=\"button\" class=\"push is-small\" id=\"l1-check\">Cek</button></div><div class=\"note\" id=\"l1-note\" aria-live=\"polite\"></div>";
        $$("[data-pick-id]", box).forEach(b => b.addEventListener("click", () => togglePick(b)));
        $("#l1-check").addEventListener("click", checkRound);
    }

    function togglePick(b) {
        const on = b.getAttribute("aria-pressed") !== "true";
        if (b.dataset.pickId === "none" && on) $$("[data-pick-id]", box).forEach(x => x.setAttribute("aria-pressed", "false"));
        else if (on) $("[data-pick-id=\"none\"]", box).setAttribute("aria-pressed", "false");
        b.setAttribute("aria-pressed", String(on));
        beep("tap");
    }

    function roundWhy(r, src, extra, missing) {
        const why = [];
        extra.forEach(id => { const d = l1Dev(id); why.push("<b>" + d.label + "</b> gak nerima: dia VLAN " + d.vlan + ", pengirim VLAN " + src.vlan + "."); });
        missing.forEach(id => {
            const d = l1Dev(id);
            why.push("<b>" + d.label + "</b> ikut nerima: " + (r.vlan ? "satu VLAN sama pengirim (VLAN " + d.vlan + ")." : "tanpa VLAN semua satu broadcast domain."));
        });
        return why.join(" ");
    }

    function roundOkText(r, src) {
        if (!r.vlan) return "Tanpa VLAN semua port satu broadcast domain, jadi semua nerima broadcast tamu. Bahaya buat data guru!";
        if (r.got.length) return "Broadcast cuma nyampe ke anggota VLAN " + src.vlan + ". VLAN lain beda broadcast domain.";
        return "Gak ada perangkat lain di VLAN " + src.vlan + ", jadi broadcast tamu gak nyampe ke mana-mana. Begini cara VLAN ngisolasi WiFi tamu.";
    }

    function checkRound() {
        const r = L1_ROUNDS[round];
        const src = l1Dev(r.from);
        const picks = $$("[data-pick-id][aria-pressed=\"true\"]", box).map(b => b.dataset.pickId);
        if (!picks.length) return setNote($("#l1-note"), "info", "Pilih minimal satu (atau \"Gak ada\").");
        const chosen = picks.filter(x => x !== "none");
        const extra = chosen.filter(x => !r.got.includes(x));
        const missing = r.got.filter(x => !chosen.includes(x));
        if (extra.length || missing.length) {
            lv.miss();
            beep("bad");
            wiggle(box);
            return setNote($("#l1-note"), "bad", "<b class=\"bad-word\">Belum.</b> " + roundWhy(r, src, extra, missing) + " Coba buktiin pakai animasi di atas.");
        }
        beep("ok");
        setNote($("#l1-note"), "ok", "<b class=\"ok-word\">Benar!</b> " + roundOkText(r, src));
        $$("button", box).forEach(b => { b.disabled = true; });
        const next = document.createElement("button");
        next.type = "button";
        next.className = "push is-small";
        next.id = "l1-next";
        next.textContent = round + 1 < L1_ROUNDS.length ? "Ronde berikutnya" : "Lanjut ke B";
        next.addEventListener("click", () => {
            round++;
            if (round < L1_ROUNDS.length) {
                showRound();
                $(".tgl", box).focus();
            } else {
                next.remove();
                lv.stepDone("a");
            }
        });
        $(".row", box).appendChild(next);
    }

    /* ----- B: frame bertag lewat trunk ----- */
    const tsvg = $("#l1-tag-svg");
    let tlay = null;
    let tbusy = false;
    const TNODES = [
        { id: "sw1", kind: "sw", label: "SW1 lantai 1" }, { id: "sw2", kind: "sw", label: "SW2 lantai 2" },
        { id: "ga", kind: "pc", label: "Guru A", sub: "ether2 PVID 10" }, { id: "sa", kind: "pc", label: "Siswa A", sub: "ether3 PVID 20" },
        { id: "gb", kind: "pc", label: "Guru B", sub: "access 10" }, { id: "sb", kind: "pc", label: "Siswa B", sub: "access 20" },
        { id: "tb", kind: "laptop", label: "Tamu B", sub: "access 30" }
    ];

    function tagLayout() {
        if (tsvg.parentNode.clientWidth < 560) {
            return { vb: "0 0 380 420", p: { sw1: [95, 200], sw2: [285, 200], ga: [50, 60], sa: [150, 60], gb: [55, 345], sb: [190, 345], tb: [325, 345] } };
        }
        return { vb: "0 0 720 300", p: { sw1: [200, 70], sw2: [520, 70], ga: [110, 220], sa: [290, 220], gb: [430, 220], sb: [545, 220], tb: [660, 220] } };
    }

    function drawTag() {
        tlay = tagLayout();
        const p = tlay.p;
        tsvg.setAttribute("viewBox", tlay.vb);
        const line = (a, b, cls) => "<path class=\"wire " + cls + "\" d=\"M" + p[a].join(" ") + " L" + p[b].join(" ") + "\"/>";
        let h = line("sw1", "sw2", "trunk") + line("sw1", "ga", "v10") + line("sw1", "sa", "v20") + line("sw2", "gb", "v10") + line("sw2", "sb", "v20") + line("sw2", "tb", "v30");
        h += "<text x=\"" + (p.sw1[0] + p.sw2[0]) / 2 + "\" y=\"" + (p.sw1[1] - 14) + "\" text-anchor=\"middle\" font-size=\"13\" font-weight=\"700\">TRUNK ether4</text>";
        TNODES.forEach(n => {
            const big = n.kind === "sw";
            h += devSvg({ id: n.id, kind: n.kind, x: p[n.id][0], y: p[n.id][1], label: n.label, sub: n.sub, w: big ? 104 : 88, h: big ? 60 : 66 });
        });
        tsvg.innerHTML = h;
    }

    async function playTag(from, to, vlan) {
        if (tbusy) return;
        tbusy = true;
        const p = tlay.p;
        const pause = () => wait(moving() ? 500 : 0);
        const info = $("#l1-tag-info");
        const pk = packet(tsvg, "#fff").label("tanpa tag", "#fff").at(p[from][0], p[from][1]);
        wiggle(l1Node(tsvg, from), "me");
        beep("pkt");
        info.textContent = "PC kirim frame biasa (tanpa tag) ke SW1...";
        await pk.slide(p.sw1[0], p.sw1[1], 700);
        pk.label("tag " + vlan, L1_COLOR[vlan]);
        info.textContent = "SW1 ngasih tag " + vlan + " (sesuai PVID port asal) sebelum masuk trunk.";
        beep("pkt");
        await pause();
        await pk.slide(p.sw2[0], p.sw2[1], 900);
        pk.label("tanpa tag", "#fff");
        info.textContent = "SW2 baca tag " + vlan + ", lepas tag-nya, terus kirim cuma ke port VLAN " + vlan + ".";
        beep("pkt");
        await pause();
        await pk.slide(p[to][0], p[to][1], 700);
        pk.g.remove();
        tbusy = false;
        wiggle(l1Node(tsvg, to), "got");
        info.textContent = "Frame sampai tanpa tag. Port VLAN lain di SW2 gak dapet apa-apa.";
    }

    function tagHit(el) {
        const id = el.dataset.devId;
        if (id === "sa") return playTag("sa", "sb", 20);
        if (id === "ga") return playTag("ga", "gb", 10);
        wiggle(el, "flash");
        beep("tap");
    }

    $("#l1-play-s").addEventListener("click", () => playTag("sa", "sb", 20));
    $("#l1-play-g").addEventListener("click", () => playTag("ga", "gb", 10));
    tsvg.addEventListener("click", e => { const d = e.target.closest(".dev"); if (d) tagHit(d); });
    enterClicks(tsvg, tagHit);

    mcqList($("#l1-tag-q"), L1_TAG_Q, { onWrong: lv.miss, onAll: () => lv.stepDone("b") });
    mcqList($("#l1-concept-q"), L1_CONCEPT_Q, { onWrong: lv.miss, onAll: () => lv.stepDone("c") });

    draw();
    drawTag();
    showRound();
    onWidthChange(() => {
        if (busy || tbusy) return;
        draw();
        drawTag();
    });
});
