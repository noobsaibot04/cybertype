import sqlite3
import uuid
import random
import string
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
from words import generate_text

app = FastAPI()

app.mount("/static", StaticFiles(directory="../frontend"), name="static")

DB_NAME = "cybertype.db"

def init_db():
    conn = sqlite3.connect(DB_NAME)
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL
        )
    """)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS scores (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL,
            wpm INTEGER NOT NULL,
            accuracy INTEGER NOT NULL,
            date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    conn.commit()
    conn.close()

init_db()

class UserRegister(BaseModel):
    username: str
    password: str

class ScoreSubmit(BaseModel):
    username: str
    wpm: int
    accuracy: int

rooms: dict = {}

@app.get("/")
async def get_index():
    return FileResponse("../frontend/index.html")

@app.post("/api/register")
async def register_user(user: UserRegister):
    username = user.username.strip()
    if not username or not user.password:
        raise HTTPException(status_code=400, detail="Nickname va parol bo'sh bo'lmasligi kerak!")

    conn = sqlite3.connect(DB_NAME)
    cursor = conn.cursor()

    # Check if username already exists
    cursor.execute("SELECT id FROM users WHERE username = ?", (username,))
    existing = cursor.fetchone()
    if existing:
        conn.close()
        raise HTTPException(status_code=400, detail="Bu nickname allaqachon band! Boshqa tanlang.")

    try:
        cursor.execute("INSERT INTO users (username, password) VALUES (?, ?)", (username, user.password))
        conn.commit()
    except Exception as e:
        conn.close()
        raise HTTPException(status_code=400, detail="Ro'yxatdan o'tishda xatolik!")
    finally:
        conn.close()

    return {"status": "success", "username": username}

@app.post("/api/login")
async def login_user(user: UserRegister):
    conn = sqlite3.connect(DB_NAME)
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM users WHERE username = ? AND password = ?", (user.username.strip(), user.password))
    row = cursor.fetchone()
    conn.close()
    if not row:
        raise HTTPException(status_code=400, detail="Noto'g'ri nickname yoki parol!")
    return {"status": "success", "username": user.username.strip()}

@app.post("/api/score")
async def save_score(score: ScoreSubmit):
    conn = sqlite3.connect(DB_NAME)
    cursor = conn.cursor()
    cursor.execute("INSERT INTO scores (username, wpm, accuracy) VALUES (?, ?, ?)", (score.username, score.wpm, score.accuracy))
    conn.commit()
    conn.close()
    return {"status": "saved"}

@app.get("/api/leaderboard")
async def get_leaderboard():
    conn = sqlite3.connect(DB_NAME)
    cursor = conn.cursor()
    # Top 50 unique best scores per user or just overall top records
    cursor.execute("SELECT username, wpm, accuracy, date FROM scores ORDER BY wpm DESC, accuracy DESC LIMIT 50")
    rows = cursor.fetchall()
    conn.close()
    return [
        {"username": r[0], "wpm": r[1], "accuracy": r[2], "date": r[3]} for r in rows
    ]

@app.get("/api/words")
async def get_solo_words(
    lang: str = "en",
    count: int = 50,
    capitals: bool = False,
    punctuation: bool = False,
    symbols: bool = False,
):
    safe_count = max(5, min(count, 200))
    return {
        "words": generate_text(
            lang=lang,
            word_count=safe_count,
            capitals=capitals,
            punctuation=punctuation,
            symbols=symbols,
        )
    }

@app.post("/api/create-room")
async def create_room(
    lang: str = "en",
    count: int = 40,
    capitals: bool = False,
    punctuation: bool = False,
    symbols: bool = False,
):
    room_id = uuid.uuid4().hex[:6]
    safe_count = max(5, min(count, 200))
    rooms[room_id] = {
        "words": generate_text(
            lang=lang,
            word_count=safe_count,
            capitals=capitals,
            punctuation=punctuation,
            symbols=symbols,
        ),
        "players": {},
    }
    return {"room_id": room_id}
