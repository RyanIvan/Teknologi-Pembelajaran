"use strict";

// level 3: Winbox tiruan - ports, tabel VLAN, safe mode + filtering, perintah terminal

const L3_FT = ["admit all", "admit only untagged and priority tagged", "admit only VLAN tagged"];
const L3_PORTS = [
    { port: "ether2", to: "PC1 Guru", pvid: "10", ft: 1 },
    { port: "ether3", to: "PC2 Siswa", pvid: "20", ft: 1 },
    { port: "ether4", to: "trunk ke kelompok lain", pvid: null, ft: 2 },
    { port: "ether5", to: "AP WiFi tamu", pvid: "30", ft: 1 }
];
const L3_COLS = ["bridge1", "ether2", "ether3", "ether4", "ether5"];
const L3_WANT = {
    10: { bridge1: "T", ether4: "T", ether2: "U" },
    20: { bridge1: "T", ether4: "T", ether3: "U" },
    30: { bridge1: "T", ether4: "T", ether5: "U" }
};
const L3_CLI = [
    { q: "Perintah terminal buat nyalain VLAN filtering di bridge1:", ph: "/interface bridge ...",
        terima: ["/interface bridge set bridge1 vlan-filtering=yes", "interface bridge set bridge1 vlan-filtering=yes", "/interface/bridge/set bridge1 vlan-filtering=yes",
            "/interface bridge set [find name=bridge1] vlan-filtering=yes", "interface bridge set [find name=bridge1] vlan-filtering=yes", "/interface bridge set bridge1 vlan-filtering=true"],
        jelas: "Dijalankan paling akhir, setelah port &amp; tabel VLAN bener.",
        petunjuk: "Mulai dari <code>/interface bridge</code>, terus <code>set</code> nama bridge-nya, terus <code>vlan-filtering=yes</code>." },
    { q: "Perintah terminal buat nampilin tabel Bridge VLAN (VLAN ID, tagged, untagged):", ph: "/interface ...",
        terima: ["/interface bridge vlan print", "interface bridge vlan print", "/interface/bridge/vlan/print", "/interface bridge vlan pr"],
        jelas: "Hasilnya dipakai buat bukti/screenshot di LKPD.",
        petunjuk: "Tabelnya ada di <code>/interface bridge vlan</code>; buat nampilin isi menu pakai <code>print</code>." }
];
window.LVL_DATA = { ports: L3_PORTS, want: L3_WANT, cli: L3_CLI };

const L3_MARK_NAME = { T: "tagged", U: "untagged", "": "kosong" };

function l3PortRow(b) {
    const pvids = ["1", "10", "20", "30"].map(v => "<option>" + v + "</option>").join("");
    const fts = L3_FT.map((f, i) => "<option value=\"" + i + "\">" + f + "</option>").join("");
    return "<div class=\"port-card\"><b>" + b.port + " <small style=\"font-weight:400\">(" + b.to + ")</small></b>" +
        "<label for=\"pvid-" + b.port + "\">PVID</label><select id=\"pvid-" + b.port + "\">" + pvids + "</select>" +
        "<label for=\"ft-" + b.port + "\">Frame Types</label><select id=\"ft-" + b.port + "\">" + fts + "</select></div>";
}

function l3CheckPort(b) {
    const pv = $("#pvid-" + b.port).value;
    const ft = Number($("#ft-" + b.port).value);
    const errs = [];
    if (b.pvid && pv !== b.pvid) errs.push(b.to + " harus masuk VLAN " + b.pvid + ", jadi PVID " + b.pvid + " (sekarang " + pv + ")");
    if (ft !== b.ft) errs.push(b.ft === 1 ? "perangkat ini gak kenal tag, pilih <i>admit only untagged and priority tagged</i>" : "trunk cuma nerima frame bertag, pilih <i>admit only VLAN tagged</i>");
    if (errs.length) return { ok: false, line: "[X] <b>" + b.port + "</b>: " + errs.join("; ") + "." };
    return { ok: true, line: "[OK] <b>" + b.port + "</b>: " + (b.pvid ? "access VLAN " + b.pvid + "." : "trunk, cuma frame bertag.") };
}

function l3CheckVlan(vlan, marks) {
    const want = L3_WANT[vlan];
    const errs = [];
    L3_COLS.forEach(col => {
        const have = marks[vlan][col] || "";
        const need = want[col] || "";
        if (have === need) return;
        if (col === "bridge1") errs.push("bridge1 harus <b>T</b> biar router bisa jadi gateway VLAN " + vlan);
        else if (col === "ether4") errs.push("ether4 (trunk) harus <b>T</b> biar VLAN " + vlan + " nyampe ke kelompok lain");
        else if (need === "U") errs.push(col + " itu port access VLAN " + vlan + ", isi <b>U</b>");
        else errs.push(col + " bukan anggota VLAN " + vlan + ", kosongin");
    });
    if (errs.length) return { ok: false, line: "[X] <b>VLAN " + vlan + "</b>: " + errs.join("; ") + "." };
    const untag = Object.keys(want).find(k => want[k] === "U");
    return { ok: true, line: "[OK] <b>VLAN " + vlan + "</b>: tagged bridge1, ether4; untagged " + untag + "." };
}

document.addEventListener("DOMContentLoaded", () => {
    const lv = startLevel({
        no: 3,
        target: 360,
        steps: ["a", "b", "c", "d"],
        goals: [
            "Atur PVID &amp; frame types port access dan trunk di Bridge &gt; Ports.",
            "Lengkapi tabel Bridge VLAN (tagged/untagged), termasuk bridge1 tagged.",
            "Nyalain VLAN filtering paling akhir pakai Safe Mode, terus tulis perintah terminalnya."
        ],
        hints: {
            a: "Port ke PC/AP: PVID = VLAN-nya, frame types \"admit only untagged and priority tagged\". Trunk (ether4): PVID biarin 1, frame types \"admit only VLAN tagged\".",
            b: "Tiap VLAN: bridge1 = T (biar router jadi gateway), ether4 = T (trunk), satu port access = U. Sisanya kosong.",
            c: "Urutan aman: nyalain Safe Mode dulu, baru centang VLAN Filtering terus Apply.",
            d: "Polanya: /interface bridge set bridge1 vlan-filtering=yes. Lihat tabel: /interface bridge vlan print."
        }
    });

    /* A: ports */
    $("#l3-ports").innerHTML = L3_PORTS.map(l3PortRow).join("");
    $("#l3-apply-ports").addEventListener("click", e => {
        const res = L3_PORTS.map(l3CheckPort);
        const lines = res.map(r => r.line).join("<br>");
        if (res.some(r => !r.ok)) {
            lv.miss();
            beep("bad");
            return setNote($("#l3-note-a"), "bad", "<b class=\"bad-word\">Masih ada yang salah.</b><br>" + lines);
        }
        beep("ok");
        setNote($("#l3-note-a"), "ok", "<b class=\"ok-word\">Ports bener.</b><br>" + lines);
        $$("#l3-ports select").forEach(s => { s.disabled = true; });
        e.currentTarget.disabled = true;
        lv.stepDone("a");
    });

    /* B: tabel tagged/untagged */
    const marks = { 10: {}, 20: {}, 30: {} };
    $("#l3-matrix").innerHTML = "<thead><tr><th>VLAN IDs</th>" + L3_COLS.map(c => "<th>" + c + "</th>").join("") + "</tr></thead><tbody>" +
        [10, 20, 30].map(v => "<tr><th>" + v + "</th>" + L3_COLS.map(c =>
            "<td><button type=\"button\" class=\"cell\" data-vlan-id=\"" + v + "\" data-port-id=\"" + c + "\" data-mark=\"\" aria-label=\"VLAN " + v + " " + c + ": kosong\">&middot;</button></td>"
        ).join("") + "</tr>").join("") + "</tbody>";
    $("#l3-matrix").addEventListener("click", e => {
        const b = e.target.closest(".cell");
        if (!b || b.disabled) return;
        const next = { "": "T", T: "U", U: "" }[b.dataset.mark];
        b.dataset.mark = next;
        b.textContent = next || "\u00b7";
        b.setAttribute("aria-label", "VLAN " + b.dataset.vlanId + " " + b.dataset.portId + ": " + L3_MARK_NAME[next]);
        marks[b.dataset.vlanId][b.dataset.portId] = next;
        beep("tap");
    });
    $("#l3-apply-vlans").addEventListener("click", e => {
        const res = [10, 20, 30].map(v => l3CheckVlan(v, marks));
        const lines = res.map(r => r.line).join("<br>");
        if (res.some(r => !r.ok)) {
            lv.miss();
            beep("bad");
            return setNote($("#l3-note-b"), "bad", "<b class=\"bad-word\">Belum pas.</b><br>" + lines);
        }
        beep("ok");
        setNote($("#l3-note-b"), "ok", "<b class=\"ok-word\">Tabel Bridge VLAN bener.</b><br>" + lines);
        $$(".cell").forEach(b => { b.disabled = true; });
        e.currentTarget.disabled = true;
        lv.stepDone("b");
    });

    /* C: safe mode lalu filtering */
    let safe = false;
    let filterOn = false;
    $("#l3-safe").addEventListener("click", e => {
        safe = !safe;
        e.currentTarget.setAttribute("aria-pressed", String(safe));
        $("#l3-lamp").className = "lamp" + (safe ? " on" : "");
        $("#l3-lamp").textContent = safe ? "Safe Mode aktif" : "Safe Mode mati";
        beep("tap");
    });
    $("#l3-apply-filter").addEventListener("click", e => {
        if (filterOn) return;
        if (!$("#l3-filter").checked) {
            return setNote($("#l3-note-c"), "info", "VLAN Filtering masih <b>no</b>, aturan PVID &amp; tabel VLAN belum jalan. Centang dulu, terus Apply.");
        }
        if (!safe) {
            lv.miss();
            beep("bad");
            $("#l3-filter").checked = false;
            return setNote($("#l3-note-c"), "bad", "<b class=\"bad-word\">Bahaya!</b> Nyalain VLAN filtering tanpa Safe Mode bisa mutus Winbox kalau port yang kamu pakai pindah VLAN, dan perubahannya tetap kesimpen. Nyalain <b>Safe Mode</b> dulu.");
        }
        filterOn = true;
        beep("ok");
        setNote($("#l3-note-c"), "ok", "<b class=\"ok-word\">VLAN filtering aktif dengan aman.</b> Tiap PC dapat IP dari VLAN-nya. Kalau udah yakin, matiin Safe Mode biar konfigurasi kesimpen.");
        const t = $("#l3-test");
        t.hidden = false;
        t.textContent = "C:\\PC1> ipconfig\n   IPv4 Address . . : 192.168.10.14\n   Default Gateway  : 192.168.10.1\n\nC:\\PC2> ipconfig\n   IPv4 Address . . : 192.168.20.12\n   Default Gateway  : 192.168.20.1\n\nTamu (WiFi)  : 192.168.30.21  gateway 192.168.30.1";
        $("#l3-filter").disabled = true;
        e.currentTarget.disabled = true;
        lv.stepDone("c");
    });

    /* D: terminal */
    let left = L3_CLI.length;
    L3_CLI.forEach((q, i) => shortAns($("#l3-cli"), q, { num: i + 1, onWrong: lv.miss, onRight: () => { if (--left === 0) lv.stepDone("d"); } }));
});
