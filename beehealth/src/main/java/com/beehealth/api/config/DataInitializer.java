package com.beehealth.api.config;

import com.beehealth.api.model.Apiary;
import com.beehealth.api.model.Hive;
import com.beehealth.api.model.User;
import com.beehealth.api.repository.ApiaryRepository;
import com.beehealth.api.repository.HiveRepository;
import com.beehealth.api.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final ApiaryRepository apiaryRepository;
    private final HiveRepository hiveRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(UserRepository userRepository,
                           ApiaryRepository apiaryRepository,
                           HiveRepository hiveRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.apiaryRepository = apiaryRepository;
        this.hiveRepository = hiveRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) throws Exception {
        // Populam doar daca nu avem deja utilizatori in baza de date
        if (userRepository.count() == 0) {
            // 1. Cream un utilizator de test
            User user = new User();
            user.setUsername("dragos");
            user.setEmail("dragos@beehealth.com");
            user.setPasswordHash(passwordEncoder.encode("parola123"));
            user.setEmailVerified(true);
            user.setRole("APICULTOR");
            User savedUser = userRepository.save(user);

            // 2. Cream o stupina
            Apiary apiary = new Apiary();
            apiary.setName("Stupina Botiza");
            apiary.setLocation("Botiza, Maramureș");
            apiary.setUser(savedUser);
            Apiary savedApiary = apiaryRepository.save(apiary);

            // 3. Cream 2 stupi (unul sanatos, unul orfan)
            Hive hive1 = new Hive();
            hive1.setIdentifier("Stup-01");
            hive1.setQueenStatus("OK");
            hive1.setApiary(savedApiary);

            Hive hive2 = new Hive();
            hive2.setIdentifier("Stup-02");
            hive2.setQueenStatus("ORFAN");
            hive2.setApiary(savedApiary);

            hiveRepository.save(hive1);
            hiveRepository.save(hive2);

            System.out.println("==================================================");
            System.out.println("✅ Datele de test au fost introduse cu succes!");
            System.out.println("==================================================");
        }
    }
}