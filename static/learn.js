"use strict";

// tab materi + diagram broadcast + kartu istilah + frame bertag
document.addEventListener("DOMContentLoaded", () => {
    const tabs = $$("[role=\"tab\"]");

    function openTab(t) {
        tabs.forEach(x => {
            const on = x === t;
            x.setAttribute("aria-selected", String(on));
            x.tabIndex = on ? 0 : -1;
            $("#" + x.getAttribute("aria-controls")).hidden = !on;
        });
        beep("tap");
    }
    tabs.forEach((t, i) => {
        t.addEventListener("click", () => openTab(t));
        t.addEventListener("keydown", e => {
            const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
            if (!step) return;
            e.preventDefault();
            const nx = tabs[(i + step + tabs.length) % tabs.length];
            nx.focus();
            openTab(nx);
        });
    });

    /* broadcast */
    const svg = $("#bc-svg");
    const PCS = [
        { id: "g1", label: "Guru 1", x: 55, vlan: 10 },
        { id: "g2", label: "Guru 2", x: 150, vlan: 10 },
        { id: "s1", label: "Siswa 1", x: 250, vlan: 20 },
        { id: "s2", label: "Siswa 2", x: 345, vlan: 20 }
    ];
    let split = false;
    let busy = false;

    function drawBc() {
        let h = "";
        if (split) {
            h += "<rect x=\"6\" y=\"104\" width=\"194\" height=\"120\" fill=\"#cfe0ff\" stroke=\"#1d5fd1\" stroke-width=\"3\"/><text x=\"14\" y=\"219\" font-size=\"12\" font-weight=\"700\" fill=\"#1d5fd1\">VLAN 10</text>";
            h += "<rect x=\"202\" y=\"104\" width=\"192\" height=\"120\" fill=\"#ffd6d1\" stroke=\"#d62828\" stroke-width=\"3\"/><text x=\"386\" y=\"219\" font-size=\"12\" font-weight=\"700\" fill=\"#a11414\" text-anchor=\"end\">VLAN 20</text>";
        } else {
            h += "<rect x=\"6\" y=\"104\" width=\"388\" height=\"120\" fill=\"#fff3b8\" stroke=\"#000\" stroke-width=\"3\" stroke-dasharray=\"8 5\"/><text x=\"14\" y=\"219\" font-size=\"12\" font-weight=\"700\">satu broadcast domain</text>";
        }
        PCS.forEach(p => { h += "<path class=\"wire" + (split ? " v" + p.vlan : "") + "\" d=\"M200 52 L" + p.x + " 160\"/>"; });
        h += devSvg({ id: "sw", kind: "sw", x: 200, y: 44, label: "switch", w: 100, h: 64 });
        PCS.forEach(p => { h += devSvg({ id: p.id, kind: "pc", x: p.x, y: 172, label: p.label, w: 84, h: 64 }); });
        svg.innerHTML = h;
    }

    function setSplit(v) {
        if (busy) return;
        split = v;
        $("#mode-flat").setAttribute("aria-pressed", String(!v));
        $("#mode-vlan").setAttribute("aria-pressed", String(v));
        $("#bc-info").textContent = v ? "Pakai VLAN: guru VLAN 10, siswa VLAN 20. Jadi dua broadcast domain." : "Tanpa VLAN: 4 PC satu broadcast domain.";
        drawBc();
        beep("tap");
    }

    async function shout(fromId) {
        if (busy) return;
        busy = true;
        const src = PCS.find(p => p.id === fromId);
        const pk = packet(svg).label("broadcast").at(src.x, 160);
        $("[data-dev-id=\"" + fromId + "\"]", svg).classList.add("me");
        beep("pkt");
        await pk.slide(200, 52, 450);
        pk.g.remove();
        const got = PCS.filter(p => p.id !== fromId && (!split || p.vlan === src.vlan));
        await Promise.all(got.map(async p => {
            const k = packet(svg).at(200, 52);
            await k.slide(p.x, 160, 420);
            k.g.remove();
            $("[data-dev-id=\"" + p.id + "\"]", svg).classList.add("got");
        }));
        $("#bc-info").textContent = "Broadcast " + src.label + " sampai ke: " + got.map(p => p.label).join(", ") + "." + (split ? " VLAN lain gak kebagian." : " Semua kebagian.");
        setTimeout(drawBc, 900);
        busy = false;
    }

    $("#mode-flat").addEventListener("click", () => setSplit(false));
    $("#mode-vlan").addEventListener("click", () => setSplit(true));
    $("#mode-send").addEventListener("click", () => shout("s1"));
    const devHit = el => {
        const id = el.dataset.devId;
        if (id === "sw") {
            $("#bc-info").textContent = "Switch nerusin broadcast ke semua port yang VLAN-nya sama.";
            beep("tap");
            return;
        }
        shout(id);
    };
    svg.addEventListener("click", e => { const d = e.target.closest(".dev"); if (d) devHit(d); });
    enterClicks(svg, devHit);
    drawBc();

    /* kartu istilah */
    const TERMS = [
        ["VLAN ID", "nomor lantai gedung", "Nomor VLAN 1&ndash;4094. Contoh: 10 GURU, 20 SISWA."],
        ["Broadcast domain", "satu ruangan pakai toa", "Perangkat yang nerima broadcast yang sama. 1 VLAN = 1 broadcast domain."],
        ["Port access", "pintu ke satu lantai", "Port untuk satu VLAN, frame keluar tanpa tag. Buat PC, printer, AP."],
        ["Port trunk", "lift semua lantai", "Port yang bawa banyak VLAN, frame dikasih tag 802.1Q. Kabelnya UTP biasa."],
        ["Tag 802.1Q", "label lantai di paket", "Label 4 byte di frame Ethernet, isinya VLAN ID (12 bit)."],
        ["PVID", "lantai default tamu", "VLAN untuk frame tanpa tag yang masuk ke sebuah port."],
        ["Bridge VLAN filtering", "satpam baca label", "Fitur bridge MikroTik untuk aturan tagged, untagged, PVID tiap port."],
        ["Inter-VLAN routing", "resepsionis", "Router nyambungin VLAN lewat interface VLAN yang dikasih IP (gateway)."]
    ];
    $("#term-grid").innerHTML = TERMS.map(t =>
        "<button type=\"button\" class=\"flip\" aria-pressed=\"false\"><span class=\"spin\"><span class=\"side front\"><b>" + t[0] + "</b><span class=\"dim\">ibarat: " + t[1] + "</span></span><span class=\"side back\">" + t[2] + "</span></span></button>"
    ).join("");
    $("#term-grid").addEventListener("click", e => {
        const f = e.target.closest(".flip");
        if (!f) return;
        f.setAttribute("aria-pressed", String(f.getAttribute("aria-pressed") !== "true"));
        beep("tap");
    });

    /* frame bertag */
    const fsvg = $("#frame-svg");
    const FIELDS = [["MAC tujuan", 6, "#fff"], ["MAC asal", 6, "#fff"], ["Type", 2, "#cfe0ff"], ["Data", 12, "#ece4cf"], ["FCS", 3, "#ddd"]];
    let tagged = false;

    function drawFrame() {
        const u = 18;
        let x = 20;
        let h = "<text x=\"20\" y=\"20\" font-size=\"13\" font-weight=\"700\">" + (tagged ? "FRAME DI TRUNK (TAGGED)" : "FRAME DARI PC (UNTAGGED)") + "</text>";
        FIELDS.forEach((f, i) => {
            if (i === 2 && tagged) {
                h += "<rect x=\"" + x + "\" y=\"30\" width=\"" + 4 * u + "\" height=\"46\" fill=\"#ffd23f\" stroke=\"#000\" stroke-width=\"3\"/><text x=\"" + (x + 2 * u) + "\" y=\"58\" text-anchor=\"middle\" font-size=\"12\" font-weight=\"800\">802.1Q</text>";
                h += "<path d=\"M" + x + " 76 L20 112 M" + (x + 4 * u) + " 76 L620 112\" stroke=\"#000\" stroke-width=\"2\" stroke-dasharray=\"5 4\" fill=\"none\"/>";
                let dx = 20;
                [["TPID 0x8100", 16], ["PCP", 3], ["DEI", 1], ["VLAN ID = 20", 12]].forEach(p => {
                    const dw = p[1] * 18.75;
                    h += "<rect x=\"" + dx + "\" y=\"112\" width=\"" + dw + "\" height=\"36\" fill=\"#fff\" stroke=\"#000\" stroke-width=\"2\"/><text x=\"" + (dx + dw / 2) + "\" y=\"135\" font-size=\"11\" text-anchor=\"middle\">" + p[0] + "</text>";
                    dx += dw;
                });
                h += "<text x=\"320\" y=\"166\" font-size=\"11\" text-anchor=\"middle\">32 bit = 4 byte, VLAN ID 12 bit</text>";
                x += 4 * u;
            }
            const w = f[1] * u;
            h += "<rect x=\"" + x + "\" y=\"30\" width=\"" + w + "\" height=\"46\" fill=\"" + f[2] + "\" stroke=\"#000\" stroke-width=\"3\"/><text x=\"" + (x + w / 2) + "\" y=\"58\" text-anchor=\"middle\" font-size=\"12\" font-weight=\"700\">" + f[0] + "</text>";
            x += w;
        });
        fsvg.innerHTML = h;
    }
    $("#tag-btn").addEventListener("click", e => {
        tagged = !tagged;
        e.currentTarget.setAttribute("aria-pressed", String(tagged));
        e.currentTarget.textContent = tagged ? "Lepas tag (keluar port access)" : "Sisipkan tag VLAN 20";
        $("#frame-info").textContent = tagged ? "Tag 4 byte masuk setelah MAC asal. Switch ujung trunk baca VLAN ID 20, cuma diterusin ke port VLAN 20." : "Frame biasa (untagged), kayak yang dikirim PC ke port access.";
        beep(tagged ? "ok" : "tap");
        drawFrame();
    });
    drawFrame();
});
