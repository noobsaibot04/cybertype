const urlParams = new URLSearchParams(window.location.search);
const roomId = urlParams.get("room");

if (!roomId) {
    alert("Xona topilmadi! Bosh sahifaga qaytilmoqda.");
    window.location.href = "/";
}

document.getElementById("room-id-display").textContent = `Room: ${roomId}`;

let ws = null;
let words = [];
let wordIndex = 0;
let letterIndex = 0;
let startTimeMs = null;
let timerInterval = null;
let isRunning = false;
let correctChars = 0;
let totalTyped = 0;
let playerId = null;

const wordsEl = document.getElementById("words");
const timerEl = document.getElementById("timer");
const wordProgressEl = document.getElementById("word-progress");
const liveWpmEl = document.getElementById("live-wpm");

document.getElementById("join-room-btn").addEventListener("click", () => {
    document.getElementById("join-room-btn").classList.add("hidden");
    document.getElementById("room-status-text").textContent = "Xonaga ulanilmoqda, boshqa o'yinchilar kutilmoqda...";
    
    const wsProtocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${wsProtocol}//${window.location.host}/ws/${roomId}`;
    
    ws = new WebSocket(wsUrl);

    ws.onopen = () => {
        console.log("WebSocket connected to room:", roomId);
    };

    ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        if (data.type === "init") {
            playerId = data.player_id;
            words = data.words;
            // Lobbydan o'yin ekraniga o'tish
            document.getElementById("lobby-screen").classList.add("hidden");
            document.getElementById("typing-area").classList.remove("hidden");
            setupWords();
            startTimer();
        } else if (data.type === "progress") {
            updatePlayerTrack(data.player_id, data.progress, data.finished);
        } else if (data.type === "rematch") {
            // Rematch qayta boshlash
            window.location.reload();
        }
    };

    ws.onerror = () => {
        alert("Ulanishda xatolik yuz berdi!");
    };
});

function setupWords() {
    wordIndex = 0;
    letterIndex = 0;
    correctChars = 0;
    totalTyped = 0;
    isRunning = true;
    startTimeMs = Date.now();
    wordProgressEl.textContent = `0 / ${words.length}`;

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

document.addEventListener("keydown", (e) => {
    if (!isRunning) return;
    if (e.ctrlKey || e.altKey || e.metaKey) return;

    const currentWordEl = wordsEl.children[wordIndex];
    if (!currentWordEl) return;
    const currentWord = words[wordIndex];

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
            if (currentWordEl.children[letterIndex]) {
                currentWordEl.children[letterIndex].classList.add("current");
            }
        } else if (wordIndex > 0) {
            clearCurrentCaret();
            wordIndex--;
            const prevWordEl = wordsEl.children[wordIndex];
            prevWordEl.querySelectorAll(".extra-char").forEach(el => el.remove());
            letterIndex = prevWordEl.children.length;
            if (prevWordEl.children[letterIndex - 1]) {
                prevWordEl.children[letterIndex - 1].classList.add("current");
            }
            scrollToCurrentWord();
        }
        sendProgress();
        return;
    }

    if (e.key === " ") {
        e.preventDefault();
        if (letterIndex === 0) return;

        clearCurrentCaret();
        wordIndex++;
        letterIndex = 0;
        wordProgressEl.textContent = `${Math.min(wordIndex, words.length)} / ${words.length}`;

        if (wordIndex >= words.length) {
            finishBattle();
            return;
        }

        if (wordIndex < wordsEl.children.length) {
            wordsEl.children[wordIndex].children[0].classList.add("current");
            scrollToCurrentWord();
        }
        sendProgress();
        return;
    }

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
            const span = document.createElement("span");
            span.className = "letter incorrect extra-char";
            span.textContent = e.key;
            currentWordEl.appendChild(span);
            clearCurrentCaret();
            letterIndex++;
        }

        if (wordIndex === words.length - 1 && letterIndex === currentWord.length) {
            finishBattle();
        }
        sendProgress();
    }
});

function clearCurrentCaret() {
    document.querySelectorAll(".letter.current").forEach(p => p.classList.remove("current"));
}

function startTimer() {
    let timeLeft = 60;
    timerInterval = setInterval(() => {
        if (!isRunning) return;
        const elapsedSec = Math.max(1, Math.floor((Date.now() - startTimeMs) / 1000));
        const wpm = Math.round((correctChars / 5) / (elapsedSec / 60));
        liveWpmEl.textContent = `${wpm} WPM`;
        timeLeft--;
        timerEl.textContent = Math.max(0, timeLeft);
        if (timeLeft <= 0) {
            finishBattle();
        }
    }, 1000);
}

function sendProgress() {
    if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({
            type: "progress",
            progress: wordIndex,
            finished: wordIndex >= words.length
        }));
    }
}

function updatePlayerTrack(pId, progress, finished) {
    let tracksContainer = document.getElementById("battle-tracks");
    let pTrack = document.getElementById(`track-${pId}`);
    if (!pTrack) {
        pTrack = document.createElement("div");
        pTrack.id = `track-${pId}`;
        pTrack.className = "player-progress-bar";
        pTrack.innerHTML = `<span style="font-size:0.8rem; color:var(--text-dim);">Hacker (${pId === playerId ? "Siz" : pId})</span><div class="bar"><div class="fill" id="fill-${pId}" style="width: 0%"></div></div>`;
        tracksContainer.appendChild(pTrack);
    }
    const percent = Math.min(100, Math.round((progress / words.length) * 100));
    document.getElementById(`fill-${pId}`).style.width = `${percent}%`;
}

function finishBattle() {
    if (!isRunning) return;
    isRunning = false;
    clearInterval(timerInterval);

    const elapsedSec = Math.max(1, (Date.now() - startTimeMs) / 1000);
    const finalWpm = Math.round((correctChars / 5) / (elapsedSec / 60));
    const accuracy = totalTyped > 0 ? Math.round((correctChars / totalTyped) * 100) : 100;

    document.getElementById("typing-area").classList.add("hidden");
    document.getElementById("result-screen").classList.remove("hidden");
    document.getElementById("final-wpm").textContent = finalWpm;
    document.getElementById("final-acc").textContent = `${accuracy}%`;

    sendProgress();
}

document.getElementById("rematch-btn").addEventListener("click", () => {
    if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: "rematch" }));
    }
});
