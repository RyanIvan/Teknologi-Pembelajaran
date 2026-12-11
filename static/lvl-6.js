"use strict";

// level 6: urutkan SOP, lalu rawat 5 router "sakit" (diagnosis PG + perbaikan isian)

const L6_SOP = [
    "Catat gejala yang kelihatan",
    "Cek kabel &amp; link port",
    "Cek port bridge &amp; PVID",
    "Cek tabel Bridge VLAN (tagged/untagged)",
    "Cek interface VLAN, IP, DHCP server",
    "Cek NAT &amp; firewall",
    "Ubah satu hal, uji ulang, catat"
];

const L6_CASES = [
    { name: "Router Kelompok 3", sign: "Setelah VLAN filtering aktif, PC2 Siswa (ether3) bisa buka folder bersama guru.",
        log: "C:\\PC2> ipconfig\n   IPv4 Address . . : 192.168.10.45\n   Default Gateway  : 192.168.10.1",
        mcq: { q: "Penyebab paling mungkin:", opsi: ["PVID ether3 diisi 10", "NAT masquerade kehapus", "Kabel trunk ether4 putus", "DNS server salah"], benar: 0,
            jelas: "PC2 nyasar ke VLAN guru. Frame tanpa tag dari PC2 masuk VLAN sesuai PVID port-nya, jadi PVID ether3 pasti 10.",
            petunjuk: "PC2 dapat IP jaringan guru. Setelan port mana yang nentuin VLAN frame tanpa tag?" },
        fix: { q: "Perbaikan: di Bridge &gt; Ports, ubah PVID ether3 jadi&hellip;", ph: "angka", terima: ["20", "pvid=20", "vlan 20"], jelas: "PVID ether3 = 20, terus <code>ipconfig /renew</code> di PC2.", petunjuk: "PC2 itu PC siswa." } },
    { name: "Router Kelompok 5", sign: "Tabel Ports udah bener, tapi PC1 dan PC2 sama-sama gak dapat IP setelah VLAN filtering aktif.",
        log: "C:\\PC1> ipconfig\n   IPv4 Address . . : 169.254.33.10\n\n[admin@R-K5] > /interface bridge vlan print\n #  BRIDGE   VLAN-IDS  TAGGED   UNTAGGED\n 0  bridge1  10        ether4   ether2\n 1  bridge1  20        ether4   ether3",
        mcq: { q: "Penyebab paling mungkin:", opsi: ["bridge1 belum tagged di tabel Bridge VLAN", "PVID ether2 salah", "Password Winbox salah", "Channel WiFi bentrok"], benar: 0,
            jelas: "Tanpa bridge1 tagged, interface vlan10-guru &amp; vlan20-siswa gak nerima frame, jadi DHCP server gak jawab.",
            petunjuk: "Lihat kolom TAGGED. Siapa yang harus ikut tagged biar router bisa jadi gateway?" },
        fix: { q: "Perbaikan: interface yang harus ditambah ke kolom tagged VLAN 10 &amp; 20 adalah&hellip;", ph: "nama interface", terima: ["bridge1", "bridge 1"], jelas: "tagged=bridge1,ether4 di tiap VLAN.", petunjuk: "Nama bridge di router praktik." } },
    { name: "Router Kelompok 2", sign: "PC1 Guru normal, tapi PC2 Siswa gak dapat IP.",
        log: "C:\\PC2> ipconfig\n   IPv4 Address . . : 169.254.80.2\n\n[admin@R-K2] > /ip dhcp-server print\n #  NAME        INTERFACE     ADDRESS-POOL\n 0  dhcp-guru   vlan10-guru   pool-guru\n 1  dhcp-siswa  bridge1       pool-siswa",
        mcq: { q: "Penyebab paling mungkin:", opsi: ["DHCP server VLAN 20 kepasang di interface yang salah", "bridge1 belum tagged di VLAN 10", "NAT masquerade kehapus", "Safe Mode masih nyala"], benar: 0,
            jelas: "dhcp-siswa kepasang di bridge1, padahal permintaan DHCP VLAN 20 masuk lewat vlan20-siswa.",
            petunjuk: "Bandingin kolom INTERFACE dhcp-guru dan dhcp-siswa." },
        fix: { q: "Perbaikan: dhcp-siswa harus dipasang di interface&hellip;", ph: "nama interface", terima: ["vlan20-siswa", "vlan20 siswa", "vlan20_siswa"], jelas: "DHCP server selalu dipasang di interface VLAN-nya.", petunjuk: "Lihat pola dhcp-guru: interface-nya vlan10-guru." } },
    { name: "Router Kelompok 7", sign: "Dua PC gak dapat IP dari VLAN-nya; tabel VLAN kayak gak berlaku sama sekali.",
        log: "[admin@R-K7] > /interface bridge print\n 0 R name=\"bridge1\" mtu=auto protocol-mode=rstp\n       vlan-filtering=no",
        mcq: { q: "Penyebab paling mungkin:", opsi: ["VLAN filtering di bridge1 belum dinyalain", "PVID ether2 = 10", "DNS server belum diisi", "Kabel UTP straight kebalik"], benar: 0,
            jelas: "Selama vlan-filtering=no, aturan PVID &amp; tabel Bridge VLAN gak dijalanin.", petunjuk: "Baca baris terakhir hasil print." },
        fix: { q: "Perbaikan: <code>/interface bridge set bridge1 vlan-filtering=</code>&hellip;", ph: "nilai", terima: ["yes", "vlan-filtering=yes"], jelas: "Ingat: nyalain pas Safe Mode aktif.", petunjuk: "Kebalikan dari \"no\"." } },
    { name: "Router Kelompok 9", sign: "Ping antar-VLAN berhasil, tapi dua PC gak bisa buka internet.",
        log: "C:\\PC1> ping 192.168.20.12\n   Reply from 192.168.20.12: bytes=32 time<1ms\nC:\\PC1> ping 8.8.8.8\n   Request timed out.\n\n[admin@R-K9] > /ip firewall nat print\n Flags: X - disabled, I - invalid\n (tidak ada aturan)",
        mcq: { q: "Penyebab paling mungkin:", opsi: ["Aturan NAT masquerade kehapus", "Tabel Bridge VLAN salah", "PVID ether3 salah", "Interface VLAN belum dibuat"], benar: 0,
            jelas: "VLAN &amp; routing udah jalan (ping antar-VLAN berhasil). Yang hilang NAT ke internet.", petunjuk: "Lapisan bawah udah sehat. Lihat hasil print NAT." },
        fix: { q: "Perbaikan: <code>/ip firewall nat add chain=srcnat out-interface=</code>&hellip;<code> action=masquerade</code>", ph: "interface WAN", terima: ["ether1"], jelas: "ether1 itu port WAN ke R-ISP.", petunjuk: "Interface yang nyambung ke R-ISP (internet)." } }
];
window.LVL_DATA = { sop: L6_SOP, cases: L6_CASES };

function l6Router(ok) {
    return "<svg viewBox=\"0 0 120 60\" width=\"120\" height=\"60\" aria-hidden=\"true\"><g transform=\"translate(56 34)\">" + shape("router") + "</g>" +
        "<rect x=\"96\" y=\"6\" width=\"16\" height=\"16\" stroke=\"#000\" stroke-width=\"3\" fill=\"" + (ok ? "#1d8a3a" : "#d62828") + "\"" + (ok ? "" : " class=\"led-bad\"") + "/></svg>";
}

function l6CaseBox(c, i) {
    const el = document.createElement("div");
    el.className = "qbox";
    el.id = "case-" + i;
    el.innerHTML = "<div style=\"display:flex;gap:12px;align-items:center;flex-wrap:wrap\"><span class=\"case-ico\">" + l6Router(false) + "</span>" +
        "<div><span class=\"tag-strip\">Pasien " + (i + 1) + "</span><h3 style=\"margin:0\">" + c.name + "</h3><span class=\"case-state dim\">Status: sakit</span></div></div>" +
        "<p style=\"margin-top:10px\"><b>Gejala:</b> " + c.sign + "</p><pre class=\"term\">" + esc(c.log) + "</pre><div class=\"case-mcq\"></div><div class=\"case-fix\"></div>";
    return el;
}

function l6Heal(el) {
    $(".case-ico", el).innerHTML = l6Router(true);
    const st = $(".case-state", el);
    st.textContent = "Status: sembuh";
    st.classList.remove("dim");
    el.classList.add("healed");
}

document.addEventListener("DOMContentLoaded", () => {
    const lv = startLevel({
        no: 6,
        target: 420,
        steps: ["a", "b"],
        goals: [
            "Urutin SOP troubleshooting VLAN dari lapisan bawah ke atas.",
            "Diagnosis penyebab gangguan dari gejala &amp; hasil perintah.",
            "Tulis perbaikan yang pas sesuai konfigurasi praktik."
        ],
        hints: {
            a: "Mulai dari catat gejala. Terus cek dari fisik ke atas: kabel/link &gt; port &amp; PVID &gt; tabel Bridge VLAN &gt; interface VLAN, IP, DHCP &gt; NAT/firewall. Terakhir ubah satu hal, uji ulang, catat.",
            b: "IP 192.168.10.x di PC siswa = PVID salah. Semua PC 169.254 padahal Ports bener = bridge1 belum tagged. Cuma satu PC 169.254 = cek interface DHCP server. vlan-filtering=no = aturan VLAN gak jalan. Antar-VLAN bisa, internet nggak = NAT."
        }
    });

    dragDrop({
        box: $("#l6-sop"),
        slots: true,
        items: L6_SOP.map((s, i) => ({ id: "s" + i, html: s })),
        zones: L6_SOP.map((s, i) => ({ id: "z" + i, title: "<span class=\"vh\">Langkah </span>" + (i + 1) })),
        check(id, zone) {
            const a = Number(id.slice(1));
            const b = Number(zone.slice(1));
            if (a === b) return { ok: true, msg: "<b class=\"ok-word\">Pas.</b> Langkah " + (b + 1) + ": " + L6_SOP[a] + "." };
            lv.miss();
            return { ok: false, msg: "<b class=\"bad-word\">Belum.</b> \"" + L6_SOP[a] + "\" dilakukan lebih " + (a < b ? "awal" : "akhir") + " dari langkah " + (b + 1) + ". SOP ngecek dari lapisan bawah (fisik) ke atas." };
        },
        say: (kind, html) => setNote($("#l6-note-a"), kind, html),
        done() {
            setNote($("#l6-note-a"), "ok", "<b class=\"ok-word\">SOP lengkap!</b> Pakai urutan ini buat ngerawat pasien.");
            lv.stepDone("a");
        }
    });

    let left = L6_CASES.length;
    L6_CASES.forEach((c, i) => {
        const el = l6CaseBox(c, i);
        $("#l6-cases").appendChild(el);
        mcq($(".case-mcq", el), c.mcq, {
            onWrong: lv.miss,
            onRight() {
                shortAns($(".case-fix", el), c.fix, {
                    onWrong: lv.miss,
                    onRight() {
                        l6Heal(el);
                        if (--left === 0) lv.stepDone("b");
                    }
                });
                $(".case-fix input", el).focus();
            }
        });
    });
});
