package com.stageflow.service;

import com.stageflow.domain.entity.Usuario;
import com.stageflow.domain.enums.PlanType;
import com.stageflow.domain.enums.Role;
import com.stageflow.domain.enums.SubscriptionStatus;
import com.stageflow.dto.UsuarioResponse;
import com.stageflow.dto.auth.LoginRequest;
import com.stageflow.dto.auth.LoginResponse;
import com.stageflow.dto.auth.RegisterRequest;
import com.stageflow.repository.UsuarioRepository;
import com.stageflow.security.JwtTokenProvider;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.text.Normalizer;
import java.time.LocalDateTime;
import java.util.UUID;

@Service
public class AuthService {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider tokenProvider;

    public AuthService(
            UsuarioRepository usuarioRepository,
            PasswordEncoder passwordEncoder,
            AuthenticationManager authenticationManager,
            JwtTokenProvider tokenProvider) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.tokenProvider = tokenProvider;
    }

    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {
        String identifier = request.getEmail().trim();

        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(identifier, request.getPassword())
        );

        String token = tokenProvider.generateToken(authentication);

        Usuario usuario = usuarioRepository.findByEmailIgnoreCaseOrNomeIgnoreCase(identifier, identifier)
                .orElseThrow(() -> new IllegalArgumentException("Usuário não encontrado"));

        return new LoginResponse(token, "Bearer", UsuarioResponse.fromEntity(usuario));
    }

    @Transactional
    public UsuarioResponse register(RegisterRequest request) {
        String cleanName = request.getName().trim();
        if (usuarioRepository.existsByNomeIgnoreCase(cleanName)) {
            throw new IllegalArgumentException("Já existe um integrante cadastrado com este nome.");
        }

        String normalizedEmail;
        if (request.getEmail() != null && !request.getEmail().isBlank()) {
            normalizedEmail = request.getEmail().trim().toLowerCase();
            if (usuarioRepository.existsByEmailIgnoreCase(normalizedEmail)) {
                throw new IllegalArgumentException("Já existe um usuário cadastrado com este e-mail.");
            }
        } else {
            String slug = Normalizer.normalize(cleanName.toLowerCase(), Normalizer.Form.NFD)
                    .replaceAll("[^\\p{ASCII}]", "")
                    .replaceAll("[^a-z0-9]+", ".")
                    .replaceAll("^\\.|\\.$", "");
            if (slug.isEmpty()) slug = "membro";
            normalizedEmail = slug + "." + UUID.randomUUID().toString().substring(0, 6) + "@stageflow.local";
        }

        Role role = request.getRole() != null ? request.getRole() : Role.MUSICO;

        Usuario novoUsuario = new Usuario();
        novoUsuario.setNome(cleanName);
        novoUsuario.setEmail(normalizedEmail);
        novoUsuario.setSenha(passwordEncoder.encode(request.getPassword()));
        novoUsuario.setRole(role);
        novoUsuario.setTelefone(request.getPhone());
        novoUsuario.setInstrumento(request.getInstrument());
        novoUsuario.setPlanType(PlanType.ISENTO_ADMIN);
        novoUsuario.setSubscriptionStatus(SubscriptionStatus.ISENTO);
        novoUsuario.setMonthlyFee(BigDecimal.ZERO);
        novoUsuario.setExpiresAt(LocalDateTime.of(2099, 12, 31, 23, 59));
        novoUsuario.setLastPaymentDate(LocalDateTime.now());
        novoUsuario.setTenantId("tenant-default");

        Usuario salvo = usuarioRepository.save(novoUsuario);
        return UsuarioResponse.fromEntity(salvo);
    }

    @Transactional(readOnly = true)
    public UsuarioResponse getCurrentUser(String identifier) {
        Usuario usuario = usuarioRepository.findByEmailIgnoreCaseOrNomeIgnoreCase(identifier, identifier)
                .orElseThrow(() -> new IllegalArgumentException("Usuário não encontrado"));
        return UsuarioResponse.fromEntity(usuario);
    }
}
