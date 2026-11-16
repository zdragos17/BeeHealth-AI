package com.beehealth.api.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Service
public class AiAssistantService {

    private final String openAiApiKey;

    private final String openAiUrl =
            "https://api.openai.com/v1/chat/completions";

    public AiAssistantService(
            @Value("${openai.api-key}") String openAiApiKey) {
        this.openAiApiKey = openAiApiKey;
    }

    public String askBeekeeperAI(List<Map<String, String>> conversationHistory) {

        RestTemplate restTemplate = new RestTemplate();

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setBearerAuth(openAiApiKey);

        // Prompt relaxat, cu expertiză specifică pe munte și pastoral
        String systemPrompt = "Ești un maestru apicultor din România. Oferi sfaturi practice despre tratamente, " +
                "calendar apicol, logistică (inclusiv pastoral cu pavilioane apicole) și floră meliferă " +
                "(salcâm, tei, zmeură, fâneață etc.). Cunoști bine specificul culesurilor montane din zone " +
                "precum Maramureșul. Ești prietenos și la obiect. Respingi doar întrebările care nu au ABSOLUT " +
                "nicio legătură cu natura, agricultura sau apicultura.";

        // Construim lista de mesaje pentru OpenAI
        List<Map<String, String>> messagesForApi = new ArrayList<>();

        messagesForApi.add(
                Map.of("role", "system", "content", systemPrompt)
        );

        // Mapăm tot istoricul pe care îl primim de la React
        if (conversationHistory != null) {
            for (Map<String, String> msg : conversationHistory) {

                String sender = msg.get("sender");

                String role = "user".equals(sender) ? "user" : "assistant";

                String content = msg.get("text");

                if (content != null) {
                    messagesForApi.add(
                            Map.of("role", role, "content", content)
                    );
                }
            }
        }

        Map<String, Object> requestBody = Map.of(
                "model", "gpt-4o-mini",
                "messages", messagesForApi,
                "temperature", 0.7
        );

        HttpEntity<Map<String, Object>> request =
                new HttpEntity<>(requestBody, headers);

        try {

            ResponseEntity<Map> response =
                    restTemplate.postForEntity(
                            openAiUrl,
                            request,
                            Map.class
                    );

            if (response.getBody() == null) {
                return "Eroare: Nu am primit răspuns.";
            }

            Map<?, ?> responseBody = response.getBody();

            Object choicesObject = responseBody.get("choices");

            if (!(choicesObject instanceof List<?>)) {
                return "Eroare: Răspuns invalid de la OpenAI.";
            }

            List<?> choices = (List<?>) choicesObject;

            if (choices.isEmpty()) {
                return "Eroare: Nu există răspunsuri disponibile.";
            }

            Map<?, ?> firstChoice = (Map<?, ?>) choices.get(0);

            Map<?, ?> message =
                    (Map<?, ?>) firstChoice.get("message");

            Object content = message.get("content");

            if (content instanceof String) {
                return (String) content;
            }

            return "Eroare: Nu am putut extrage răspunsul AI.";

        } catch (Exception e) {

            System.err.println(
                    "Eroare OpenAI: " + e.getMessage()
            );

            return "Îmi pare rău, am o problemă de conexiune la serverul OpenAI.";
        }
    }
}