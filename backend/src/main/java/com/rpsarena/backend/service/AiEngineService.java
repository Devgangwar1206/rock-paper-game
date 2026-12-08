package com.rpsarena.backend.service;

import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class AiEngineService {

    public static final Set<String> VALID_MOVES = Set.of("rock", "paper", "scissors");
    public static final Set<String> VALID_DIFFICULTIES = Set.of("easy", "medium", "hard");

    private static final List<String> MOVES = List.of("rock", "paper", "scissors");
    private static final Map<String, String> COUNTER_MOVE = Map.of(
            "rock", "paper",
            "paper", "scissors",
            "scissors", "rock"
    );

    private final SecureRandom random = new SecureRandom();

    public String randomMove() {
        return MOVES.get(random.nextInt(MOVES.size()));
    }

    public String determineOutcome(String playerMove, String opponentMove) {
        if (playerMove.equals(opponentMove)) {
            return "draw";
        }
        if (("rock".equals(playerMove) && "scissors".equals(opponentMove))
                || ("paper".equals(playerMove) && "rock".equals(opponentMove))
                || ("scissors".equals(playerMove) && "paper".equals(opponentMove))) {
            return "win";
        }
        return "lose";
    }

    /**
     * Selects the AI's move strictly from PREVIOUS completed rounds.
     * Never inspects the player's current round move.
     */
    public String selectAiMove(String difficulty, List<String> previousPlayerMoves, List<String> previousAiMoves) {
        if ("easy".equals(difficulty) || previousPlayerMoves == null || previousPlayerMoves.isEmpty()) {
            return randomMove();
        }

        if ("medium".equals(difficulty)) {
            int start = Math.max(0, previousPlayerMoves.size() - 15);
            List<String> windowMoves = previousPlayerMoves.subList(start, previousPlayerMoves.size());
            Map<MoveKey, Integer> counts = new EnumMap<>(MoveKey.class);
            for (MoveKey key : MoveKey.values()) {
                counts.put(key, 0);
            }
            for (String m : windowMoves) {
                MoveKey key = MoveKey.fromString(m);
                if (key != null) {
                    counts.put(key, counts.get(key) + 1);
                }
            }

            String dominant = "rock";
            int maxCount = -1;
            for (String m : MOVES) {
                int c = counts.get(MoveKey.fromString(m));
                if (c > maxCount) {
                    maxCount = c;
                    dominant = m;
                }
            }

            if (random.nextInt(100) < 68) {
                return COUNTER_MOVE.get(dominant);
            }
            return randomMove();
        }

        // Hard: Markov transition predictor + win-stay / lose-shift weighting
        int n = previousPlayerMoves.size();
        String lastMove = previousPlayerMoves.get(n - 1);

        Map<MoveKey, Double> transitionCounts = new EnumMap<>(MoveKey.class);
        for (MoveKey key : MoveKey.values()) {
            transitionCounts.put(key, 0.0);
        }

        for (int i = 0; i < n - 1; i++) {
            if (previousPlayerMoves.get(i).equals(lastMove)) {
                MoveKey nextKey = MoveKey.fromString(previousPlayerMoves.get(i + 1));
                if (nextKey != null) {
                    transitionCounts.put(nextKey, transitionCounts.get(nextKey) + 1.0);
                }
            }
        }

        if (previousAiMoves != null && previousAiMoves.size() == n) {
            String lastAiMove = previousAiMoves.get(n - 1);
            String lastOutcome = determineOutcome(lastMove, lastAiMove);
            if ("win".equals(lastOutcome)) {
                MoveKey key = MoveKey.fromString(lastMove);
                if (key != null) {
                    transitionCounts.put(key, transitionCounts.get(key) + 1.5);
                }
            } else if ("lose".equals(lastOutcome)) {
                String wouldHaveWon = COUNTER_MOVE.get(lastAiMove);
                MoveKey key = MoveKey.fromString(wouldHaveWon);
                if (key != null) {
                    transitionCounts.put(key, transitionCounts.get(key) + 1.5);
                }
            }
        }

        String predicted = null;
        double bestScore = 0.0;
        for (String m : MOVES) {
            double score = transitionCounts.get(MoveKey.fromString(m));
            if (score > bestScore) {
                bestScore = score;
                predicted = m;
            }
        }

        if (predicted != null && random.nextInt(100) < 82) {
            return COUNTER_MOVE.get(predicted);
        }

        return selectAiMove("medium", previousPlayerMoves, previousAiMoves);
    }

    private enum MoveKey {
        ROCK, PAPER, SCISSORS;

        static MoveKey fromString(String value) {
            if ("rock".equals(value)) return ROCK;
            if ("paper".equals(value)) return PAPER;
            if ("scissors".equals(value)) return SCISSORS;
            return null;
        }
    }
}
