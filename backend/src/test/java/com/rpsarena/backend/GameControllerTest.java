package com.rpsarena.backend;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.oneOf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:testdb;DB_CLOSE_DELAY=-1",
        "spring.jpa.hibernate.ddl-auto=create-drop"
})
class GameControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void healthEndpointReturnsUp() throws Exception {
        mockMvc.perform(get("/"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("UP")));

        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("UP")));
    }

    @Test
    void simplePlayCreatesPlayerAndUpdatesLeaderboard() throws Exception {
        String body = """
                {
                  "playerName": "DevTest",
                  "move": "rock",
                  "difficulty": "medium",
                  "previousMoves": [],
                  "previousAiMoves": []
                }
                """;

        mockMvc.perform(post("/api/simple-play")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.playerMove", is("rock")))
                .andExpect(jsonPath("$.aiMove", oneOf("rock", "paper", "scissors")))
                .andExpect(jsonPath("$.outcome", oneOf("win", "lose", "draw")))
                .andExpect(jsonPath("$.playerProfile.username", is("DevTest")))
                .andExpect(jsonPath("$.playerProfile.stats.totalMatches", is(1)))
                .andExpect(jsonPath("$.totalPlayers", greaterThanOrEqualTo(18)));

        // Play a second round with different casing to verify case-insensitive player matching
        String body2 = """
                {
                  "playerName": "devtest",
                  "move": "paper",
                  "difficulty": "hard",
                  "previousMoves": ["rock"],
                  "previousAiMoves": ["scissors"]
                }
                """;

        mockMvc.perform(post("/api/simple-play")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body2))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.playerProfile.username", is("DevTest")))
                .andExpect(jsonPath("$.playerProfile.stats.totalMatches", is(2)));

        // Verify player appears on leaderboard search with global rank
        mockMvc.perform(get("/api/leaderboard")
                        .param("timeframe", "all-time")
                        .param("page", "1")
                        .param("pageSize", "15")
                        .param("search", "DevTest"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total", is(1)))
                .andExpect(jsonPath("$.rows[*].username", hasItem("DevTest")));

        // Verify compare endpoint between new player and seeded leader
        mockMvc.perform(get("/api/compare")
                        .param("player1", "DevTest")
                        .param("player2", "KaelenVex"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.player1.username", is("DevTest")))
                .andExpect(jsonPath("$.player2.username", is("KaelenVex")))
                .andExpect(jsonPath("$.leader", is("KaelenVex")));
    }

    @Test
    void invalidMoveReturnsBadRequest() throws Exception {
        String body = """
                {
                  "playerName": "DevTest",
                  "move": "lizard"
                }
                """;

        mockMvc.perform(post("/api/simple-play")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").exists());
    }
}
