import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Chessboard } from "react-chessboard";
import { Chess } from "chess.js";
import { requestAiMove } from "../api.js";

const DIFFICULTY_LABEL = { easy: "Easy", medium: "Medium", hard: "Hard" };

const PIECE_GLYPH = { p: "♟", n: "♞", b: "♝", r: "♜", q: "♛", k: "♚" };
const PIECE_VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const START_COUNT = { p: 8, n: 2, b: 2, r: 2, q: 1, k: 1 };

// Work out which pieces each side has captured by comparing the current board
// to the starting material.
function getMaterial(game) {
  const counts = { w: {}, b: {} };
  for (const row of game.board()) {
    for (const sq of row) {
      if (sq) counts[sq.color][sq.type] = (counts[sq.color][sq.type] || 0) + 1;
    }
  }
  const missing = (color) => {
    const pieces = [];
    for (const type of ["q", "r", "b", "n", "p"]) {
      const gone = START_COUNT[type] - (counts[color][type] || 0);
      for (let i = 0; i < gone; i += 1) pieces.push(type);
    }
    return pieces;
  };
  const score = (pieces) => pieces.reduce((sum, t) => sum + PIECE_VALUE[t], 0);
  const whiteCaptured = missing("b"); // black pieces taken by white
  const blackCaptured = missing("w"); // white pieces taken by black
  return {
    whiteCaptured,
    blackCaptured,
    whiteAdv: score(whiteCaptured) - score(blackCaptured),
  };
}

function describeStatus(game) {
  if (!game.isGameOver()) {
    return { isGameOver: false, inCheck: game.isCheck() };
  }
  let winner = null;
  let reason = "draw";
  if (game.isCheckmate()) {
    winner = game.turn() === "w" ? "black" : "white";
    reason = "checkmate";
  } else if (game.isStalemate()) {
    reason = "stalemate";
  } else if (game.isInsufficientMaterial()) {
    reason = "insufficient material";
  } else if (game.isThreefoldRepetition()) {
    reason = "threefold repetition";
  }
  return { isGameOver: true, inCheck: game.isCheck(), winner, reason };
}

export default function ChessGame({ difficulty, playerColor, onExit }) {
  const playerLetter = playerColor === "white" ? "w" : "b";

  const gameRef = useRef(new Chess());
  const [fen, setFen] = useState(gameRef.current.fen());
  const [history, setHistory] = useState([]);
  const [lastMove, setLastMove] = useState(null);
  const [optionSquares, setOptionSquares] = useState({});
  const [moveFrom, setMoveFrom] = useState("");
  const [thinking, setThinking] = useState(false);
  const [status, setStatus] = useState({ isGameOver: false, inCheck: false });
  const [error, setError] = useState("");

  const boardWrapRef = useRef(null);
  const [boardWidth, setBoardWidth] = useState(480);

  useEffect(() => {
    const el = boardWrapRef.current;
    if (!el) return undefined;
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect?.width;
      if (width) setBoardWidth(Math.max(280, Math.min(560, width)));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const syncAfterMove = useCallback((move) => {
    const game = gameRef.current;
    setFen(game.fen());
    setHistory(game.history());
    setStatus(describeStatus(game));
    if (move) setLastMove({ from: move.from, to: move.to });
  }, []);

  const makeAiMove = useCallback(async () => {
    const game = gameRef.current;
    if (game.isGameOver()) return;
    setThinking(true);
    setError("");
    try {
      const data = await requestAiMove({ fen: game.fen(), difficulty });
      if (data.ai_move) {
        const move = game.move({
          from: data.ai_move.from_square,
          to: data.ai_move.to_square,
          promotion: data.ai_move.promotion || undefined,
        });
        syncAfterMove(move);
      } else {
        setStatus(describeStatus(game));
      }
    } catch (err) {
      setError(err.message || "Failed to get the AI move.");
    } finally {
      setThinking(false);
    }
  }, [difficulty, syncAfterMove]);

  // If the player is black, the AI (white) opens the game.
  useEffect(() => {
    if (playerLetter === "b") makeAiMove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isPlayerTurn =
    gameRef.current.turn() === playerLetter && !thinking && !status.isGameOver;

  const attemptMove = useCallback(
    (from, to) => {
      const game = gameRef.current;
      if (game.turn() !== playerLetter || thinking || game.isGameOver()) {
        return false;
      }
      const piece = game.get(from);
      const promotion =
        piece && piece.type === "p" && (to[1] === "8" || to[1] === "1")
          ? "q"
          : undefined;

      let move;
      try {
        move = game.move({ from, to, promotion });
      } catch {
        return false;
      }
      if (!move) return false;

      setMoveFrom("");
      setOptionSquares({});
      syncAfterMove(move);

      if (!game.isGameOver()) {
        makeAiMove();
      }
      return true;
    },
    [playerLetter, thinking, makeAiMove, syncAfterMove]
  );

  const onDrop = useCallback(
    (sourceSquare, targetSquare) => attemptMove(sourceSquare, targetSquare),
    [attemptMove]
  );

  const showMoveOptions = useCallback(
    (square) => {
      const game = gameRef.current;
      const moves = game.moves({ square, verbose: true });
      if (moves.length === 0) {
        setOptionSquares({});
        return false;
      }
      const styles = {};
      moves.forEach((m) => {
        const target = game.get(m.to);
        const isCapture = target && target.color !== playerLetter;
        styles[m.to] = {
          background: isCapture
            ? "radial-gradient(circle, rgba(0,0,0,0.28) 82%, transparent 84%)"
            : "radial-gradient(circle, rgba(0,0,0,0.25) 24%, transparent 26%)",
          borderRadius: "50%",
        };
      });
      styles[square] = { background: "rgba(123, 97, 255, 0.45)" };
      setOptionSquares(styles);
      return true;
    },
    [playerLetter]
  );

  const onSquareClick = useCallback(
    (square) => {
      const game = gameRef.current;
      if (game.turn() !== playerLetter || thinking || game.isGameOver()) return;

      if (!moveFrom) {
        const piece = game.get(square);
        if (piece && piece.color === playerLetter && showMoveOptions(square)) {
          setMoveFrom(square);
        }
        return;
      }

      if (square === moveFrom) {
        setMoveFrom("");
        setOptionSquares({});
        return;
      }

      const moved = attemptMove(moveFrom, square);
      if (!moved) {
        // Allow re-selecting another of the player's pieces.
        const piece = game.get(square);
        if (piece && piece.color === playerLetter && showMoveOptions(square)) {
          setMoveFrom(square);
        } else {
          setMoveFrom("");
          setOptionSquares({});
        }
      }
    },
    [moveFrom, playerLetter, thinking, attemptMove, showMoveOptions]
  );

  const restart = useCallback(() => {
    gameRef.current = new Chess();
    setFen(gameRef.current.fen());
    setHistory([]);
    setLastMove(null);
    setOptionSquares({});
    setMoveFrom("");
    setStatus({ isGameOver: false, inCheck: false });
    setError("");
    if (playerLetter === "b") makeAiMove();
  }, [playerLetter, makeAiMove]);

  const squareStyles = useMemo(() => {
    const styles = {};
    if (lastMove) {
      styles[lastMove.from] = { background: "rgba(255, 213, 79, 0.5)" };
      styles[lastMove.to] = { background: "rgba(255, 213, 79, 0.5)" };
    }
    return { ...styles, ...optionSquares };
  }, [lastMove, optionSquares]);

  const statusMessage = useMemo(() => {
    if (status.isGameOver) {
      if (status.reason === "checkmate") {
        return status.winner === playerColor
          ? "Checkmate — you win!"
          : "Checkmate — the AI wins.";
      }
      return `Draw — ${status.reason}.`;
    }
    if (thinking) return "AI is thinking…";
    const yourTurn = gameRef.current.turn() === playerLetter;
    const base = yourTurn ? "Your move" : "AI's move";
    return status.inCheck ? `${base} — check!` : base;
  }, [status, thinking, playerColor, playerLetter, fen]);

  const historyRows = useMemo(() => {
    const rows = [];
    for (let i = 0; i < history.length; i += 2) {
      rows.push({
        num: i / 2 + 1,
        white: history[i],
        black: history[i + 1] || "",
      });
    }
    return rows;
  }, [history]);

  const material = useMemo(() => getMaterial(gameRef.current), [fen]);

  // Resolve captured pieces / advantage from each player's point of view.
  const isWhite = playerLetter === "w";
  const youCaptured = isWhite ? material.whiteCaptured : material.blackCaptured;
  const aiCaptured = isWhite ? material.blackCaptured : material.whiteCaptured;
  const youAdv = isWhite ? material.whiteAdv : -material.whiteAdv;
  const aiAdv = -youAdv;

  const turnLetter = gameRef.current.turn();
  const yourTurnNow = turnLetter === playerLetter && !status.isGameOver;
  const aiTurnNow = (turnLetter !== playerLetter || thinking) && !status.isGameOver;

  const youWon = status.isGameOver && status.winner === playerColor;
  const aiWon =
    status.isGameOver && status.winner && status.winner !== playerColor;

  const renderCaptured = (pieces, adv) => (
    <div className="captured">
      {pieces.length === 0 ? (
        <span className="none">—</span>
      ) : (
        pieces.map((t, i) => <span key={`${t}-${i}`}>{PIECE_GLYPH[t]}</span>)
      )}
      {adv > 0 && <span className="adv">+{adv}</span>}
    </div>
  );

  return (
    <div className="game-layout">
      <div className="board-column">
        <div className="board-wrap" ref={boardWrapRef}>
          <div className="board-inner">
            <Chessboard
              id="ai-chess"
              position={fen}
              onPieceDrop={onDrop}
              onSquareClick={onSquareClick}
              boardOrientation={playerColor}
              boardWidth={boardWidth}
              arePiecesDraggable={isPlayerTurn}
              customSquareStyles={squareStyles}
              customBoardStyle={{ borderRadius: "10px" }}
              customDarkSquareStyle={{ backgroundColor: "#5c7c8a" }}
              customLightSquareStyle={{ backgroundColor: "#eef2f5" }}
            />
          </div>
        </div>
      </div>

      <aside className="side-panel">
        <div className={`player-strip ${aiTurnNow ? "active" : ""}`}>
          <div className="avatar ai">🤖</div>
          <div className="player-meta">
            <div className="player-name">
              Neural Mate
              <span className="badge">{DIFFICULTY_LABEL[difficulty]}</span>
            </div>
            {renderCaptured(aiCaptured, aiAdv)}
          </div>
        </div>

        <div className="side-card status-card">
          {thinking && <span className="spinner" />}
          <span
            className={`status-line ${status.isGameOver ? "status-over" : ""} ${
              thinking ? "status-thinking" : ""
            }`}
          >
            {statusMessage}
          </span>
        </div>
        {error && <div className="side-card error-line">{error}</div>}

        {status.isGameOver && (
          <div
            className={`gameover-banner ${
              youWon ? "win" : aiWon ? "lose" : "draw"
            }`}
          >
            {youWon
              ? "🏆 You win!"
              : aiWon
              ? "💀 Neural Mate wins"
              : "🤝 It's a draw"}
          </div>
        )}

        <div className={`player-strip ${yourTurnNow ? "active" : ""}`}>
          <div className="avatar human">🧑</div>
          <div className="player-meta">
            <div className="player-name">
              You
              <span className="badge subtle">{playerColor}</span>
            </div>
            {renderCaptured(youCaptured, youAdv)}
          </div>
        </div>

        <div className="side-card moves-card">
          <h3 className="moves-title">Moves</h3>
          <div className="moves-list">
            {historyRows.length === 0 ? (
              <p className="moves-empty">No moves yet.</p>
            ) : (
              historyRows.map((row) => (
                <div className="move-row" key={row.num}>
                  <span className="move-num">{row.num}.</span>
                  <span className="move-san">{row.white}</span>
                  <span className="move-san">{row.black}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="side-actions">
          <button type="button" className="btn primary" onClick={restart}>
            Restart
          </button>
          <button type="button" className="btn ghost" onClick={onExit}>
            New Game
          </button>
        </div>
      </aside>
    </div>
  );
}
