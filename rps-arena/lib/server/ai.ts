import crypto from 'node:crypto';
import type { Difficulty, Move, RoundOutcome } from '@/lib/types';

const MOVES: Move[] = ['rock', 'paper', 'scissors'];

const COUNTER_MOVE: Record<Move, Move> = {
  rock: 'paper',
  paper: 'scissors',
  scissors: 'rock',
};

export function randomMove(): Move {
  return MOVES[crypto.randomInt(0, MOVES.length)];
}

export function determineOutcome(playerMove: Move, opponentMove: Move): RoundOutcome {
  if (playerMove === opponentMove) return 'draw';
  if (
    (playerMove === 'rock' && opponentMove === 'scissors') ||
    (playerMove === 'paper' && opponentMove === 'rock') ||
    (playerMove === 'scissors' && opponentMove === 'paper')
  ) {
    return 'win';
  }
  return 'lose';
}

/**
 * Selects the computer's move strictly from PREVIOUS completed rounds.
 * Never receives or inspects the player's current round selection.
 */
export function selectAiMove(
  difficulty: Difficulty,
  previousPlayerMoves: Move[],
  previousAiMoves: Move[] = []
): Move {
  if (difficulty === 'easy' || previousPlayerMoves.length === 0) {
    return randomMove();
  }

  if (difficulty === 'medium') {
    // Frequency tracking across recent player history (max 15 moves)
    const windowMoves = previousPlayerMoves.slice(-15);
    const counts: Record<Move, number> = { rock: 0, paper: 0, scissors: 0 };
    for (const m of windowMoves) {
      counts[m] += 1;
    }

    let dominant: Move = 'rock';
    let maxCount = -1;
    for (const m of MOVES) {
      if (counts[m] > maxCount) {
        maxCount = counts[m];
        dominant = m;
      }
    }

    // 68% chance to counter the most frequent move, 32% random to stay unpredictable
    const roll = crypto.randomInt(0, 100);
    if (roll < 68) {
      return COUNTER_MOVE[dominant];
    }
    return randomMove();
  }

  // Hard: Transition pattern predictor + win-stay / lose-shift detection
  const n = previousPlayerMoves.length;
  const lastMove = previousPlayerMoves[n - 1];

  // 1) Look for 2-step or 1-step Markov transitions in player's prior moves
  const transitionCounts: Record<Move, number> = { rock: 0, paper: 0, scissors: 0 };
  for (let i = 0; i < n - 1; i++) {
    if (previousPlayerMoves[i] === lastMove) {
      transitionCounts[previousPlayerMoves[i + 1]] += 1;
    }
  }

  // 2) Weight recent psychological shift (win-stay / lose-shift)
  if (previousAiMoves.length === n) {
    const lastOutcome = determineOutcome(lastMove, previousAiMoves[n - 1]);
    if (lastOutcome === 'win') {
      // Players often repeat a winning move
      transitionCounts[lastMove] += 1.5;
    } else if (lastOutcome === 'lose') {
      // Players often shift to what would have beaten the AI's last move
      const wouldHaveWon = COUNTER_MOVE[previousAiMoves[n - 1]];
      transitionCounts[wouldHaveWon] += 1.5;
    }
  }

  let predicted: Move | null = null;
  let bestScore = 0;
  for (const m of MOVES) {
    if (transitionCounts[m] > bestScore) {
      bestScore = transitionCounts[m];
      predicted = m;
    }
  }

  if (predicted && crypto.randomInt(0, 100) < 82) {
    return COUNTER_MOVE[predicted];
  }

  // Fallback to frequency analysis when transition evidence is tied/sparse
  return selectAiMove('medium', previousPlayerMoves);
}
