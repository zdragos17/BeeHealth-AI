package com.beehealth.api.service;

import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.multipart.MultipartFile;

@Service
public class AiAudioService {

    // URL-ul serverului tău Flask care rulează în fundal
    private final String PYTHON_API_URL = "http://127.0.0.1:5000/predict";
    private final RestTemplate restTemplate = new RestTemplate();

    public String classifyHiveAudio(MultipartFile audioFile) throws Exception {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);

        // Transformăm MultipartFile (venit din React) într-o resursă pentru RestTemplate
        ByteArrayResource fileAsResource = new ByteArrayResource(audioFile.getBytes()) {
            @Override
            public String getFilename() {
                String originalName = audioFile.getOriginalFilename();
                return (originalName != null && !originalName.isEmpty()) ? originalName : "sample.wav";
            }
        };

        // Construim corpul cererii (trebuie să se numească exact "audio", cum așteaptă Flask)
        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        body.add("audio", fileAsResource);

        HttpEntity<MultiValueMap<String, Object>> requestEntity = new HttpEntity<>(body, headers);

        // Trimitem request-ul POST către Python
        ResponseEntity<String> response = restTemplate.postForEntity(PYTHON_API_URL, requestEntity, String.class);

        // Returnează exact JSON-ul primit: {"status": "QUEENLESS", "confidence": 0.85}
        return response.getBody();
    }
}