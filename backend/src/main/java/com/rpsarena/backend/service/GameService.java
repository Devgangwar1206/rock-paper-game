package com.rpsarena.backend.service;

import com.rpsarena.backend.dto.LeaderboardResponse;
import com.rpsarena.backend.dto.LeaderboardRowDto;
import com.rpsarena.backend.dto.PlayerComparisonDto;
import com.rpsarena.backend.dto.PlayerStatsDto;
import com.rpsarena.backend.dto.PublicUserDto;
import com.rpsarena.backend.dto.SimplePlayRequest;
import com.rpsarena.backend.dto.SimplePlayResponse;
import com.rpsarena.backend.model.MatchHistoryEntity;
import com.rpsarena.backend.model.PlayerEntity;
import com.rpsarena.backend.repository.MatchHistoryRepository;
import com.rpsarena.backend.repository.PlayerRepository;
import jakarta.annotation.PostConstruct;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Service
public class GameService {

    private static final String DEFAULT_AVATAR = "/images/player_boy_avatar_1796729335119.jpg";

    private final PlayerRepository playerRepository;
    private final MatchHistoryRepository matchHistoryRepository;
    private final AiEngineService aiEngineService;

    public GameService(
            PlayerRepository playerRepository,
            MatchHistoryRepository matchHistoryRepository,
            AiEngineService aiEngineService
    ) {
        this.playerRepository = playerRepository;
        this.matchHistoryRepository = matchHistoryRepository;
        this.aiEngineService = aiEngineService;
    }

    @PostConstruct
    @Transactional
    public void seedInitialPlayersIfEmpty() {
        if (playerRepository.count() > 0) {
            return;
        }

        record SeedProfile(String username, int rating, int wins, int losses, int draws, int streak, int bestStreak, int survival, int xp) {}

        List<SeedProfile> seeds = List.of(
                new SeedProfile("KaelenVex", 2285, 148, 38, 14, 9, 16, 18, 14800),
                new SeedProfile("NoraCipher", 2190, 132, 41, 12, 4, 14, 15, 12900),
                new SeedProfile("SorenApex", 2115, 118, 46, 9, 6, 12, 14, 11400),
                new SeedProfile("ValkyrieZero", 2040, 105, 44, 11, 3, 11, 12, 10200),
                new SeedProfile("DravenPulse", 1960, 96, 49, 15, 2, 10, 11, 9400),
                new SeedProfile("LyraKestrel", 1895, 89, 50, 8, 5, 9, 13, 8700),
                new SeedProfile("TarekVolt", 1825, 78, 45, 10, 1, 8, 9, 7600),
                new SeedProfile("MinaFlux", 1760, 71, 44, 9, 4, 8, 10, 6900),
                new SeedProfile("OrionSlate", 1695, 64, 42, 7, 0, 7, 8, 6100),
                new SeedProfile("CyrusMorrow", 1630, 59, 41, 12, 2, 7, 9, 5600),
                new SeedProfile("NovaStriker", 1585, 27, 12, 3, 3, 6, 8, 3840),
                new SeedProfile("ElenaStrike", 1570, 52, 39, 6, 3, 6, 7, 4900),
                new SeedProfile("ZaneVector", 1495, 44, 37, 8, 1, 6, 7, 4100),
                new SeedProfile("AriaRift", 1420, 38, 35, 5, 2, 5, 6, 3500),
                new SeedProfile("DevonKage", 1350, 31, 30, 6, 0, 5, 5, 2900),
                new SeedProfile("TaliaByte", 1265, 25, 28, 4, 1, 4, 5, 2300),
                new SeedProfile("MarcusNeon", 1185, 19, 24, 5, 2, 4, 4, 1800)
        );

        Instant now = Instant.now();
        List<PlayerEntity> entities = new ArrayList<>();
        for (int i = 0; i < seeds.size(); i++) {
            SeedProfile s = seeds.get(i);
            PlayerEntity p = new PlayerEntity();
            p.setId("usr_seed_" + (i + 1));
            p.setUsername(s.username());
            p.setEmail(s.username().toLowerCase() + "@rpsarena.gg");
            p.setAvatar(DEFAULT_AVATAR);
            p.setBio("Competitive strategist · " + computeRankTier(s.rating()) + " Division");
            p.setCreatedAt(now.minus(45L - i, ChronoUnit.DAYS));
            p.setTotalMatches(s.wins() + s.losses() + s.draws());
            p.setWins(s.wins());
            p.setLosses(s.losses());
            p.setDraws(s.draws());
            p.setCurrentStreak(s.streak());
            p.setBestStreak(s.bestStreak());
            p.setBestSurvivalStreak(s.survival());
            p.setRating(s.rating());
            p.setXp(s.xp());
            p.setLevel(computeLevelFromXp(s.xp()));
            p.setRankTier(computeRankTier(s.rating()));
            entities.add(p);
        }
        playerRepository.saveAll(entities);
    }

    @Transactional
    public SimplePlayResponse playSimpleRound(SimplePlayRequest req) {
        String playerMove = req.move() != null ? req.move().trim().toLowerCase() : "";
        if (!AiEngineService.VALID_MOVES.contains(playerMove)) {
            throw new IllegalArgumentException("Please select rock, paper, or scissors.");
        }

        String difficulty = req.difficulty() != null ? req.difficulty().trim().toLowerCase() : "medium";
        if (!AiEngineService.VALID_DIFFICULTIES.contains(difficulty)) {
            difficulty = "medium";
        }

        String cleanName = sanitizePlayerName(req.playerName());
        List<String> prevPlayerMoves = filterValidMoves(req.previousMoves());
        List<String> prevAiMoves = filterValidMoves(req.previousAiMoves());

        String aiMove = aiEngineService.selectAiMove(difficulty, prevPlayerMoves, prevAiMoves);
        String outcome = aiEngineService.determineOutcome(playerMove, aiMove);

        PlayerEntity player = playerRepository.findByUsernameLower(cleanName.toLowerCase())
                .orElseGet(() -> createNewPlayer(cleanName));

        int diffMult = "hard".equals(difficulty) ? 15 : "medium".equals(difficulty) ? 12 : 10;
        int ratingBefore = player.getRating();

        player.setTotalMatches(player.getTotalMatches() + 1);
        if ("win".equals(outcome)) {
            player.setWins(player.getWins() + 1);
            player.setCurrentStreak(player.getCurrentStreak() + 1);
            player.setBestStreak(Math.max(player.getBestStreak(), player.getCurrentStreak()));
            player.setRating(player.getRating() + diffMult);
            player.setXp(player.getXp() + 25);
        } else if ("lose".equals(outcome)) {
            player.setLosses(player.getLosses() + 1);
            player.setCurrentStreak(0);
            player.setRating(Math.max(500, player.getRating() - 5));
            player.setXp(player.getXp() + 5);
        } else {
            player.setDraws(player.getDraws() + 1);
            player.setRating(player.getRating() + 3);
            player.setXp(player.getXp() + 10);
        }

        player.setLevel(computeLevelFromXp(player.getXp()));
        player.setRankTier(computeRankTier(player.getRating()));
        playerRepository.save(player);

        MatchHistoryEntity match = new MatchHistoryEntity();
        match.setId("mat_" + UUID.randomUUID().toString().replace("-", "").substring(0, 12));
        match.setPlayerId(player.getId());
        match.setPlayerMove(playerMove);
        match.setAiMove(aiMove);
        match.setOutcome(outcome);
        match.setDifficulty(difficulty);
        match.setRatingDelta(player.getRating() - ratingBefore);
        match.setCreatedAt(Instant.now());
        matchHistoryRepository.save(match);

        LeaderboardResponse leaderboard = getLeaderboard("all-time", 1, 10, "");
        return new SimplePlayResponse(
                playerMove,
                aiMove,
                outcome,
                toPublicUserDto(player),
                leaderboard.rows(),
                leaderboard.total()
        );
    }

    @Transactional(readOnly = true)
    public LeaderboardResponse getLeaderboard(String rawTimeframe, int rawPage, int rawPageSize, String search) {
        String timeframe = ("daily".equals(rawTimeframe) || "weekly".equals(rawTimeframe))
                ? rawTimeframe
                : "all-time";
        int page = Math.max(1, rawPage);
        int pageSize = Math.min(25, Math.max(5, rawPageSize));

        List<LeaderboardRowDto> ranked = computeRankedRows(timeframe, search);

        int total = ranked.size();
        int totalPages = Math.max(1, (int) Math.ceil(total / (double) pageSize));
        int safePage = Math.min(page, totalPages);
        int start = (safePage - 1) * pageSize;
        int end = Math.min(start + pageSize, total);

        List<LeaderboardRowDto> paged = start < total ? ranked.subList(start, end) : List.of();
        return new LeaderboardResponse(paged, total, safePage, totalPages, timeframe);
    }

    @Transactional(readOnly = true)
    public Optional<LeaderboardRowDto> getPlayerRankSummary(String username) {
        if (username == null || username.trim().isEmpty()) {
            return Optional.empty();
        }
        String targetLower = username.trim().toLowerCase();
        return computeRankedRows("all-time", "").stream()
                .filter(r -> r.username().equalsIgnoreCase(targetLower))
                .findFirst();
    }

    private List<LeaderboardRowDto> computeRankedRows(String timeframe, String search) {
        List<PlayerEntity> players = playerRepository.findAll();
        List<LeaderboardRowDto> rows;

        if ("all-time".equals(timeframe)) {
            rows = players.stream()
                    .map(p -> toLeaderboardRow(p, 0, p.getWins(), p.getLosses(), p.getDraws(), p.getTotalMatches()))
                    .sorted(Comparator
                            .comparingInt(LeaderboardRowDto::rating).reversed()
                            .thenComparing(Comparator.comparingInt(LeaderboardRowDto::wins).reversed())
                            .thenComparing(LeaderboardRowDto::username, String.CASE_INSENSITIVE_ORDER))
                    .toList();
        } else {
            Instant cutoff = "daily".equals(timeframe)
                    ? Instant.now().minus(1, ChronoUnit.DAYS)
                    : Instant.now().minus(7, ChronoUnit.DAYS);

            List<MatchHistoryEntity> recentMatches = matchHistoryRepository.findByCreatedAtGreaterThanEqual(cutoff);
            Map<String, int[]> countsByPlayer = new HashMap<>();
            for (MatchHistoryEntity m : recentMatches) {
                int[] counts = countsByPlayer.computeIfAbsent(m.getPlayerId(), k -> new int[3]);
                if ("win".equals(m.getOutcome())) counts[0]++;
                else if ("lose".equals(m.getOutcome())) counts[1]++;
                else counts[2]++;
            }

            List<LeaderboardRowDto> temp = new ArrayList<>();
            for (PlayerEntity p : players) {
                int[] c = countsByPlayer.get(p.getId());
                if (c == null) continue;
                int totalMatches = c[0] + c[1] + c[2];
                if (totalMatches > 0) {
                    temp.add(toLeaderboardRow(p, 0, c[0], c[1], c[2], totalMatches));
                }
            }
            rows = temp.stream()
                    .sorted(Comparator
                            .comparingInt(LeaderboardRowDto::wins).reversed()
                            .thenComparing(Comparator.comparingInt(LeaderboardRowDto::rating).reversed())
                            .thenComparing(LeaderboardRowDto::username, String.CASE_INSENSITIVE_ORDER))
                    .toList();
        }

        // Assign true global rank position BEFORE applying search filter
        List<LeaderboardRowDto> ranked = new ArrayList<>(rows.size());
        for (int i = 0; i < rows.size(); i++) {
            LeaderboardRowDto r = rows.get(i);
            ranked.add(new LeaderboardRowDto(
                    i + 1,
                    r.userId(),
                    r.username(),
                    r.avatar(),
                    r.tier(),
                    r.level(),
                    r.wins(),
                    r.losses(),
                    r.draws(),
                    r.totalMatches(),
                    r.winRate(),
                    r.rating(),
                    r.bestStreak(),
                    r.currentStreak()
            ));
        }

        if (search != null && !search.trim().isEmpty()) {
            String q = search.trim().toLowerCase();
            ranked = ranked.stream()
                    .filter(r -> r.username().toLowerCase().contains(q))
                    .toList();
        }

        return ranked;
    }

    @Transactional(readOnly = true)
    public Optional<PlayerComparisonDto> comparePlayers(String username1, String username2) {
        Optional<LeaderboardRowDto> p1 = getPlayerRankSummary(username1);
        Optional<LeaderboardRowDto> p2 = getPlayerRankSummary(username2);
        if (p1.isEmpty() || p2.isEmpty()) {
            return Optional.empty();
        }
        LeaderboardRowDto r1 = p1.get();
        LeaderboardRowDto r2 = p2.get();
        int ratingDiff = r1.rating() - r2.rating();
        double winRateDiff = Math.round((r1.winRate() - r2.winRate()) * 10.0) / 10.0;
        int winsDiff = r1.wins() - r2.wins();
        String leader = ratingDiff > 0 ? r1.username() : ratingDiff < 0 ? r2.username() : "Tied";
        return Optional.of(new PlayerComparisonDto(r1, r2, ratingDiff, winRateDiff, winsDiff, leader));
    }

    private PlayerEntity createNewPlayer(String cleanName) {
        PlayerEntity p = new PlayerEntity();
        p.setId("usr_" + UUID.randomUUID().toString().replace("-", "").substring(0, 12));
        p.setUsername(cleanName);
        String slug = cleanName.toLowerCase().replaceAll("[^a-z0-9]", "");
        p.setEmail((slug.isEmpty() ? "player" : slug) + "@rpsarena.local");
        p.setAvatar(DEFAULT_AVATAR);
        p.setBio("Arena Player");
        p.setCreatedAt(Instant.now());
        p.setTotalMatches(0);
        p.setWins(0);
        p.setLosses(0);
        p.setDraws(0);
        p.setCurrentStreak(0);
        p.setBestStreak(0);
        p.setBestSurvivalStreak(0);
        p.setRating(1000);
        p.setXp(0);
        p.setLevel(1);
        p.setRankTier(computeRankTier(1000));
        return p;
    }

    private String sanitizePlayerName(String rawName) {
        if (rawName == null || rawName.trim().isEmpty()) {
            return "Player 1";
        }
        String trimmed = rawName.trim();
        return trimmed.length() > 24 ? trimmed.substring(0, 24) : trimmed;
    }

    private List<String> filterValidMoves(List<String> moves) {
        if (moves == null || moves.isEmpty()) {
            return List.of();
        }
        List<String> valid = moves.stream()
                .filter(m -> m != null && AiEngineService.VALID_MOVES.contains(m.trim().toLowerCase()))
                .map(m -> m.trim().toLowerCase())
                .toList();
        if (valid.size() > 20) {
            return valid.subList(valid.size() - 20, valid.size());
        }
        return valid;
    }

    private LeaderboardRowDto toLeaderboardRow(
            PlayerEntity p,
            int rankPosition,
            int wins,
            int losses,
            int draws,
            int totalMatches
    ) {
        double winRate = totalMatches > 0
                ? Math.round((wins / (double) totalMatches) * 1000.0) / 10.0
                : 0.0;
        return new LeaderboardRowDto(
                rankPosition,
                p.getId(),
                p.getUsername(),
                p.getAvatar(),
                p.getRankTier(),
                p.getLevel(),
                wins,
                losses,
                draws,
                totalMatches,
                winRate,
                p.getRating(),
                p.getBestStreak(),
                p.getCurrentStreak()
        );
    }

    private PublicUserDto toPublicUserDto(PlayerEntity p) {
        PlayerStatsDto stats = new PlayerStatsDto(
                p.getTotalMatches(),
                p.getWins(),
                p.getLosses(),
                p.getDraws(),
                p.getCurrentStreak(),
                p.getBestStreak(),
                p.getBestSurvivalStreak(),
                p.getRating(),
                p.getXp(),
                p.getLevel(),
                p.getRankTier()
        );
        return new PublicUserDto(
                p.getId(),
                p.getUsername(),
                p.getEmail(),
                p.getAvatar(),
                p.getBio(),
                p.getCreatedAt().toString(),
                stats,
                List.of()
        );
    }

    public static String computeRankTier(int rating) {
        if (rating >= 2100) return "Grandmaster";
        if (rating >= 1800) return "Diamond";
        if (rating >= 1550) return "Platinum";
        if (rating >= 1300) return "Gold";
        if (rating >= 1100) return "Silver";
        return "Bronze";
    }

    public static int computeLevelFromXp(int xp) {
        return Math.max(1, (int) Math.floor(Math.sqrt(xp / 120.0)) + 1);
    }
}
