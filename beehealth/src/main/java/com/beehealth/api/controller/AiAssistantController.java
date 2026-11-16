package com.beehealth.api.controller;

import com.beehealth.api.service.AiAssistantService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@CrossOrigin(origins = "http://localhost:5173")
@RestController
@RequestMapping("/api/v1/ai-consultant")
public class AiAssistantController {

    private final AiAssistantService aiService;

    public AiAssistantController(AiAssistantService aiService) {
        this.aiService = aiService;
    }

    // Primim toată lista de mesaje (istoricul conversației)
    @PostMapping("/ask")
    public Map<String, String> askQuestion(
            @RequestBody List<Map<String, String>> conversationHistory) {

        String answer = aiService.askBeekeeperAI(conversationHistory);

        return Map.of("reply", answer);
    }
}