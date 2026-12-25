package com.stageflow.data;

import com.stageflow.domain.entity.Usuario;
import com.stageflow.domain.enums.PlanType;
import com.stageflow.domain.enums.Role;
import com.stageflow.domain.enums.SubscriptionStatus;
import com.stageflow.repository.UsuarioRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Component
public class DatabaseSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DatabaseSeeder.class);

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;

    public DatabaseSeeder(
            UsuarioRepository usuarioRepository,
            PasswordEncoder passwordEncoder) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        seedAdminUser();
    }

    @Value("${STAGEFLOW_ADMIN_PASSWORD:admin-stageflow-initial}")
    private String defaultAdminPassword;

    private void seedAdminUser() {
        String adminEmail = "mauriciogoulart.deoliveira37@gmail.com";
        if (usuarioRepository.findByEmailIgnoreCase(adminEmail).isEmpty()) {
            Usuario admin = new Usuario();
            admin.setNome("Mauricio G. Oliveira");
            admin.setEmail(adminEmail);
            admin.setSenha(passwordEncoder.encode(defaultAdminPassword));
            admin.setRole(Role.ADMIN);
            admin.setTelefone("(11) 99999-9999");
            admin.setInstrumento("Direção Musical");
            admin.setPlanType(PlanType.ISENTO_ADMIN);
            admin.setSubscriptionStatus(SubscriptionStatus.ISENTO);
            admin.setMonthlyFee(BigDecimal.ZERO);
            admin.setExpiresAt(LocalDateTime.of(2099, 12, 31, 23, 59));
            admin.setTenantId("tenant-default");

            usuarioRepository.save(admin);
            log.info(">> [DATABASE SEED] Administrador padrao criado com sucesso: {}", adminEmail);
        }
    }
}
