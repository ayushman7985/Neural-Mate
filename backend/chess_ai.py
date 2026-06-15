"""Simple chess AI based on minimax with alpha-beta pruning.

The strength of the engine is controlled by a search depth that maps to the
difficulty levels exposed by the API. No external chess engine binary is
required - everything is computed with python-chess and the evaluation below.
"""

from __future__ import annotations

import random

import chess

# Material value of each piece type (in centipawns).
PIECE_VALUES = {
    chess.PAWN: 100,
    chess.KNIGHT: 320,
    chess.BISHOP: 330,
    chess.ROOK: 500,
    chess.QUEEN: 900,
    chess.KING: 20000,
}

# Piece-square tables encourage good piece placement. Values are from white's
# perspective (square a1 = index 0) and are mirrored for black.
PAWN_TABLE = [
    0, 0, 0, 0, 0, 0, 0, 0,
    5, 10, 10, -20, -20, 10, 10, 5,
    5, -5, -10, 0, 0, -10, -5, 5,
    0, 0, 0, 20, 20, 0, 0, 0,
    5, 5, 10, 25, 25, 10, 5, 5,
    10, 10, 20, 30, 30, 20, 10, 10,
    50, 50, 50, 50, 50, 50, 50, 50,
    0, 0, 0, 0, 0, 0, 0, 0,
]

KNIGHT_TABLE = [
    -50, -40, -30, -30, -30, -30, -40, -50,
    -40, -20, 0, 5, 5, 0, -20, -40,
    -30, 5, 10, 15, 15, 10, 5, -30,
    -30, 0, 15, 20, 20, 15, 0, -30,
    -30, 5, 15, 20, 20, 15, 5, -30,
    -30, 0, 10, 15, 15, 10, 0, -30,
    -40, -20, 0, 0, 0, 0, -20, -40,
    -50, -40, -30, -30, -30, -30, -40, -50,
]

BISHOP_TABLE = [
    -20, -10, -10, -10, -10, -10, -10, -20,
    -10, 5, 0, 0, 0, 0, 5, -10,
    -10, 10, 10, 10, 10, 10, 10, -10,
    -10, 0, 10, 10, 10, 10, 0, -10,
    -10, 5, 5, 10, 10, 5, 5, -10,
    -10, 0, 5, 10, 10, 5, 0, -10,
    -10, 0, 0, 0, 0, 0, 0, -10,
    -20, -10, -10, -10, -10, -10, -10, -20,
]

ROOK_TABLE = [
    0, 0, 0, 5, 5, 0, 0, 0,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    5, 10, 10, 10, 10, 10, 10, 5,
    0, 0, 0, 0, 0, 0, 0, 0,
]

QUEEN_TABLE = [
    -20, -10, -10, -5, -5, -10, -10, -20,
    -10, 0, 5, 0, 0, 0, 0, -10,
    -10, 5, 5, 5, 5, 5, 0, -10,
    0, 0, 5, 5, 5, 5, 0, -5,
    -5, 0, 5, 5, 5, 5, 0, -5,
    -10, 0, 5, 5, 5, 5, 0, -10,
    -10, 0, 0, 0, 0, 0, 0, -10,
    -20, -10, -10, -5, -5, -10, -10, -20,
]

KING_TABLE = [
    20, 30, 10, 0, 0, 10, 30, 20,
    20, 20, 0, 0, 0, 0, 20, 20,
    -10, -20, -20, -20, -20, -20, -20, -10,
    -20, -30, -30, -40, -40, -30, -30, -20,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
]

PIECE_SQUARE_TABLES = {
    chess.PAWN: PAWN_TABLE,
    chess.KNIGHT: KNIGHT_TABLE,
    chess.BISHOP: BISHOP_TABLE,
    chess.ROOK: ROOK_TABLE,
    chess.QUEEN: QUEEN_TABLE,
    chess.KING: KING_TABLE,
}

# Maps a difficulty string to a search depth.
DIFFICULTY_DEPTH = {
    "easy": 1,
    "medium": 2,
    "hard": 3,
}

CHECKMATE_SCORE = 1_000_000


def evaluate_board(board: chess.Board) -> int:
    """Return a static evaluation of the board from white's perspective."""
    if board.is_checkmate():
        # Side to move is checkmated, so it is bad for them.
        return -CHECKMATE_SCORE if board.turn == chess.WHITE else CHECKMATE_SCORE
    if board.is_stalemate() or board.is_insufficient_material():
        return 0

    score = 0
    for square, piece in board.piece_map().items():
        value = PIECE_VALUES[piece.piece_type]
        table = PIECE_SQUARE_TABLES[piece.piece_type]
        if piece.color == chess.WHITE:
            score += value + table[square]
        else:
            # Mirror the square vertically for black.
            score -= value + table[chess.square_mirror(square)]
    return score


def _minimax(board: chess.Board, depth: int, alpha: int, beta: int, maximizing: bool) -> int:
    if depth == 0 or board.is_game_over():
        return evaluate_board(board)

    if maximizing:
        best = -CHECKMATE_SCORE * 2
        for move in board.legal_moves:
            board.push(move)
            best = max(best, _minimax(board, depth - 1, alpha, beta, False))
            board.pop()
            alpha = max(alpha, best)
            if beta <= alpha:
                break
        return best

    best = CHECKMATE_SCORE * 2
    for move in board.legal_moves:
        board.push(move)
        best = min(best, _minimax(board, depth - 1, alpha, beta, True))
        board.pop()
        beta = min(beta, best)
        if beta <= alpha:
            break
    return best


def select_best_move(board: chess.Board, difficulty: str = "medium") -> chess.Move | None:
    """Pick a move for the side to move based on the requested difficulty."""
    legal_moves = list(board.legal_moves)
    if not legal_moves:
        return None

    depth = DIFFICULTY_DEPTH.get(difficulty, 2)

    # On easy, mix in some randomness so the engine feels beatable and varied.
    if difficulty == "easy" and random.random() < 0.35:
        return random.choice(legal_moves)

    maximizing = board.turn == chess.WHITE
    best_move = None
    best_value = -CHECKMATE_SCORE * 2 if maximizing else CHECKMATE_SCORE * 2
    alpha = -CHECKMATE_SCORE * 2
    beta = CHECKMATE_SCORE * 2

    # Shuffle so equally-scored moves are not always played in the same order.
    random.shuffle(legal_moves)

    for move in legal_moves:
        board.push(move)
        value = _minimax(board, depth - 1, alpha, beta, not maximizing)
        board.pop()

        if maximizing and value > best_value:
            best_value = value
            best_move = move
            alpha = max(alpha, best_value)
        elif not maximizing and value < best_value:
            best_value = value
            best_move = move
            beta = min(beta, best_value)

    return best_move or random.choice(legal_moves)
