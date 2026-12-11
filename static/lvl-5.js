"use strict";

// level 5: kurir paket hop demi hop + catatan gateway

const L5_NODES = {
    net: { kind: "net", label: "Internet", sub: "8.8.8.8" },
    rt: { kind: "router", label: "Router", sub: "gw .10.1 .20.1 .30.1" },
    sw: { kind: "sw", label: "Switch (bridge1)", sub: "" },
    srv: { kind: "server", label: "Server", sub: "192.168.10.5", vlan: 10 },
    g: { kind: "pc", label: "PC Guru", sub: "192.168.10.11", vlan: 10 },
    s1: { kind: "pc", label: "Siswa 1", sub: "192.168.20.11", vlan: 20 },
    s2: { kind: "pc", label: "Siswa 2", sub: "192.168.20.12", vlan: 20 },
    tm: { kind: "laptop", label: "Tamu", sub: "192.168.30.11", vlan: 30 }
};
const L5_LINKS = { net: ["rt"], rt: ["net", "sw"], sw: ["rt", "srv", "g", "s1", "s2", "tm"], srv: ["sw"], g: ["sw"], s1: ["sw"], s2: ["sw"], tm: ["sw"] };
const L5_COLOR = { 10: "#1d5fd1", 20: "#d62828", 30: "#1d8a3a" };

// path = urutan hop; tags[i] = label paket waktu jalan ke path[i+1]
const L5_ROUNDS = [
    { title: "Paket 1: Siswa 1 &gt; Siswa 2", desc: "Siswa 1 kirim file tugas ke Siswa 2 (sama-sama VLAN 20).",
        path: ["s1", "sw", "s2"], tags: ["tanpa tag", "tanpa tag"], vlans: [20, 20],
        quiz: { type: "mcq", q: "Kenapa paket ini gak perlu lewat router?", opsi: ["Pengirim &amp; penerima satu VLAN (satu network)", "Router lagi mati", "Switch selalu lebih cepat", "Karena kabelnya trunk"], benar: 0,
            jelas: "Satu VLAN = satu broadcast domain &amp; satu network. Switch langsung nerusin.", petunjuk: "Lihat IP dua PC: network-nya sama atau beda?" } },
    { title: "Paket 2: Siswa 1 &gt; Server e-learning", desc: "Siswa 1 buka e-learning di server 192.168.10.5 (VLAN 10). Belum ada firewall.",
        path: ["s1", "sw", "rt", "sw", "srv"], tags: ["tanpa tag", "tag 20", "tag 10", "tanpa tag"], vlans: [20, 20, 10, 10],
        quiz: { type: "short", q: "Hop pertama <code>tracert</code> dari Siswa 1 ke server adalah&hellip;", ph: "192.168.", terima: ["192.168.20.1"],
            jelas: "Paket ke jaringan lain selalu ke gateway PC itu dulu: 192.168.20.1 (vlan20-siswa).", petunjuk: "Hop pertama = gateway VLAN pengirim (VLAN 20)." } },
    { title: "Paket 3: PC Guru &gt; Internet", desc: "PC Guru buka situs Kemdikbud. Router nerusin ke ether1 (WAN).",
        path: ["g", "sw", "rt", "net"], tags: ["tanpa tag", "tag 10", "src-nat"], vlans: [10, 10, 10],
        quiz: { type: "short", q: "Biar semua VLAN bisa internetan, aturan NAT chain=srcnat out-interface=ether1 pakai <code>action=</code>&hellip;", ph: "action", terima: ["masquerade", "action=masquerade"],
            jelas: "Masquerade ganti alamat sumber privat jadi alamat ether1 biar balasan internet bisa balik.", petunjuk: "Aksinya \"menyamarkan\" alamat sumber." } },
    { title: "Paket 4: Tamu &gt; PC Guru", desc: "Router punya aturan <code>/ip firewall filter add chain=forward in-interface=vlan30-tamu out-interface=vlan10-guru action=drop</code>. Tamu coba buka folder PC Guru.",
        path: ["tm", "sw", "rt", "DROP"], tags: ["tanpa tag", "tag 30"], vlans: [30, 30],
        quiz: { type: "short", q: "Paket yang lewat router dari satu VLAN ke VLAN lain dicek firewall di chain&hellip;", ph: "chain", terima: ["forward", "chain=forward", "chain forward"],
            jelas: "Paket antar-VLAN lewat router (bukan buat router), jadi dicek di chain forward.", petunjuk: "Bukan input (buat router) dan bukan output (dari router)." } }
];
const L5_NOTES = [
    { q: "VLAN 30 TAMU pakai 192.168.30.0/24. Ikut pola praktik, IP gateway (vlan30-tamu) adalah&hellip;", ph: "192.168.30.", terima: ["192.168.30.1", "192.168.30.1/24"],
        jelas: "Gateway = alamat .1 di network VLAN itu, dipasang di interface VLAN router.", petunjuk: "Lihat pola VLAN 10 (192.168.10.1) &amp; VLAN 20 (192.168.20.1)." },
    { q: "Interface VLAN di router yang jadi gateway VLAN 20 di praktik namanya&hellip;", ph: "vlan", terima: ["vlan20-siswa", "vlan20 siswa", "vlan20_siswa"],
        jelas: "Dibuat pakai <code>/interface vlan add name=vlan20-siswa interface=bridge1 vlan-id=20</code>.", petunjuk: "Formatnya vlanXX-nama; VLAN 20 = siswa." },
    { q: "PC2 dapat IP 169.254.7.9. Artinya PC gagal dapat IP dari layanan&hellip;", ph: "nama layanan", terima: ["dhcp", "dhcp server", "server dhcp", "dhcp-server"],
        jelas: "169.254.x.x (APIPA) dipakai Windows kalau DHCP server gak jawab.", petunjuk: "Layanan yang ngasih IP, gateway, DNS otomatis." }
];
window.LVL_DATA = { rounds: L5_ROUNDS, notes: L5_NOTES };

function l5WrongWhy(from, hit, r, pos) {
    const last = r.path[r.path.length - 1];
    const target = last === "DROP" ? "g" : last;
    const N = L5_NODES;
    if (hit === from) return "Paketnya udah di " + N[from].label + ".";
    if (!L5_LINKS[from].includes(hit)) return N[hit].label + " gak nyambung langsung ke " + N[from].label + ". Paket cuma bisa pindah lewat kabel.";
    if (from === "sw" && hit === "rt") return "Tujuannya satu VLAN sama paket ini, jadi switch langsung nerusin. Gak perlu ke router.";
    if (from === "sw" && N[hit].vlan) {
        if (hit !== target) return N[hit].label + " bukan tujuan paket ini.";
        return "Switch gak bisa nerusin frame VLAN " + N[r.path[0]].vlan + " ke port VLAN " + N[hit].vlan + ". Ke jaringan lain harus lewat gateway di router dulu.";
    }
    if (from === "rt" && hit === "sw" && r.path[pos + 1] === "DROP") return "Aturan firewall forward cocok sama paket ini (vlan30-tamu &gt; vlan10-guru). Router gak boleh nerusin!";
    if (from === "rt" && hit === "net") return "Tujuannya ada di jaringan lokal sekolah, bukan internet.";
    if (from === "rt" && hit === "sw") return "Tujuannya internet, jadi router nerusin lewat ether1.";
    return "Itu bukan hop yang pas.";
}

document.addEventListener("DOMContentLoaded", () => {
    const svg = $("#l5-svg");
    let lay = null;
    let round = 0;
    let pos = 0;
    let pk = null;
    let busy = false;
    let delivered = false;

    function hintA() {
        const r = L5_ROUNDS[round];
        const next = r.path[pos + 1];
        if (!next) return "Jawab pertanyaan di bawah jejak hop.";
        if (next === "DROP") return "Paket udah di router &amp; aturan firewall cocok (vlan30-tamu ke vlan10-guru). Klik tombol merah \"Router: drop paket\".";
        return "Paket lagi di " + L5_NODES[r.path[pos]].label + ". Hop berikutnya <b>" + L5_NODES[next].label + "</b>. Satu VLAN cukup lewat switch; beda VLAN atau internet ke router dulu.";
    }

    const lv = startLevel({
        no: 5,
        target: 330,
        steps: ["a", "b"],
        goals: [
            "Telusuri jalur paket: satu VLAN, antar-VLAN lewat router, dan ke internet.",
            "Jelasin peran gateway, tag di trunk router, NAT masquerade, firewall chain forward.",
            "Lengkapi catatan interface VLAN &amp; gateway."
        ],
        hints: {
            a: hintA,
            b: "Pola praktik: gateway = .1 di network VLAN-nya (192.168.10.1, 192.168.20.1). Nama interface: vlan10-guru, vlan20-siswa. 169.254.x.x muncul kalau PC gak dapat IP dari DHCP server."
        }
    });

    function layout() {
        if (svg.parentNode.clientWidth < 520) {
            return { fs: 12, vb: "0 0 380 672", p: { net: [95, 60], rt: [95, 200], sw: [95, 380], srv: [280, 150], g: [280, 265], s1: [280, 380], s2: [280, 495], tm: [280, 600] } };
        }
        return { fs: 14, vb: "0 0 720 430", p: { net: [620, 60], rt: [380, 60], sw: [380, 200], srv: [80, 340], g: [220, 340], s1: [360, 340], s2: [500, 340], tm: [640, 340] } };
    }

    const wireCls = (a, b) => (a === "rt" && b === "sw" ? "trunk" : a === "net" ? "" : "v" + L5_NODES[b].vlan);

    function draw() {
        lay = layout();
        const p = lay.p;
        svg.setAttribute("viewBox", lay.vb);
        let h = "";
        [["net", "rt"], ["rt", "sw"], ["sw", "srv"], ["sw", "g"], ["sw", "s1"], ["sw", "s2"], ["sw", "tm"]].forEach(([a, b]) => {
            h += "<path class=\"wire " + wireCls(a, b) + "\" data-link-id=\"" + a + "-" + b + "\" d=\"M" + p[a].join(" ") + " L" + p[b].join(" ") + "\"/>";
        });
        Object.entries(L5_NODES).forEach(([id, n]) => {
            h += devSvg({ id, kind: n.kind, x: p[id][0], y: p[id][1], label: n.label, sub: n.sub, w: id === "sw" ? 120 : 104, h: 72, fs: lay.fs,
                aria: n.label + (n.sub ? " " + n.sub : "") + ". Klik buat kirim paket ke sini." });
        });
        svg.innerHTML = h;
        const r = L5_ROUNDS[round];
        $("[data-dev-id=\"" + r.path[0] + "\"]", svg).classList.add("me");
        let at = r.path[Math.min(pos, r.path.length - 1)];
        if (at === "DROP") at = "rt";
        const k = Math.max(0, pos - 1);
        pk = packet(svg, L5_COLOR[r.vlans[k]] || "#fff").label(r.tags[k] || r.tags[0]).at(p[at][0], p[at][1]);
    }

    function lightLink(a, b) {
        const w = $("[data-link-id=\"" + a + "-" + b + "\"]", svg) || $("[data-link-id=\"" + b + "-" + a + "\"]", svg);
        if (w) wiggle(w, "lit");
    }

    function trail(html) {
        const li = document.createElement("li");
        li.innerHTML = html;
        $("#l5-trail").appendChild(li);
    }

    function startRound() {
        const r = L5_ROUNDS[round];
        pos = 0;
        delivered = false;
        $("#l5-round-title").innerHTML = "<span class=\"qnum\">" + (round + 1) + "/" + L5_ROUNDS.length + "</span>" + r.title;
        $("#l5-round-desc").innerHTML = r.desc;
        $("#l5-trail").innerHTML = "";
        $("#l5-round-q").innerHTML = "";
        $("#l5-next").hidden = true;
        $("#l5-drop-row").hidden = !r.path.includes("DROP");
        $("#l5-drop").disabled = false;
        setNote($("#l5-note"), "info", "Paket siap di <b>" + L5_NODES[r.path[0]].label + "</b>. Klik perangkat tujuan hop pertama.");
        trail("Mulai di " + L5_NODES[r.path[0]].label);
        draw();
    }

    async function hop(id) {
        if (delivered || busy || !lv.state.running) return;
        const r = L5_ROUNDS[round];
        const from = r.path[pos];
        if (id !== r.path[pos + 1]) {
            lv.miss();
            beep("bad");
            wiggle($("[data-dev-id=\"" + id + "\"]", svg), "nope");
            return setNote($("#l5-note"), "bad", "<b class=\"bad-word\">Salah hop.</b> " + l5WrongWhy(from, id, r, pos));
        }
        busy = true;
        const tag = r.tags[pos];
        pk.label(tag, L5_COLOR[r.vlans[pos]] || "#fff");
        lightLink(from, id);
        beep("pkt");
        await pk.slide(lay.p[id][0], lay.p[id][1], 650);
        busy = false;
        pos++;
        wiggle($("[data-dev-id=\"" + id + "\"]", svg), "got");
        trail(L5_NODES[from].label + " &gt; " + L5_NODES[id].label + " <span class=\"dim\">(" + tag + ")</span>");
        if (pos === r.path.length - 1) return arrived();
        setNote($("#l5-note"), "ok", "<b class=\"ok-word\">Hop bener.</b> Paket di " + L5_NODES[id].label + " (" + tag + "). Klik hop berikutnya.");
    }

    function dropPkt(e) {
        if (delivered || busy || !lv.state.running) return;
        const r = L5_ROUNDS[round];
        if (r.path[pos + 1] !== "DROP") {
            lv.miss();
            beep("bad");
            return setNote($("#l5-note"), "bad", "<b class=\"bad-word\">Belum waktunya.</b> Firewall ada di router. Paket harus sampai router dulu.");
        }
        pos++;
        pk.label("DROP", "#d62828");
        beep("ok");
        wiggle($("[data-dev-id=\"rt\"]", svg), "nope");
        trail("Router &gt; <b>drop</b> sama firewall filter");
        e.currentTarget.disabled = true;
        arrived();
    }

    function arrived() {
        delivered = true;
        const r = L5_ROUNDS[round];
        const dropped = r.path[r.path.length - 1] === "DROP";
        setNote($("#l5-note"), "ok", dropped
            ? "<b class=\"ok-word\">Pas!</b> Paket tamu dibuang di router. Tanpa aturan ini, tamu tetap bisa akses guru setelah inter-VLAN routing aktif."
            : "<b class=\"ok-word\">Paket sampai!</b> Jawab pertanyaan ini buat nutup ronde.");
        const opt = {
            onWrong: lv.miss,
            onRight() {
                if (round + 1 >= L5_ROUNDS.length) return lv.stepDone("a");
                $("#l5-next").hidden = false;
                $("#l5-next").focus();
            }
        };
        if (r.quiz.type === "mcq") mcq($("#l5-round-q"), r.quiz, opt);
        else shortAns($("#l5-round-q"), r.quiz, opt);
    }

    $("#l5-drop").addEventListener("click", dropPkt);
    $("#l5-next").addEventListener("click", () => {
        round++;
        startRound();
        beep("tap");
    });
    svg.addEventListener("click", e => { const d = e.target.closest(".dev"); if (d) hop(d.dataset.devId); });
    enterClicks(svg, el => hop(el.dataset.devId));

    let left = L5_NOTES.length;
    L5_NOTES.forEach((q, i) => shortAns($("#l5-cli"), q, { num: i + 1, onWrong: lv.miss, onRight: () => { if (--left === 0) lv.stepDone("b"); } }));

    startRound();
    onWidthChange(() => { if (!busy) draw(); });
});
