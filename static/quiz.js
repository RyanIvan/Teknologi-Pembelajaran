"use strict";

// bank soal: jawaban benar selalu indeks 0, nanti diacak waktu tampil
const QUIZ_MCQ = [
    { q: "Tujuan utama VLAN adalah&hellip;", opsi: ["Membagi satu switch fisik jadi beberapa broadcast domain logis", "Menambah kecepatan internet", "Mengganti fungsi router", "Memperpanjang jarak kabel UTP"],
        jelas: "Tiap VLAN = broadcast domain sendiri walau switch fisiknya sama." },
    { q: "Port yang menghubungkan PC ke satu VLAN disebut&hellip;", opsi: ["Port access", "Port trunk", "Uplink", "Port console"],
        jelas: "Port access anggota satu VLAN, frame ke PC tanpa tag." },
    { q: "Port yang membawa beberapa VLAN sekaligus dalam satu kabel disebut&hellip;", opsi: ["Trunk", "Access", "Loopback", "WAN"],
        jelas: "Trunk bawa banyak VLAN, tiap frame dikasih tag 802.1Q." },
    { q: "Standar pemberian tag VLAN pada frame Ethernet adalah&hellip;", opsi: ["IEEE 802.1Q", "IEEE 802.3", "IEEE 802.11", "IEEE 802.1X"],
        jelas: "802.3 = Ethernet, 802.11 = WiFi, 802.1X = autentikasi port. Tag VLAN pakai 802.1Q." },
    { q: "PVID pada port bridge MikroTik berfungsi untuk&hellip;", opsi: ["Menentukan VLAN bagi frame tanpa tag yang masuk ke port", "Membatasi bandwidth", "Memberi IP ke PC", "Mengaktifkan PoE"],
        jelas: "PVID = VLAN untuk frame tanpa tag yang masuk port." },
    { q: "Supaya router bisa jadi gateway VLAN di bridge VLAN filtering, bridge1 harus&hellip;", opsi: ["Dimasukkan sebagai tagged di tiap VLAN", "Dimatikan", "Diberi PVID 1", "Dijadikan DHCP client"],
        jelas: "bridge1 tagged bikin interface VLAN di atas bridge bisa nerima frame VLAN itu." },
    { q: "PC VLAN 10 dan VLAN 20 gak bisa saling ping sebelum ada inter-VLAN routing karena&hellip;", opsi: ["Beda jaringan dan beda broadcast domain", "Kabelnya rusak", "DNS belum diisi", "PC belum di-restart"],
        jelas: "Beda VLAN = beda network, butuh router (gateway)." },
    { q: "Langkah yang sebaiknya paling akhir supaya akses ke router gak hilang adalah&hellip;", opsi: ["Mengaktifkan vlan-filtering", "Membuat IP address", "Membuat DHCP server", "Membuat bridge"],
        jelas: "VLAN filtering dinyalakan terakhir, pakai Safe Mode." },
    { q: "Sebuah PC dapat IP 169.254.10.5. Artinya&hellip;", opsi: ["PC gak dapat IP dari DHCP server", "PC masuk VLAN guru", "Internet normal", "PC jadi gateway"],
        jelas: "169.254.x.x (APIPA) muncul kalau DHCP server gak jawab." },
    { q: "Setelah inter-VLAN routing aktif, cara membatasi siswa supaya gak bisa akses VLAN guru adalah&hellip;", opsi: ["Tambah aturan firewall filter di chain forward", "Matikan DHCP", "Ganti kabel", "Hapus NAT"],
        jelas: "Paket antar-VLAN lewat router, jadi dibatasi di chain forward." },
    { q: "Frame types yang pas untuk port trunk adalah&hellip;", opsi: ["admit only VLAN tagged", "admit only untagged and priority tagged", "admit all", "Gak perlu diatur"],
        jelas: "Trunk cuma bawa frame bertag." },
    { q: "PC2 Siswa dapat IP 192.168.10.x. Yang pertama dicek adalah&hellip;", opsi: ["PVID port ether3", "NAT masquerade", "DNS server", "Password Winbox"],
        jelas: "PC2 nyasar VLAN; VLAN frame tanpa tag ditentukan PVID port." },
    { q: "Waktu frame keluar dari port access ke PC, frame itu&hellip;", opsi: ["Tanpa tag", "Bertag sesuai VLAN-nya", "Bertag VLAN 1", "Dienkripsi switch"],
        jelas: "Port access melepas tag karena PC gak kenal tag." },
    { q: "Hop pertama tracert dari PC VLAN 20 (192.168.20.12) ke PC VLAN 10 adalah&hellip;", opsi: ["192.168.20.1", "192.168.10.1", "192.168.10.11", "8.8.8.8"],
        jelas: "Paket ke jaringan lain selalu ke gateway pengirim dulu." }
];

const QUIZ_SHORT = [
    { q: "Port yang membawa banyak VLAN sekaligus pakai tag disebut port&hellip;", terima: ["trunk", "port trunk", "trunking"], jelas: "Trunk." },
    { q: "Standar tag VLAN adalah IEEE&hellip;", terima: ["802.1q", "ieee 802.1q", "8021q", "802.1 q"], jelas: "IEEE 802.1Q." },
    { q: "Gateway untuk PC di VLAN 20 pada praktik adalah&hellip;", terima: ["192.168.20.1", "192.168.20.1/24"], jelas: "192.168.20.1, IP interface vlan20-siswa." },
    { q: "PC yang gagal dapat IP dari DHCP pakai alamat berawalan&hellip; (dua oktet pertama)", terima: ["169.254", "169.254.x.x", "169.254.0.0", "169.254.0.0/16"], jelas: "169.254.x.x (APIPA)." },
    { q: "Singkatan 4 huruf untuk VLAN yang dikasih ke frame tanpa tag yang masuk port adalah&hellip;", terima: ["pvid", "port vlan id"], jelas: "PVID (Port VLAN ID)." },
    { q: "Fitur Winbox yang membatalkan perubahan otomatis kalau koneksi ke router putus adalah&hellip;", terima: ["safe mode", "safemode", "mode aman"], jelas: "Safe Mode." },
    { q: "Satuan data di lapisan 2 (data link) yang dikasih tag VLAN disebut&hellip;", terima: ["frame", "frame ethernet", "ethernet frame"], jelas: "Frame." }
];
window.QUIZ_BANK = { mcq: QUIZ_MCQ, short: QUIZ_SHORT };

let quizT0 = 0;
let quizDone = false;

function quizBuild() {
    quizDone = false;
    const mcqIdx = shuffle(QUIZ_MCQ.map((_, i) => i)).slice(0, 10);
    const shortIdx = shuffle(QUIZ_SHORT.map((_, i) => i)).slice(0, 5);
    $("#quiz-mcq").innerHTML = mcqIdx.map((idx, n) => {
        const s = QUIZ_MCQ[idx];
        const order = shuffle(s.opsi.map((_, j) => j));
        return "<fieldset class=\"qbox\" data-mcq-id=\"" + idx + "\"><legend class=\"qtext\"><span class=\"qnum\">" + (n + 1) + "</span>" + s.q + "</legend><div class=\"opts\">" +
            order.map((j, k) => "<button type=\"button\" class=\"opt\" data-pick=\"" + j + "\" aria-pressed=\"false\"><span class=\"key\">" + "ABCD"[k] + "</span><span>" + s.opsi[j] + "</span></button>").join("") +
            "</div><div class=\"note\" aria-live=\"polite\"></div></fieldset>";
    }).join("");
    $("#quiz-short").innerHTML = shortIdx.map((idx, n) => {
        const s = QUIZ_SHORT[idx];
        return "<div class=\"qbox\" data-short-id=\"" + idx + "\"><p class=\"qtext\"><label for=\"short-" + idx + "\"><span class=\"qnum\">" + (11 + n) + "</span>" + s.q + "</label></p>" +
            "<div class=\"ans-row\"><input type=\"text\" id=\"short-" + idx + "\" autocomplete=\"off\" autocapitalize=\"off\" spellcheck=\"false\" placeholder=\"ketik jawaban\"></div><div class=\"note\" aria-live=\"polite\"></div></div>";
    }).join("");
    quizCount();
}

function quizCount() {
    const n = $$("#quiz-mcq .opt[aria-pressed=\"true\"]").length + $$("#quiz-short input").filter(i => i.value.trim()).length;
    $("#quiz-count").textContent = "Terjawab " + n + " dari 15.";
    return n;
}

function quizGradeMcq() {
    let right = 0;
    $$("#quiz-mcq [data-mcq-id]").forEach(f => {
        const s = QUIZ_MCQ[Number(f.dataset.mcqId)];
        const pick = $(".opt[aria-pressed=\"true\"]", f);
        const ok = !!pick && pick.dataset.pick === "0";
        if (ok) right++;
        $$(".opt", f).forEach(x => {
            x.disabled = true;
            if (x.dataset.pick === "0") x.classList.add("is-right");
            else if (x === pick) x.classList.add("is-wrong");
        });
        const lead = ok ? "<b class=\"ok-word\">Benar.</b> " : "<b class=\"bad-word\">" + (pick ? "Salah." : "Kosong.") + "</b> Jawaban: " + s.opsi[0] + ". ";
        setNote($(".note", f), ok ? "ok" : "bad", lead + s.jelas);
    });
    return right;
}

function quizGradeShort() {
    let right = 0;
    $$("#quiz-short [data-short-id]").forEach(k => {
        const s = QUIZ_SHORT[Number(k.dataset.shortId)];
        const inp = $("input", k);
        const ok = accept(inp.value, s.terima);
        if (ok) right++;
        inp.readOnly = true;
        inp.classList.add(ok ? "right" : "wrong");
        const lead = ok ? "<b class=\"ok-word\">Benar.</b> " : "<b class=\"bad-word\">" + (inp.value.trim() ? "Salah." : "Kosong.") + "</b> ";
        setNote($(".note", k), ok ? "ok" : "bad", lead + "Jawaban: " + s.jelas);
    });
    return right;
}

function quizFinish() {
    quizDone = true;
    const m = quizGradeMcq();
    const s = quizGradeShort();
    const score = Math.round((m + s) / 15 * 100);
    const secs = Math.round((Date.now() - quizT0) / 1000);
    edit(d => {
        if (!d.quiz || score >= d.quiz.score) d.quiz = { score, mcq: m, short: s, time: secs, date: new Date().toISOString().slice(0, 10) };
        d.quizLast = score;
    });
    $("#quiz-submit").disabled = true;
    $("#quiz-score").textContent = score;
    $("#quiz-sum").textContent = "PG benar " + m + "/10, isian benar " + s + "/5, waktu " + mmss(secs) + ". " +
        (score >= 86 ? "Mantap!" : score >= 75 ? "Udah lewat KKM 75." : "Belum KKM 75. Baca pembahasan, terus ulang.");
    beep(score >= 75 ? "win" : "bad");
    const res = $("#quiz-result");
    res.hidden = false;
    $("#quiz-form").before(res);
    res.focus();
    res.scrollIntoView({ behavior: moving() ? "smooth" : "auto" });
}

document.addEventListener("DOMContentLoaded", () => {
    const left = LEVELS.length - doneCount();
    if (left > 0) {
        $("#quiz-locked").hidden = false;
        $("#quiz-locked-msg").innerHTML = "Kuis kebuka setelah semua level beres. Kurang <b>" + left + " level</b> lagi.";
        return;
    }
    $("#quiz-intro").hidden = false;
    const best = load().quiz;
    if (best) $("#quiz-intro").insertAdjacentHTML("afterbegin", "<p class=\"note is-info\">Nilai terbaikmu: <b>" + best.score + "</b>. Boleh ulang, yang disimpan yang tertinggi.</p>");

    $("#quiz-mcq").addEventListener("click", e => {
        const b = e.target.closest(".opt");
        if (!b || quizDone) return;
        $$(".opt", b.parentNode).forEach(x => {
            x.setAttribute("aria-pressed", String(x === b));
            x.classList.toggle("is-picked", x === b);
        });
        beep("tap");
        quizCount();
    });
    $("#quiz-short").addEventListener("input", quizCount);

    $("#quiz-form").addEventListener("submit", e => {
        e.preventDefault();
        if (quizDone) return;
        const n = quizCount();
        if (n === 15) return quizFinish();
        modal({
            title: "Masih ada yang kosong",
            body: "<p>Baru " + n + " dari 15 yang dijawab. Yang kosong dihitung salah.</p>",
            buttons: [{ label: "Balik ngerjain", cls: "is-plain" }, { label: "Tetap kumpulkan", id: "m-force", act: () => { setTimeout(quizFinish, 0); } }]
        });
    });
    $("#quiz-start").addEventListener("click", () => {
        quizBuild();
        quizT0 = Date.now();
        $("#quiz-intro").hidden = true;
        $("#quiz-form").hidden = false;
        $("#quiz-mcq .opt").focus();
        beep("tap");
    });
    $("#quiz-again").addEventListener("click", () => {
        $("#quiz-result").hidden = true;
        $("#quiz-submit").disabled = false;
        quizBuild();
        quizT0 = Date.now();
        scrollTo(0, 0);
    });
});
