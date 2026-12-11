"use strict";

const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const gradeOf = n => (n >= 86 ? "Sangat Baik" : n >= 75 ? "Baik" : n >= 60 ? "Cukup" : "Perlu Bimbingan");

function scoreRows(d) {
    const dash = "&ndash;";
    let rows = LEVELS.map(l => {
        const r = d.lvl[l.no];
        return "<tr><td>" + l.no + ". " + l.name + "</td><td>" + starsHtml(r ? r.stars : 0) + "</td><td>" + (r ? r.score : dash) + "</td><td>" +
            (r ? r.miss : dash) + "</td><td>" + (r ? r.hints : dash) + "</td><td>" + (r ? mmss(r.time) : dash) + "</td></tr>";
    }).join("");
    rows += "<tr><td><b>Kuis akhir</b></td><td colspan=\"5\">" + (d.quiz ? "Nilai " + d.quiz.score + " (PG " + d.quiz.mcq + "/10, isian " + d.quiz.short + "/5)" : "Belum dikerjain") + "</td></tr>";
    $("#r-table tbody").innerHTML = rows;
}

function fillCert(d, fin) {
    const now = new Date();
    $("#cert").hidden = false;
    $("#cert-name").textContent = d.name || "Pemain VLAN BLOK";
    $("#cert-score").textContent = fin;
    $("#cert-grade").textContent = gradeOf(fin);
    $("#cert-stars").textContent = starSum() + "/18";
    $("#cert-date").textContent = now.getDate() + " " + MONTHS[now.getMonth()] + " " + now.getFullYear();
    if (!d.name) $("#cert-slab").insertAdjacentHTML("afterbegin", "<p class=\"note is-info no-print\">Nama belum diisi. Isi di <a href=\"config.html\">Pengaturan</a>.</p>");
}

document.addEventListener("DOMContentLoaded", () => {
    const d = load();
    scoreRows(d);
    const avg = Math.round(scoreSum() / LEVELS.length);
    $("#r-stars").textContent = starSum() + "/18";
    $("#r-avg").textContent = avg;
    $("#r-quiz").textContent = d.quiz ? d.quiz.score : "-";
    const allDone = doneCount() === LEVELS.length;
    if (allDone && d.quiz) {
        const fin = Math.round((avg + d.quiz.score) / 2);
        $("#r-final").textContent = fin;
        $("#r-grade").textContent = gradeOf(fin);
        fillCert(d, fin);
    } else {
        const need = [];
        if (!allDone) need.push((LEVELS.length - doneCount()) + " level lagi");
        if (!d.quiz) need.push("kuis akhir");
        $("#r-grade").textContent = "belum lengkap";
        $("#cert-wait").hidden = false;
        $("#cert-wait").innerHTML = "<p>Sertifikat kebuka setelah semua level &amp; kuis beres. Kurang: <b>" + need.join(" dan ") + "</b>.</p>";
        $("#print-btn").disabled = true;
    }
    $("#print-btn").addEventListener("click", () => {
        beep("tap");
        print();
    });
});
