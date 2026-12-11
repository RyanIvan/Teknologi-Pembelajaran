"use strict";

// level 2: sortir 8 port (access/trunk) lalu 10 IP ke VLAN-nya

const L2_PORT_ZONE = { a10: "access VLAN 10 (GURU)", a20: "access VLAN 20 (SISWA)", a30: "access VLAN 30 (TAMU)", tr: "trunk" };
const L2_PORTS = [
    { id: "e1", name: "ether1", to: "ke router MikroTik (gateway VLAN 10, 20, 30)", zone: "tr", why: "router harus nerima frame semua VLAN lewat satu kabel." },
    { id: "e2", name: "ether2", to: "PC ruang guru", zone: "a10", why: "PC guru cukup VLAN 10." },
    { id: "e3", name: "ether3", to: "PC lab siswa", zone: "a20", why: "PC lab cukup VLAN 20." },
    { id: "e4", name: "ether4", to: "ke switch lantai 2 (ada guru & siswa)", zone: "tr", why: "satu kabel bawa VLAN 10 dan 20." },
    { id: "e5", name: "ether5", to: "printer ruang guru", zone: "a10", why: "printer punya jaringan guru." },
    { id: "e6", name: "ether6", to: "access point WiFi tamu", zone: "a30", why: "AP ini cuma buat tamu." },
    { id: "e7", name: "ether7", to: "laptop wali kelas", zone: "a10", why: "laptop guru masuk VLAN guru." },
    { id: "e8", name: "ether8", to: "PC perpus buat siswa", zone: "a20", why: "PC ini dipakai siswa." }
];
const L2_IP_ZONE = { v10: "VLAN 10 (192.168.10.0/24)", v20: "VLAN 20 (192.168.20.0/24)", v30: "VLAN 30 (192.168.30.0/24)", other: "bukan ketiganya" };
const L2_IPS = [
    { id: "i1", ip: "192.168.10.25", zone: "v10" },
    { id: "i2", ip: "192.168.20.150", zone: "v20" },
    { id: "i3", ip: "192.168.30.7", zone: "v30" },
    { id: "i4", ip: "192.168.10.1", zone: "v10", note: "ini gateway vlan10-guru, tetap bagian 192.168.10.0/24." },
    { id: "i5", ip: "169.254.12.5", zone: "other", note: "APIPA: PC ini gagal dapat IP dari DHCP." },
    { id: "i6", ip: "192.168.21.20", zone: "other", note: "oktet ketiga 21, jadi bukan 192.168.20.0/24." },
    { id: "i7", ip: "192.168.20.11", zone: "v20" },
    { id: "i8", ip: "192.168.30.200", zone: "v30" },
    { id: "i9", ip: "10.10.20.5", zone: "other", note: "network 10.10.20.0, bukan 192.168.x.0." },
    { id: "i10", ip: "192.168.10.99", zone: "v10" }
];
window.LVL_DATA = { ports: L2_PORTS, ips: L2_IPS };

const l2Net = ip => ip.split(".").slice(0, 3).join(".") + ".0/24";
const l2Owner = z => ({ a10: "guru", a20: "siswa", a30: "tamu" }[z]);

function l2PortWhy(p, zone) {
    if (p.zone === "tr") return "ujung kabel ini melayani beberapa VLAN, port access (satu VLAN) gak cukup.";
    if (zone === "tr") return "perangkat ini cuma butuh satu VLAN dan gak kenal tag, jangan dijadiin trunk.";
    return "perangkat ini dipakai " + l2Owner(p.zone) + ", bukan anggota " + L2_PORT_ZONE[zone] + ".";
}

document.addEventListener("DOMContentLoaded", () => {
    const lv = startLevel({
        no: 2,
        target: 240,
        steps: ["a", "b"],
        goals: [
            "Tentuin port access (satu VLAN, tanpa tag) dan trunk (banyak VLAN, bertag) dari perangkat di ujung kabel.",
            "Tentuin VLAN perangkat dari IP-nya (bandingin network /24)."
        ],
        hints: {
            a: "Tanya: perangkat di ujung kabel butuh satu VLAN atau banyak? PC, printer, laptop, AP = access sesuai pemiliknya. Router &amp; switch lain yang melayani banyak VLAN = trunk.",
            b: "Bandingin tiga oktet pertama. 192.168.10.x = VLAN 10, .20.x = VLAN 20, .30.x = VLAN 30. 169.254.x.x = gagal DHCP. Awas 192.168.21.x dan 10.10.20.x."
        }
    });

    dragDrop({
        box: $("#l2-port-dd"),
        items: L2_PORTS.map(p => ({ id: p.id, html: "<b>" + p.name + "</b><small>" + p.to + "</small>" })),
        zones: [
            { id: "a10", title: "Access 10", sub: "GURU / tanpa tag", cls: "v10" },
            { id: "a20", title: "Access 20", sub: "SISWA / tanpa tag", cls: "v20" },
            { id: "a30", title: "Access 30", sub: "TAMU / tanpa tag", cls: "v30" },
            { id: "tr", title: "Trunk", sub: "banyak VLAN / tag 802.1Q", cls: "trunk" }
        ],
        check(id, zone) {
            const p = L2_PORTS.find(x => x.id === id);
            if (p.zone === zone) return { ok: true, msg: "<b class=\"ok-word\">Pas.</b> " + p.name + " &gt; " + L2_PORT_ZONE[zone] + ": " + p.why };
            lv.miss();
            return { ok: false, msg: "<b class=\"bad-word\">Belum.</b> " + p.name + " (" + p.to + "): " + l2PortWhy(p, zone) };
        },
        say: (kind, html) => setNote($("#l2-note-a"), kind, html),
        done() {
            setNote($("#l2-note-a"), "ok", "<b class=\"ok-word\">Semua port bener!</b> 3 port VLAN 10, 2 port VLAN 20, 1 port VLAN 30, 2 trunk.");
            lv.stepDone("a");
        }
    });

    dragDrop({
        box: $("#l2-ip-dd"),
        items: L2_IPS.map(p => ({ id: p.id, html: "<b>" + p.ip + "</b>" })),
        zones: [
            { id: "v10", title: "VLAN 10", sub: "192.168.10.0/24", cls: "v10" },
            { id: "v20", title: "VLAN 20", sub: "192.168.20.0/24", cls: "v20" },
            { id: "v30", title: "VLAN 30", sub: "192.168.30.0/24", cls: "v30" },
            { id: "other", title: "Bukan ketiganya", sub: "jaringan lain / gagal DHCP" }
        ],
        check(id, zone) {
            const p = L2_IPS.find(x => x.id === id);
            if (p.zone === zone) return { ok: true, msg: "<b class=\"ok-word\">Pas.</b> " + p.ip + " &gt; " + L2_IP_ZONE[zone] + ". " + (p.note || "Tiga oktet pertamanya cocok.") };
            lv.miss();
            const tip = p.note && p.zone === "other" ? "Petunjuk: " + p.note : "Bandingin oktet ketiganya.";
            return { ok: false, msg: "<b class=\"bad-word\">Belum.</b> " + p.ip + " ada di network " + l2Net(p.ip) + ", bukan " + L2_IP_ZONE[zone] + ". " + tip };
        },
        say: (kind, html) => setNote($("#l2-note-b"), kind, html),
        done() {
            setNote($("#l2-note-b"), "ok", "<b class=\"ok-word\">Semua IP bener!</b> Ingat: 169.254.x.x = PC gagal dapat IP dari DHCP.");
            lv.stepDone("b");
        }
    });
});
