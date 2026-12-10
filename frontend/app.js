const I18N = {
    uz: {
        time: "Vaqt",
        words: "So'zlar",
        battle: "+ Battle",
        roomLink: "Xona havolasi:",
        copy: "Nusxalash",
        copied: "Nusxalandi!",
        hintPrefix: "Qayta boshlash uchun",
        hintSuffix: "ni bosing",
        accuracy: "ANIQLIK",
        restart: "Qayta boshlash",
        guest: "Mehmon"
    },
    en: {
        time: "Time",
        words: "Words",
        battle: "+ Battle",
        roomLink: "Room link:",
        copy: "Copy",
        copied: "Copied!",
        hintPrefix: "Press",
        hintSuffix: "to restart",
        accuracy: "ACCURACY",
        restart: "Restart",
        guest: "Guest"
    },
    ru: {
        time: "Время",
        words: "Слова",
        battle: "+ Дуэль",
        roomLink: "Ссылка комнаты:",
        copy: "Копировать",
        copied: "Скопировано!",
        hintPrefix: "Нажмите",
        hintSuffix: "для рестарта",
        accuracy: "ТОЧНОСТЬ",
        restart: "Заново",
        guest: "Гость"
    },
    de: {
        time: "Zeit",
        words: "Wörter",
        battle: "+ Duell",
        roomLink: "Raum-Link:",
        copy: "Kopieren",
        copied: "Kopiert!",
        hintPrefix: "Drücken Sie",
        hintSuffix: "zum Neustarten",
        accuracy: "GENAUIGKEIT",
        restart: "Neustart",
        guest: "Gast"
    },
    fr: {
        time: "Temps",
        words: "Mots",
        battle: "+ Bataille",
        roomLink: "Lien de salon:",
        copy: "Copier",
        copied: "Copié!",
        hintPrefix: "Appuyez sur",
        hintSuffix: "pour recommencer",
        accuracy: "PRÉCISION",
        restart: "Recommencer",
        guest: "Invité"
    },
    es: {
        time: "Tiempo",
        words: "Palabras",
        battle: "+ Batalla",
        roomLink: "Enlace:",
        copy: "Copiar",
        copied: "¡Copiado!",
        hintPrefix: "Presiona",
        hintSuffix: "para reiniciar",
        accuracy: "PRECISIÓN",
        restart: "Reiniciar",
        guest: "Invitado"
    }
};

let lang = "uz";
let modeType = "time";
let selectedAmount = 30;
let optCaps = false;
let optPunct = false;
let optSym = false;

let words = [];
let wordIndex = 0;
let letterIndex = 0;
let timeLeft = 30;
let timerInterval = null;
let startTimeMs = null;
let isRunning = false;
let correctChars = 0;
let totalTyped = 0;

let currentUser = localStorage.getItem("cybertype_user") || null;

const wordsEl = document.getElementById("words");
const timerEl = document.getElementById("timer");
const wordProgressEl = document.getElementById("word-progress");
const liveWpmEl = document.getElementById("live-wpm");

window.addEventListener("DOMContentLoaded", () => {
    applyLanguage();
    renderAmountButtons();
    updateUserDisplay();
    loadWords();

    // Til tanlash select
    const langSelect = document.getElementById("lang-select");
    if (langSelect) {
        langSelect.value = lang;
        langSelect.addEventListener("change", (e) => {
            lang = e.target.value;
            applyLanguage();
            loadWords();
        });
    }

    // Modal oynalar
    const authModal = document.getElementById("auth-modal");
    const lbModal = document.getElementById("leaderboard-modal");

    document.getElementById("nav-auth").addEventListener("click", () => {
        if (currentUser) {
            if (confirm(`Hisobdan chiqish (${currentUser})?`)) {
                currentUser = null;
                localStorage.removeItem("cybertype_user");
                updateUserDisplay();
            }
        } else {
            authModal.classList.remove("hidden");
        }
    });

    document.getElementById("close-auth").addEventListener("click", () => authModal.classList.add("hidden"));
    document.getElementById("close-lb").addEventListener("click", () => lbModal.classList.add("hidden"));

    document.getElementById("nav-leaderboard").addEventListener("click", async () => {
        lbModal.classList.remove("hidden");
        await fetchLeaderboard();
    });

    // Auth tugmalari
    document.getElementById("login-btn").addEventListener("click", () => handleAuth("login"));
    document.getElementById("register-btn").addEventListener("click", () => handleAuth("register"));

    // Battle / Room tugmasi
    document.getElementById("create-room-btn").addEventListener("click", async () => {
        const params = new URLSearchParams({
            lang: lang,
            count: modeType === "words" ? selectedAmount : 40,
            capitals: optCaps,
            punctuation: optPunct,
            symbols: optSym
        });
        try {
            const res = await fetch(`/api/create-room?${params.toString()}`, { method: "POST" });
            const data = await res.json();
            const panel = document.getElementById("battle-panel");
            const linkInput = document.getElementById("room-link");
            panel.classList.remove("hidden");
            const roomUrl = `${window.location.origin}/?room=${data.room_id}`;
            linkInput.value = roomUrl;
            window.history.pushState({}, "", `/?room=${data.room_id}`);
        } catch (err) {
            alert("Xona yaratishda xatolik yuz berdi!");
        }
    });

    document.getElementById("copy-link-btn").addEventListener("click", () => {
        const linkInput = document.getElementById("room-link");
        linkInput.select();
        document.execCommand("copy");
        document.getElementById("copy-link-btn").textContent = I18N[lang].copied || "Nusxalandi!";
        setTimeout(() => {
            document.getElementById("copy-link-btn").textContent = I18N[lang].copy || "Nusxalash";
        }, 2000);
    });

    // Qayta boshlash
    document.getElementById("restart-btn").addEventListener("click", () => {
        loadWords();
    });

    // Rejim tugmalari (Time / Words)
    document.querySelectorAll(".type-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            document.querySelectorAll(".type-btn").forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            modeType = btn.dataset.type;
            renderAmountButtons();
            loadWords();
        });
    });

    // Parametrlar (A-Z, .,!, #@9)
    document.getElementById("opt-caps").addEventListener("click", (e) => {
        optCaps = !optCaps;
        e.target.classList.toggle("active", optCaps);
        loadWords();
    });

    document.getElementById("opt-punct").addEventListener("click", (e) => {
        optPunct = !optPunct;
        e.target.classList.toggle("active", optPunct);
        loadWords();
    });

    document.getElementById("opt-sym").addEventListener("click", (e) => {
        optSym = !optSym;
        e.target.classList.toggle("active", optSym);
        loadWords();
    });
});

function applyLanguage() {
    const t = I18N[lang] || I18N.en;
    document.getElementById("t-time").textContent = t.time;
    document.getElementById("t-words").textContent = t.words;
    document.getElementById("create-room-btn").textContent = t.battle;
    document.getElementById("room-label").textContent = t.roomLink;
    document.getElementById("copy-link-btn").textContent = t.copy;
    document.getElementById("acc-label").textContent = t.accuracy;
    document.getElementById("restart-btn").textContent = t.restart;
    document.getElementById("hint-text").innerHTML =
        `${t.hintPrefix} <span>Tab</span> ${t.hintSuffix}`;
    updateUserDisplay();
}

function updateUserDisplay() {
    const display = document.getElementById("current-user-display");
    const authLabel = document.getElementById("auth-label");
    const guestText = I18N[lang].guest || "Guest";
    if (currentUser) {
        display.textContent = `Hacker: ${currentUser}`;
        authLabel.textContent = currentUser;
    } else {
        display.textContent = `${guestText}`;
        authLabel.textContent = lang === "uz" ? "Kirish" : "Login";
    }
}

async function handleAuth(action) {
    const username = document.getElementById("auth-user").value.trim();
    const password = document.getElementById("auth-pass").value.trim();
    const errEl = document.getElementById("auth-error");
    errEl.textContent = "";

    if (!username || !password) {
        errEl.textContent = "Nickname va parolni kiriting!";
        return;
    }

    try {
        const res = await fetch(`/api/${action}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password })
        });
        const data = await res.json();
        if (!res.ok) {
            throw new Error(data.detail || "Xatolik yuz berdi");
        }
        currentUser = data.username;
        localStorage.setItem("cybertype_user", currentUser);
        updateUserDisplay();
        document.getElementById("auth-modal").classList.add("hidden");
        document.getElementById("auth-user").value = "";
        document.getElementById("auth-pass").value = "";
    } catch (err) {
        errEl.textContent = err.message;
    }
}

async function fetchLeaderboard() {
    const tbody = document.getElementById("lb-body");
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;">Yuklanmoqda...</td></tr>`;
    try {
        const res = await fetch("/api/leaderboard");
        const data = await res.json();
        if (data.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;">Hozircha natijalar yo'q</td></tr>`;
            return;
        }
        tbody.innerHTML = data.map((row, idx) => `
            <tr>
                <td>${idx + 1}</td>
                <td><b>${escapeHtml(row.username)}</b></td>
                <td><span style="color: var(--text-correct); font-weight: 600;">${row.wpm}</span> WPM</td>
                <td>${row.accuracy}%</td>
                <td>${row.date.split("T")[0]}</td>
            </tr>
        `).join("");
    } catch (e) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; color: var(--text-error);">Xatolik yuz berdi</td></tr>`;
    }
}

function renderAmountButtons() {
    const group = document.getElementById("amount-group");
    const values = modeType === "time" ? [15, 30, 60] : [10, 25, 50];
    if (!values.includes(selectedAmount)) {
        selectedAmount = values[1];
    }

    group.innerHTML = values.map(v => `
        <button class="val-btn ${v === selectedAmount ? "active" : ""}" data-val="${v}">${v}</button>
    `).join("");

    group.querySelectorAll(".val-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            selectedAmount = parseInt(btn.dataset.val, 10);
            renderAmountButtons();
            loadWords();
        });
    });
}

async function loadWords() {
    const fetchCount = modeType === "words" ? selectedAmount : 70;
    const params = new URLSearchParams({
        lang: lang,
        count: fetchCount,
        capitals: optCaps,
        punctuation: optPunct,
        symbols: optSym
    });
    const res = await fetch(`/api/words?${params.toString()}`);
    const data = await res.json();
    setupWords(data.words);
}

function setupWords(wordList) {
    words = wordList;
    wordIndex = 0;
    letterIndex = 0;
    correctChars = 0;
    totalTyped = 0;
    isRunning = false;
    startTimeMs = null;
    clearInterval(timerInterval);
    wordsEl.style.transform = "translateY(0)";
    liveWpmEl.textContent = "0 WPM";

    if (modeType === "time") {
        timeLeft = selectedAmount;
        timerEl.textContent = timeLeft;
        timerEl.classList.remove("hidden");
        wordProgressEl.classList.add("hidden");
    } else {
        timerEl.classList.add("hidden");
        wordProgressEl.textContent = `0 / ${words.length}`;
        wordProgressEl.classList.remove("hidden");
    }

    document.getElementById("typing-area").classList.remove("hidden");
    document.getElementById("result-screen").classList.add("hidden");

    wordsEl.innerHTML = words.map((word, wIdx) => {
        const letters = word.split("").map((char, lIdx) => {
            const currentClass = (wIdx === 0 && lIdx === 0) ? "current" : "";
            return `<span class="letter ${currentClass}">${escapeHtml(char)}</span>`;
        }).join("");
        return `<div class="word">${letters}</div>`;
    }).join("");
}

function escapeHtml(ch) {
    const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
    return map[ch] || ch;
}

function scrollToCurrentWord() {
    const el = wordsEl.children[wordIndex];
    if (!el) return;
    const top = el.offsetTop;
    if (top > 40) {
        wordsEl.style.transform = `translateY(-${top - 38}px)`;
    } else {
        wordsEl.style.transform = "translateY(0)";
    }
}

// Klaviatura orqali yozish logikasi (Monkeytype uslubi + Extra/Incorrect qizil harflar)
document.addEventListener("keydown", (e) => {
    // Agar modal oyna ochiq bo'lsa, typingni to'xtatish
    if (!document.getElementById("auth-modal").classList.contains("hidden")) return;
    if (!document.getElementById("leaderboard-modal").classList.contains("hidden")) return;

    if (e.key === "Tab") {
        e.preventDefault();
        loadWords();
        return;
    }

    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (!document.getElementById("result-screen").classList.contains("hidden")) return;

    const currentWordEl = wordsEl.children[wordIndex];
    if (!currentWordEl) return;
    const currentWord = words[wordIndex];

    if (!isRunning && e.key.length === 1) {
        isRunning = true;
        startTimeMs = Date.now();
        startTimer();
    }

    // Backspace
    if (e.key === "Backspace") {
        e.preventDefault();
        if (letterIndex > 0) {
            clearCurrentCaret();
            letterIndex--;
            const letterEl = currentWordEl.children[letterIndex];
            if (letterEl) {
                letterEl.classList.remove("correct", "incorrect", "extra");
                if (letterEl.classList.contains("extra-char")) {
                    letterEl.remove();
                }
            }
            // Joriy kursorni o'rnatish
            if (currentWordEl.children[letterIndex]) {
                currentWordEl.children[letterIndex].classList.add("current");
            }
        } else if (wordIndex > 0) {
            // Oldingi so'z oxiriga qaytish
            clearCurrentCaret();
            wordIndex--;
            const prevWordEl = wordsEl.children[wordIndex];
            // Ortiqcha (extra) harflarni tozalash
            const extraEls = prevWordEl.querySelectorAll(".extra-char");
            extraEls.forEach(el => el.remove());

            letterIndex = prevWordEl.children.length;
            if (prevWordEl.children[letterIndex - 1]) {
                prevWordEl.children[letterIndex - 1].classList.add("current");
            }
            scrollToCurrentWord();
            if (modeType === "words") {
                wordProgressEl.textContent = `${wordIndex} / ${words.length}`;
            }
        }
        return;
    }

    // Space (Keyingi so'zga o'tish)
    if (e.key === " ") {
        e.preventDefault();
        if (letterIndex === 0) return; // Bo'sh joy bosishdan boshlasa o'tmaydi

        clearCurrentCaret();
        wordIndex++;
        letterIndex = 0;

        if (modeType === "words") {
            wordProgressEl.textContent = `${Math.min(wordIndex, words.length)} / ${words.length}`;
            if (wordIndex >= words.length) {
                const elapsedSec = Math.max(1, (Date.now() - startTimeMs) / 1000);
                const finalWpm = Math.round((correctChars / 5) / (elapsedSec / 60));
                finishTest(finalWpm);
                return;
            }
        }

        if (wordIndex < wordsEl.children.length) {
            wordsEl.children[wordIndex].children[0].classList.add("current");
            scrollToCurrentWord();
        } else {
            const elapsedSec = Math.max(1, (Date.now() - startTimeMs) / 1000);
            const finalWpm = Math.round((correctChars / 5) / (elapsedSec / 60));
            finishTest(finalWpm);
        }
        return;
    }

    // Oddiy harf kiritish
    if (e.key.length === 1) {
        totalTyped++;
        if (letterIndex < currentWord.length) {
            const letterEl = currentWordEl.children[letterIndex];
            if (e.key === currentWord[letterIndex]) {
                letterEl.classList.add("correct");
                correctChars++;
            } else {
                letterEl.classList.add("incorrect");
            }
            clearCurrentCaret();
            letterIndex++;
            if (letterIndex < currentWordEl.children.length) {
                currentWordEl.children[letterIndex].classList.add("current");
            }
        } else {
            // So'z uzunligidan oshib ketgan ortiqcha (extra) harflar
            const span = document.createElement("span");
            span.className = "letter incorrect extra-char";
            span.textContent = e.key;
            currentWordEl.appendChild(span);
            clearCurrentCaret();
            letterIndex++;
        }

        if (modeType === "words" && wordIndex === words.length - 1 && letterIndex === currentWord.length) {
            const elapsedSec = Math.max(1, (Date.now() - startTimeMs) / 1000);
            const finalWpm = Math.round((correctChars / 5) / (elapsedSec / 60));
            finishTest(finalWpm);
        }

        if (ws && ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ progress: wordIndex }));
        }
    }
});

function clearCurrentCaret() {
    const prev = document.querySelectorAll(".letter.current");
    prev.forEach(p => p.classList.remove("current"));
}

function startTimer() {
    timerInterval = setInterval(() => {
        const elapsedSec = Math.max(1, Math.floor((Date.now() - startTimeMs) / 1000));
        const wpm = Math.round((correctChars / 5) / (elapsedSec / 60));
        liveWpmEl.textContent = `${wpm} WPM`;

        if (modeType === "time") {
            timeLeft--;
            timerEl.textContent = Math.max(0, timeLeft);
            if (timeLeft <= 0) {
                finishTest(wpm);
            }
        }
    }, 1000);
}

function finishTest(finalWpm) {
    clearInterval(timerInterval);
    isRunning = false;
    const accuracy = totalTyped > 0 ? Math.round((correctChars / totalTyped) * 100) : 100;

    document.getElementById("typing-area").classList.add("hidden");
    document.getElementById("result-screen").classList.remove("hidden");
    document.getElementById("final-wpm").textContent = finalWpm;
    document.getElementById("final-acc").textContent = `${accuracy}%`;

    if (currentUser) {
        fetch("/api/score", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                username: currentUser,
                wpm: finalWpm,
                accuracy: accuracy
            })
        }).catch(() => {});
    }
}

// WebSocket Battle Ulanishi
let ws = null;
const urlParams = new URLSearchParams(window.location.search);
const activeRoomId = urlParams.get("room");

if (activeRoomId) {
    const panel = document.getElementById("battle-panel");
    const linkInput = document.getElementById("room-link");
    panel.classList.remove("hidden");
    linkInput.value = window.location.href;

    const wsProtocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${wsProtocol}//${window.location.host}/ws/${activeRoomId}`;
    
    ws = new WebSocket(wsUrl);

    ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        if (data.type === "init") {
            setupWords(data.words);
        } else if (data.type === "progress") {
            updatePlayerTrack(data.player, data.progress);
        }
    };
}

function updatePlayerTrack(playerId, progress) {
    let track = document.getElementById("players-track");
    let pEl = document.getElementById(`player-${playerId}`);
    if (!pEl) {
        pEl = document.createElement("div");
        pEl.id = `player-${playerId}`;
        pEl.className = "player-progress-bar";
        pEl.innerHTML = `<span>Hacker ${playerId}</span><div class="bar"><div class="fill" style="width: 0%"></div></div>`;
        track.appendChild(pEl);
    }
    const percent = Math.min(100, Math.round((progress / words.length) * 100));
    pEl.querySelector(".fill").style.width = `${percent}%`;
}
