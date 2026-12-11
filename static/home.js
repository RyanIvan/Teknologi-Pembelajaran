"use strict";

document.addEventListener("DOMContentLoaded", () => {
    const BLK_TEXT = {
        "10": "<b>VLAN 10 GURU</b> &mdash; PC &amp; printer ruang guru, 192.168.10.0/24.",
        "20": "<b>VLAN 20 SISWA</b> &mdash; PC lab, 192.168.20.0/24. Broadcast-nya gak nyebrang ke guru.",
        "30": "<b>VLAN 30 TAMU</b> &mdash; WiFi tamu, cukup internet aja. 192.168.30.0/24.",
        "trunk": "<b>TRUNK</b> &mdash; satu kabel bawa semua VLAN, tiap frame dikasih tag 802.1Q.",
        "sw": "<b>SWITCH</b> &mdash; paket dikirim ke blok VLAN masing-masing, gak campur."
    };
    const PATHS = [
        ["#1d5fd1", [[380, 150], [200, 150], [200, 60], [130, 60]]],
        ["#d62828", [[380, 150], [130, 150]]],
        ["#1d8a3a", [[380, 150], [200, 150], [200, 240], [130, 240]]],
        ["#ffd23f", [[380, 150], [610, 150]]]
    ];
    const layer = $("#hero-pkts");
    const svg = layer.ownerSVGElement;

    async function run(color, pts) {
        const p = packet(svg, color).at(pts[0][0], pts[0][1]);
        for (const pt of pts.slice(1)) await p.slide(pt[0], pt[1], 380);
        p.g.remove();
    }

    function hit(el) {
        const k = el.dataset.blk;
        beep("tap");
        wiggle(el, "bump");
        $("#blk-info").innerHTML = BLK_TEXT[k];
        if (k === "sw") PATHS.forEach(p => run(p[0], p[1]));
        else {
            const idx = { "10": 0, "20": 1, "30": 2, "trunk": 3 }[k];
            run(PATHS[idx][0], PATHS[idx][1]);
        }
    }
    $$(".blk").forEach(b => b.addEventListener("click", () => hit(b)));
    enterClicks(svg, hit);

    function greet() {
        const d = load();
        const n = doneCount();
        $("#hello").textContent = (d.name ? "Halo, " + d.name + "! " : "") + n + "/6 level beres, " + starSum() + " bintang." + (d.quiz ? " Kuis: " + d.quiz.score + "." : "") + " Klik blok-blok di papan.";
        $("#play-word").textContent = n > 0 ? "Lanjut" : "Mulai";
        $("#score-mini").textContent = d.quiz ? "Nilai kuis " + d.quiz.score : "Sertifikat";
    }

    function askName() {
        modal({
            title: "Namamu?",
            locked: true,
            body: "<p>Buat ditulis di sertifikat nanti.</p><label for=\"name-in\" class=\"vh\">Nama</label>" +
                "<input type=\"text\" id=\"name-in\" maxlength=\"40\" autocomplete=\"name\" placeholder=\"misal: Dina Pratiwi\"><div class=\"note\" id=\"name-note\" aria-live=\"polite\"></div>",
            buttons: [{
                label: "Simpan", id: "name-save",
                act: () => {
                    const v = $("#name-in").value.replace(/\s+/g, " ").trim();
                    if (v.length < 2) {
                        setNote($("#name-note"), "bad", "Minimal 2 huruf ya.");
                        return false;
                    }
                    edit(d => { d.name = v; });
                    greet();
                }
            }]
        });
        $("#name-in").addEventListener("keydown", e => { if (e.key === "Enter") $("#name-save").click(); });
    }

    greet();
    if (!load().name) askName();
    // animasi pembuka: semua jalur kirim paket sekali
    setTimeout(() => { if (moving()) PATHS.forEach(p => run(p[0], p[1])); }, 600);
});
