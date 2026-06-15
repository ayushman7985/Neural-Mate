"""FastAPI backend for Neural Mate (AI chess game).

The backend is the source of truth for the chess rules. It validates the
player's move, then replies with the AI's move. Game state is passed back and
forth as a FEN string so the server stays completely stateless - no login,
sessions, or database required.
"""

from __future__ import annotations

import chess
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from chess_ai import DIFFICULTY_DEPTH, select_best_move

app = FastAPI(title="Neural Mate", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

START_FEN = chess.STARTING_FEN


class NewGameResponse(BaseModel):
    fen: str
    turn: str


class AiMoveRequest(BaseModel):
    fen: str = Field(..., description="Current position in FEN notation.")
    difficulty: str = Field(default="medium", description="easy, medium, or hard.")


class MoveInfo(BaseModel):
    from_square: str
    to_square: str
    promotion: str | None
    san: str
    uci: str


class GameStatus(BaseModel):
    is_game_over: bool
    in_check: bool
    result: str | None = None
    winner: str | None = None
    reason: str | None = None


class AiMoveResponse(BaseModel):
    fen: str
    ai_move: MoveInfo | None
    status: GameStatus


def _build_status(board: chess.Board) -> GameStatus:
    """Inspect the board and describe the current game state."""
    in_check = board.is_check()

    if not board.is_game_over():
        return GameStatus(is_game_over=False, in_check=in_check)

    winner: str | None = None
    reason = "game over"

    if board.is_checkmate():
        # The side to move has been checkmated, so the other side won.
        winner = "black" if board.turn == chess.WHITE else "white"
        reason = "checkmate"
    elif board.is_stalemate():
        reason = "stalemate"
    elif board.is_insufficient_material():
        reason = "insufficient material"
    elif board.is_seventyfive_moves():
        reason = "75-move rule"
    elif board.is_fivefold_repetition():
        reason = "fivefold repetition"

    return GameStatus(
        is_game_over=True,
        in_check=in_check,
        result=board.result(),
        winner=winner,
        reason=reason,
    )


def _move_info(board_before: chess.Board, move: chess.Move) -> MoveInfo:
    """Build a MoveInfo, capturing SAN before the move is applied."""
    san = board_before.san(move)
    promotion = chess.piece_symbol(move.promotion) if move.promotion else None
    return MoveInfo(
        from_square=chess.square_name(move.from_square),
        to_square=chess.square_name(move.to_square),
        promotion=promotion,
        san=san,
        uci=move.uci(),
    )


@app.get("/")
def health() -> dict:
    return {"status": "ok", "service": "Neural Mate"}


@app.get("/api/difficulties")
def difficulties() -> dict:
    return {"difficulties": list(DIFFICULTY_DEPTH.keys())}


@app.post("/api/new-game", response_model=NewGameResponse)
def new_game() -> NewGameResponse:
    board = chess.Board()
    return NewGameResponse(fen=board.fen(), turn="white")


@app.post("/api/ai-move", response_model=AiMoveResponse)
def ai_move(request: AiMoveRequest) -> AiMoveResponse:
    """Compute the engine's move for whichever side is to play in the FEN."""
    try:
        board = chess.Board(request.fen)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=f"Invalid FEN: {exc}") from exc

    if board.is_game_over():
        # Nothing to do - just report the final status.
        return AiMoveResponse(
            fen=board.fen(), ai_move=None, status=_build_status(board)
        )

    move = select_best_move(board, request.difficulty)
    move_info = None
    if move is not None:
        move_info = _move_info(board, move)
        board.push(move)

    return AiMoveResponse(
        fen=board.fen(), ai_move=move_info, status=_build_status(board)
    )
