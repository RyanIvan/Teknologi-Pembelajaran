"use strict";

document.addEventListener("DOMContentLoaded", () => {
    const d = load();

    $("#board").innerHTML = LEVELS.map(l => {
        const rec = d.lvl[l.no];
        const open = isOpen(l.no);
        const btn = open
            ? "<a class=\"push" + (rec ? " is-plain" : "") + "\" href=\"../" + l.file + "\" id=\"lvl-btn-" + l.no + "\">" + (rec ? "Main lagi" : "Main") + "</a>"
            : "<span class=\"push\" aria-disabled=\"true\" id=\"lvl-btn-" + l.no + "\">" + ICON.lock + " Terkunci</span>";
        return "<article class=\"lvl-tile" + (open ? "" : " is-closed") + "\" data-level-no=\"" + l.no + "\">" +
            "<div class=\"band c" + l.no + "\"><b>LVL " + l.no + "</b><span class=\"kind\">" + (l.kind === "baru" ? "BARU" : "ADAPTASI") + "</span></div>" +
            "<div class=\"inner\"><h3>" + l.name + "</h3><p class=\"dim\" style=\"margin:0;font-size:.9rem\">" + l.desc + "</p>" +
            "<div>" + starsHtml(rec ? rec.stars : 0) + (rec ? " <b>skor " + rec.score + "</b>" : "") + "</div>" + btn + "</div></article>";
    }).join("");

    const n = doneCount();
    $("#sum-done").textContent = n + "/6";
    $("#sum-stars").textContent = starSum() + "/18";
    $("#sum-score").textContent = scoreSum();
    $("#sum-quiz").textContent = d.quiz ? d.quiz.score : "-";

    const left = LEVELS.length - n;
    if (left > 0) {
        $("#quiz-state").textContent = "Kuis masih terkunci, kurang " + left + " level lagi.";
        const q = $("#quiz-link");
        q.setAttribute("aria-disabled", "true");
        q.innerHTML = ICON.lock + " Kuis terkunci";
        q.addEventListener("click", e => { e.preventDefault(); beep("bad"); });
    } else {
        $("#quiz-state").textContent = d.quiz ? "Nilai kuis terbaik: " + d.quiz.score + ". Boleh diulang." : "Kuis kebuka! Semua level sudah beres.";
        if (d.quiz) $("#quiz-link").textContent = "Ulang kuis";
    }
});
