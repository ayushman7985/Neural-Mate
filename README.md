# Neural Mate

An interactive chess game where you play against an AI engine. Pick a
difficulty, choose your color, and play — no login or account required.

- **Backend:** Python + FastAPI, with a `python-chess` based engine
  (minimax + alpha-beta pruning, depth scaled by difficulty).
- **Frontend:** React (Vite) with an interactive drag-and-drop / click-to-move
  board (`react-chessboard` + `chess.js`).

```
che/
├── backend/      # FastAPI server + chess AI
│   ├── main.py
│   ├── chess_ai.py
│   └── requirements.txt
└── frontend/     # React + Vite app
    ├── src/
    ├── index.html
    └── package.json
```

## Prerequisites

- Python 3.10+
- Node.js 18+

## 1. Run the backend

```bash
cd backend
python -m venv .venv
# Windows (PowerShell)
.venv\Scripts\Activate.ps1
# macOS / Linux
# source .venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

The API is now at `http://localhost:8000` (interactive docs at `/docs`).

## 2. Run the frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the URL Vite prints (default `http://localhost:5173`). During development
the frontend proxies `/api` requests to the backend on port 8000, so make sure
the backend is running.

## How to play

1. On the start screen, choose a **difficulty** (Easy / Medium / Hard) and the
   **color** you want to play.
2. Click **Start Game**.
3. Move pieces by dragging, or click a piece then click a highlighted square.
4. The AI replies automatically. Use **Restart** to replay with the same
   settings, or **New Game** to return to the menu.

> Pawn promotions auto-promote to a queen.

## API overview

| Method | Endpoint           | Description                                  |
| ------ | ------------------ | -------------------------------------------- |
| GET    | `/`                | Health check.                                |
| GET    | `/api/difficulties`| List available difficulty levels.            |
| POST   | `/api/new-game`    | Returns the starting position (FEN).         |
| POST   | `/api/ai-move`     | Given a FEN + difficulty, returns the AI move and resulting position. |

The server is stateless: the board position is passed as a FEN string on every
request, so no database or session is needed.
