package com.rpsarena.backend.dto;

import java.util.List;

public record SimplePlayRequest(
        String playerName,
        String move,
        String difficulty,
        List<String> previousMoves,
        List<String> previousAiMoves
) {
}
