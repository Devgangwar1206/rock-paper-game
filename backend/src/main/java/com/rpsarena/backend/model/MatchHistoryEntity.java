package com.rpsarena.backend.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "match_history")
public class MatchHistoryEntity {

    @Id
    @Column(length = 64, nullable = false)
    private String id;

    @Column(name = "player_id", length = 64, nullable = false)
    private String playerId;

    @Column(name = "player_move", length = 16, nullable = false)
    private String playerMove;

    @Column(name = "ai_move", length = 16, nullable = false)
    private String aiMove;

    @Column(length = 16, nullable = false)
    private String outcome;

    @Column(length = 16, nullable = false)
    private String difficulty;

    @Column(name = "rating_delta", nullable = false)
    private int ratingDelta;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    public MatchHistoryEntity() {
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getPlayerId() {
        return playerId;
    }

    public void setPlayerId(String playerId) {
        this.playerId = playerId;
    }

    public String getPlayerMove() {
        return playerMove;
    }

    public void setPlayerMove(String playerMove) {
        this.playerMove = playerMove;
    }

    public String getAiMove() {
        return aiMove;
    }

    public void setAiMove(String aiMove) {
        this.aiMove = aiMove;
    }

    public String getOutcome() {
        return outcome;
    }

    public void setOutcome(String outcome) {
        this.outcome = outcome;
    }

    public String getDifficulty() {
        return difficulty;
    }

    public void setDifficulty(String difficulty) {
        this.difficulty = difficulty;
    }

    public int getRatingDelta() {
        return ratingDelta;
    }

    public void setRatingDelta(int ratingDelta) {
        this.ratingDelta = ratingDelta;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}
