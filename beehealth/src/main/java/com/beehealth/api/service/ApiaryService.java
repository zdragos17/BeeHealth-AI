package com.beehealth.api.service;

import com.beehealth.api.model.Apiary;
import com.beehealth.api.repository.ApiaryRepository;
import com.beehealth.api.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class ApiaryService {

    private final ApiaryRepository apiaryRepository;
    private final UserRepository userRepository;

    public ApiaryService(
            ApiaryRepository apiaryRepository,
            UserRepository userRepository) {
        this.apiaryRepository = apiaryRepository;
        this.userRepository = userRepository;
    }

    public List<Apiary> getMyApiaries(String email) {
        return apiaryRepository.findByUserEmail(email);
    }

    public Apiary createApiary(Apiary request, String email) {
        var user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new ResponseStatusException(HttpStatus.UNAUTHORIZED)
                );

        Apiary apiary = new Apiary();
        apiary.setName(request.getName());
        apiary.setLocation(request.getLocation());
        apiary.setUser(user);

        return apiaryRepository.save(apiary);
    }

    public Apiary updateApiary(
            Long id,
            Apiary request,
            String email) {
        Apiary existing = apiaryRepository.findByIdAndUserEmail(id, email)
                .orElseThrow(() ->
                        new ResponseStatusException(HttpStatus.NOT_FOUND)
                );

        existing.setName(request.getName());
        existing.setLocation(request.getLocation());

        return apiaryRepository.save(existing);
    }

    public void deleteApiary(Long id, String email) {
        Apiary existing = apiaryRepository.findByIdAndUserEmail(id, email)
                .orElseThrow(() ->
                        new ResponseStatusException(HttpStatus.NOT_FOUND)
                );

        apiaryRepository.delete(existing);
    }
}