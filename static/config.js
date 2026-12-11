"use strict";

function cfgPaint() {
    const d = load();
    $("#cfg-sound").setAttribute("aria-pressed", String(d.sound));
    $("#cfg-sound").textContent = "Suara: " + (d.sound ? "nyala" : "mati");
    $("#cfg-calm").setAttribute("aria-pressed", String(d.calm));
    $("#cfg-calm").textContent = "Kurangi animasi: " + (d.calm ? "ya" : "tidak");
    document.documentElement.classList.toggle("calm", !moving());
}

function cfgSaveName() {
    const v = $("#cfg-name").value.replace(/\s+/g, " ").trim();
    if (v.length < 2) return setNote($("#cfg-name-note"), "bad", "Minimal 2 huruf.");
    edit(d => { d.name = v; });
    setNote($("#cfg-name-note"), "ok", "Tersimpan: <b>" + esc(v) + "</b>.");
    beep("ok");
}

function cfgAskReset() {
    modal({
        title: "Yakin reset?",
        body: "<p>Semua bintang, skor level, dan nilai kuis dihapus. Level 2&ndash;6 kekunci lagi. Gak bisa dibalikin.</p>",
        buttons: [
            { label: "Batal", cls: "is-plain", id: "m-cancel" },
            { label: "Ya, reset", cls: "is-red", id: "m-reset", act: () => {
                wipe();
                setNote($("#cfg-reset-note"), "ok", "Progres udah direset. Mulai lagi dari Level 1.");
            } }
        ]
    });
}

document.addEventListener("DOMContentLoaded", () => {
    $("#cfg-sound").addEventListener("click", () => {
        edit(d => { d.sound = !d.sound; });
        cfgPaint();
        beep("tap");
        document.dispatchEvent(new Event("save-changed"));
    });
    $("#cfg-test").addEventListener("click", () => {
        beep("ok");
        setTimeout(() => beep("bad"), 400);
        setTimeout(() => beep("win"), 900);
    });
    $("#cfg-calm").addEventListener("click", () => {
        edit(d => { d.calm = !d.calm; });
        cfgPaint();
        beep("tap");
    });
    $("#cfg-name").value = load().name || "";
    $("#cfg-name-save").addEventListener("click", cfgSaveName);
    $("#cfg-name").addEventListener("keydown", e => { if (e.key === "Enter") cfgSaveName(); });
    $("#cfg-reset").addEventListener("click", cfgAskReset);
    document.addEventListener("save-changed", cfgPaint);
    cfgPaint();
});
