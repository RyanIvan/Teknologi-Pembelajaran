"use strict";

// level 4: cat port RJ45 sesuai VLAN perangkat, lalu tebak hasil ping

const L4_PORTS = [
    { n: 1, dev: "Router", kind: "router", info: "Router MikroTik: gateway VLAN 10, 20, 30", paint: "trunk" },
    { n: 2, dev: "PC Guru A", kind: "pc", info: "PC di ruang guru", paint: "v10" },
    { n: 3, dev: "Lab PC 1", kind: "pc", info: "PC praktik di lab siswa", paint: "v20" },
    { n: 4, dev: "Switch Lt.2", kind: "sw", info: "Switch lantai 2, buat guru & siswa", paint: "trunk" },
    { n: 5, dev: "AP Tamu", kind: "ap", info: "Access point WiFi tamu sekolah", paint: "v30" },
    { n: 6, dev: "Printer", kind: "printer", info: "Printer ruang guru (nyetak nilai rapor)", paint: "v10" },
    { n: 7, dev: "Lab PC 2", kind: "pc", info: "PC praktik di lab siswa", paint: "v20" },
    { n: 8, dev: "Laptop Guru B", kind: "laptop", info: "Laptop wali kelas", paint: "v10" }
];
const L4_NAME = { v10: "VLAN 10 Guru", v20: "VLAN 20 Siswa", v30: "VLAN 30 Tamu", trunk: "Trunk" };
const L4_COLOR = { v10: "#1d5fd1", v20: "#d62828", v30: "#1d8a3a", trunk: "#ffd23f" };
const L4_OPTS = ["Berhasil, langsung lewat switch", "Berhasil, lewat router", "Gagal (Request timed out)"];
const L4_PINGS = [
    { q: "Belum ada inter-VLAN routing. <b>PC Guru A</b> ping <b>Laptop Guru B</b>.", from: 2, to: 8, benar: 0, mode: "direct",
        jelas: "Dua-duanya VLAN 10: satu jaringan, cukup lewat switch.", petunjuk: "Lihat warna port dua perangkat itu." },
    { q: "Belum ada inter-VLAN routing. <b>Lab PC 1</b> ping <b>Lab PC 2</b>.", from: 3, to: 7, benar: 0, mode: "direct",
        jelas: "Dua-duanya VLAN 20, jadi berhasil lewat switch.", petunjuk: "Satu VLAN atau beda?" },
    { q: "Belum ada inter-VLAN routing. <b>Lab PC 1</b> ping <b>PC Guru A</b>.", from: 3, to: 2, benar: 2, mode: "fail",
        jelas: "VLAN 20 &amp; VLAN 10 beda jaringan. Tanpa gateway di router, paket gak bisa nyebrang.", petunjuk: "Beda VLAN = beda jaringan. Siapa yang nyambungin jaringan beda?" },
    { q: "Belum ada inter-VLAN routing. Laptop di <b>AP Tamu</b> ping <b>Printer</b> guru.", from: 5, to: 6, benar: 2, mode: "fail",
        jelas: "Tamu (VLAN 30) terisolasi dari VLAN 10. Data guru aman.", petunjuk: "Tamu &amp; printer beda VLAN, router belum diatur." },
    { q: "Router udah punya <code>vlan10-guru</code> 192.168.10.1 dan <code>vlan20-siswa</code> 192.168.20.1. <b>Lab PC 1</b> ping <b>PC Guru A</b>.", from: 3, to: 2, benar: 1, mode: "routed",
        jelas: "Paket naik lewat trunk ether1 ke router (gateway 192.168.20.1), diterusin ke vlan10-guru, terus turun ke PC Guru A.", petunjuk: "Sekarang dua VLAN punya gateway di router." }
];
window.LVL_DATA = { ports: L4_PORTS, pings: L4_PINGS };

// soket RJ45 digambar sebagai kotak bertakik
function l4Rj(p, x, y, painted) {
    const fg = painted && painted !== "trunk" ? "#fff" : "#000";
    return "<g class=\"rj" + (painted ? " " + painted : "") + "\" data-port-id=\"" + p.n + "\" tabindex=\"0\" role=\"button\" aria-label=\"Port ether" + p.n + (painted ? ", udah " + L4_NAME[painted] : ", belum dicat") + "\">" +
        "<path class=\"hole\" d=\"M" + (x - 21) + " " + (y - 15) + "h42v21h-9v9h-24v-9h-9z\"/>" +
        "<text x=\"" + x + "\" y=\"" + (y + 1) + "\" text-anchor=\"middle\" font-size=\"12\" font-weight=\"800\" fill=\"" + fg + "\">e" + p.n + "</text></g>";
}

document.addEventListener("DOMContentLoaded", () => {
    const lv = startLevel({
        no: 4,
        target: 300,
        steps: ["a", "b"],
        goals: [
            "Tentuin VLAN tiap port switch dari perangkat yang nyambung (access) &amp; kenali port trunk.",
            "Tebak hasil ping: satu VLAN, beda VLAN tanpa router, beda VLAN lewat router."
        ],
        hints: {
            a: "Klik perangkatnya dulu buat baca keterangan. Perangkat guru (PC, printer, laptop wali kelas) = VLAN 10, lab = VLAN 20, AP tamu = VLAN 30. Router &amp; switch lantai 2 melayani banyak VLAN = trunk.",
            b: "Satu VLAN = satu jaringan, cukup switch. Beda VLAN tanpa router = gagal. Beda VLAN setelah router punya interface VLAN + gateway = berhasil lewat router."
        }
    });

    const svg = $("#l4-svg");
    const painted = {};
    let brush = "v10";
    let lay = null;
    let busy = false;
    const devNode = n => $("[data-dev-id=\"d" + n + "\"]", svg);

    $$("[data-paint-id]").forEach(b => b.addEventListener("click", () => {
        brush = b.dataset.paintId;
        $$("[data-paint-id]").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
        $("#l4-info").textContent = "Kuas: " + L4_NAME[brush] + ".";
        beep("tap");
    }));

    function layout() {
        const t = { port: {}, dev: {} };
        if (svg.parentNode.clientWidth < 560) {
            t.vb = "0 0 380 560";
            t.narrow = true;
            t.body = [150, 50, 80, 470];
            L4_PORTS.forEach((p, i) => {
                const y = 95 + i * 54;
                t.port[p.n] = [190, y];
                t.dev[p.n] = [i % 2 === 0 ? 68 : 312, y];
            });
        } else {
            t.vb = "0 0 720 380";
            t.body = [110, 158, 500, 64];
            L4_PORTS.forEach((p, i) => {
                const x = 150 + i * 60;
                t.port[p.n] = [x, 190];
                t.dev[p.n] = [x, i % 2 === 0 ? 60 : 322];
            });
        }
        return t;
    }

    function draw() {
        lay = layout();
        svg.setAttribute("viewBox", lay.vb);
        const b = lay.body;
        let h = "";
        L4_PORTS.forEach(p => {
            const st = painted[p.n];
            h += "<path class=\"wire" + (st ? " " + st : "") + "\" d=\"M" + lay.port[p.n].join(" ") + " L" + lay.dev[p.n].join(" ") + "\"/>";
        });
        h += "<rect x=\"" + b[0] + "\" y=\"" + b[1] + "\" width=\"" + b[2] + "\" height=\"" + b[3] + "\" fill=\"#111\" stroke=\"#000\" stroke-width=\"3\"/>";
        h += "<text x=\"" + (b[0] + 8) + "\" y=\"" + (b[1] + 15) + "\" font-size=\"11\" font-weight=\"700\" fill=\"#ffd23f\">SW-UTAMA</text>";
        L4_PORTS.forEach(p => { h += l4Rj(p, lay.port[p.n][0], lay.port[p.n][1], painted[p.n]); });
        L4_PORTS.forEach(p => {
            h += devSvg({ id: "d" + p.n, kind: p.kind, x: lay.dev[p.n][0], y: lay.dev[p.n][1], label: p.dev, w: lay.narrow ? 120 : 104, h: 70, aria: p.dev + ": " + p.info });
        });
        svg.innerHTML = h;
    }

    function paintWhy(p) {
        if (p.paint === "trunk") return p.dev + " melayani beberapa VLAN, satu warna gak cukup.";
        if (brush === "trunk") return p.dev + " cuma butuh satu VLAN dan gak kenal tag. Jangan dijadiin trunk.";
        return p.dev + " (" + p.info + ") bukan anggota " + L4_NAME[brush] + ".";
    }

    function paintPort(n) {
        const p = L4_PORTS[n - 1];
        if (painted[n]) return void ($("#l4-info").textContent = "ether" + n + " udah bener (" + L4_NAME[painted[n]] + ").");
        if (brush !== p.paint) {
            lv.miss();
            beep("bad");
            wiggle(devNode(n), "nope");
            return setNote($("#l4-note"), "bad", "<b class=\"bad-word\">ether" + n + " belum pas.</b> " + paintWhy(p));
        }
        painted[n] = brush;
        draw();
        beep("ok");
        wiggle(devNode(n), "got");
        const why = p.paint === "trunk" ? p.dev + " melayani banyak VLAN, jadi trunk (bertag)." : p.dev + " cukup satu VLAN, jadi access " + L4_NAME[p.paint] + " (tanpa tag).";
        setNote($("#l4-note"), "ok", "<b class=\"ok-word\">ether" + n + " bener.</b> " + why);
        if (Object.keys(painted).length < L4_PORTS.length) return;
        setNote($("#l4-note"), "ok", "<b class=\"ok-word\">Semua port bener!</b> Lanjut uji ping.");
        lv.stepDone("a");
    }

    function boardHit(el) {
        if (el.classList.contains("rj")) return paintPort(Number(el.dataset.portId));
        const p = L4_PORTS[Number(el.dataset.devId.slice(1)) - 1];
        wiggle(el, "flash");
        beep("tap");
        $("#l4-info").textContent = "ether" + p.n + " > " + p.dev + ": " + p.info + ".";
    }
    svg.addEventListener("click", e => {
        const t = e.target.closest(".rj, .dev");
        if (t) boardHit(t);
    });
    enterClicks(svg, boardHit);

    /* B: ping */
    async function pingRun(u) {
        busy = true;
        const a = lay.dev[u.from];
        const pa = lay.port[u.from];
        const pb = lay.port[u.to];
        const b = lay.dev[u.to];
        const pk = packet(svg, L4_COLOR[L4_PORTS[u.from - 1].paint]).label("ping").at(a[0], a[1]);
        beep("pkt");
        await pk.slide(pa[0], pa[1], 500);
        if (u.mode === "fail") {
            await pk.slide((pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2, 500);
            pk.label("timed out", "#d62828");
            beep("bad");
            wiggle(devNode(u.from), "nope");
            await wait(900);
        } else {
            if (u.mode === "routed") {
                const p1 = lay.port[1];
                const rt = lay.dev[1];
                await pk.slide(p1[0], p1[1], 600);
                pk.label("tag 20");
                await pk.slide(rt[0], rt[1], 500);
                pk.label("tag 10", L4_COLOR.v10);
                wiggle(devNode(1), "me");
                await wait(300);
                await pk.slide(p1[0], p1[1], 500);
                pk.label("ping");
            }
            await pk.slide(pb[0], pb[1], 600);
            await pk.slide(b[0], b[1], 500);
            pk.label("reply", "#1d8a3a");
            wiggle(devNode(u.to), "got");
            await wait(400);
        }
        pk.g.remove();
        busy = false;
    }

    let queue = Promise.resolve();
    let left = L4_PINGS.length;
    L4_PINGS.forEach((u, i) => mcq($("#l4-ping-q"), { q: u.q, opsi: L4_OPTS, benar: u.benar, jelas: u.jelas, petunjuk: u.petunjuk, fixed: true }, {
        num: i + 1,
        onWrong: lv.miss,
        onRight() {
            // di HP papan gak nempel, jadi gulir ke papan biar animasinya kelihatan
            const r = svg.getBoundingClientRect();
            if (r.bottom < 80 || r.top > innerHeight) svg.scrollIntoView({ behavior: moving() ? "smooth" : "auto", block: "center" });
            queue = queue.then(() => pingRun(u));
            if (--left === 0) queue.then(() => lv.stepDone("b"));
        }
    }));

    draw();
    onWidthChange(() => { if (!busy) draw(); });
});
