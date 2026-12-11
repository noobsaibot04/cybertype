# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# Global Instructions & Preferences
- Javoblarni har doim o'zbek tilida, sodda, aniq va texnik jihatdan mukammal ber.
- Muhit: MX Linux (Debian 13 trixie), 8 GB RAM. Og'ir servislarni zaruratsiz ishga tushirma.
- Asosiy texnologiyalar: Python (FastAPI, Uvicorn, WebSockets), HTML, CSS, JavaScript, Node.js, Dart/Flutter. (Java ishlatilmasin).
- Har bir o'zgarishdan oldin fayl tuzilmasini tekshir va ortiqcha izohlarsiz toza kod yoz.
- Har qanday amaliy topshiriq yoki o'zgarishlarni foydalanuvchidan ortiqcha tasdiqlash so'ramasdan to'g'ridan-to'g'ri bajar.

# Project Overview

**CyberType** — real-time onlayn tezyozuv (typing speed) o'quv platformasi. Hacker/Matritsa estetikasi bilan ishlangan. Foydalanuvchilar turli tillarda (UZ, EN, RU, DE, FR, ES) matn yozish tezligini (WPM) va aniqlikni o'lchaydi, natijalar leaderboardda saqlanadi.

# Architecture

```
cybertype/
├── beckend/
│ ├── main.py ← FastAPI asosiy server (REST API + static files mount)
│ ├── words.py ← So'z generatsiya moduli (6 til lug'ati, variantlar)
│ └── cybertype.db ← SQLite (avtomatik yaratiladi)
├── frontend/
│ ├── index.html ← Bitta sahifa (SPA, modallar bilan)
│ ├── app.js ← Barcha frontend logika (typing engine, auth, leaderboard, battle)
│ └── style.css ← Hacker tema (CSS custom properties)
```

## Backend (beckend/main.py)

- **FastAPI** + **SQLite** (pydantic model bilan validation)
- **REST API endpointlar:**
  - `POST /api/register` — foydalanuvchi ro'yxatdan o'tishi
  - `POST /api/login` — login
  - `POST /api/score` — natijani saqlash (WPM, accuracy)
  - `GET /api/leaderboard` — Top 50 reyting
  - `GET /api/words` — yozish uchun so'zlar generatsiya qilish (til, son, variantlar)
  - `POST /api/create-room` — battle xona yaratish (room_id)
  - `GET /` — index.html qaytaradi
- **rooms** dict — xotirada saqlanadi (production uchun Redis/DB kerak)
- **init_db()** — server ishga tushganda avtomatik jadval yaratadi

## Frontend (frontend/app.js)

- **SPA** — bitta sahifa, modallar (auth, leaderboard)
- **I18N** — 6 til uchun so'zlar obyekti (I18N)
- **Typing engine:**
  - `keydown` event listener orqali real-time yozish
  - Backspace: joriy so'zdan qaytish + oldingi so'zga qaytish
  - Space: keyingi so'zga o'tish
  - Extra harflar: so'z uzunligidan oshsa `extra-char` class bilan qizil ko'rsatiladi
  - Tab: qayta boshlash
- **Timer:** `setInterval` har 1 soniyada WPM hisoblaydi
- **Auth:** localStorage da `cybertype_user` saqlanadi
- **Battle:** room_id URL query orqali (WebSocket hali implement qilinmagan)

## Words Generator (beckend/words.py)

- 6 til: EN, UZ, RU, ES, DE, FR
- `generate_text()` funksiyasi:
  - `capitals` — 35% ehtimol bilan bosh harf
  - `punctuation` — 25% ehtimol bilan belgi
  - `symbols` — 22% ehtimol bilan @#$ va 10-99 oraliq raqam
  - Takrorlanishni oldini oladi (pool shuffle)

# Running the Project

## Backend ishga tushirish:

```bash
cd beckend
pip install fastapi uvicorn pydantic
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

## Frontend:

- Static fayllar FastAPI orqali xizmat ko'rsatiladi (`/static` mount)
- Alohida frontend server shart emas

# Key Points

- **Battle (real-time multiplayer)** hali WebSocket orqali implement qilinmagan — `rooms` dict faqat xona ID yaratadi, o'yinchi ulanishi yo'q
- **Parollar** — oddiy string sifatida saqlanadi (production uchun bcrypt kerak)
- **rooms** — xotirada saqlanadi (server qayta ishga tushganda yo'qoladi)
- **SQLite** — bir vaqtning o'zida bitta yozish uchun (concurrent write lock qilishi mumkin)
- **Frontend** — bitta katta `app.js` fayl (modullarga ajratish mumkin)
