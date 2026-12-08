package com.rpsarena.backend.controller;

import com.rpsarena.backend.dto.LeaderboardResponse;
import com.rpsarena.backend.dto.SimplePlayRequest;
import com.rpsarena.backend.dto.SimplePlayResponse;
import com.rpsarena.backend.service.GameService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api")
public class GameController {

    private final GameService gameService;

    public GameController(GameService gameService) {
        this.gameService = gameService;
    }

    @GetMapping("/health")
    public Map<String, String> health() {
        return Map.of("status", "UP");
    }

    @PostMapping("/simple-play")
    public ResponseEntity<?> simplePlay(@RequestBody(required = false) SimplePlayRequest request) {
        if (request == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Request body is required."));
        }
        try {
            SimplePlayResponse response = gameService.playSimpleRound(request);
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("error", ex.getMessage()));
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Unable to play round."));
        }
    }

    @GetMapping("/leaderboard")
    public LeaderboardResponse getLeaderboard(
            @RequestParam(defaultValue = "all-time") String timeframe,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int pageSize,
            @RequestParam(defaultValue = "") String search
    ) {
        return gameService.getLeaderboard(timeframe, page, pageSize, search);
    }

    @GetMapping("/players/{username}")
    public ResponseEntity<?> getPlayer(@PathVariable String username) {
        return gameService.getPlayerRankSummary(username)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(Map.of("error", "Player not found: " + username)));
    }

    @GetMapping("/compare")
    public ResponseEntity<?> comparePlayers(
            @RequestParam String player1,
            @RequestParam String player2
    ) {
        return gameService.comparePlayers(player1, player2)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(Map.of("error", "One or both players were not found.")));
    }
}
