package com.rpsarena.backend.dto;

import java.util.List;

public record LeaderboardResponse(
        List<LeaderboardRowDto> rows,
        int total,
        int page,
        int totalPages,
        String timeframe
) {
}
