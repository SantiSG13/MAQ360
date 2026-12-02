package com.maq360.infrastructure.config;

import com.maq360.domain.model.RolUsuario;
import com.maq360.domain.model.Usuario;
import com.maq360.domain.port.out.PasswordEncoderPort;
import com.maq360.domain.port.out.UsuarioRepositoryPort;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Seed inicial de seguridad: crea el usuario SUPER_ADMIN ("nosotros")
 * al arrancar la aplicación si aún no existe ninguno en Supabase.
 */
@Configuration
@ConditionalOnProperty(name = "app.super-admin.provisioning.enabled", havingValue = "true")
public class AdminSeedConfig {

    private static final Logger log = LoggerFactory.getLogger(AdminSeedConfig.class);

    @Bean
    public ApplicationRunner provisionarSuperAdmin(
            UsuarioRepositoryPort usuarioRepository,
            PasswordEncoderPort passwordEncoder,
            @Value("${app.super-admin.nombre:}") String nombre,
            @Value("${app.super-admin.email:}") String email,
            @Value("${app.super-admin.password:}") String password
    ) {
        return args -> {
            if (nombre.isBlank() || email.isBlank() || password.length() < 12) {
                throw new IllegalStateException(
                        "Para aprovisionar SUPER_ADMIN se requieren nombre, correo y contraseña de al menos 12 caracteres."
                );
            }
            if (!usuarioRepository.existePorRol(RolUsuario.SUPER_ADMIN)) {
                String hash = passwordEncoder.encode(password);
                Usuario admin = Usuario.crearSuperAdmin(nombre, email, hash);
                usuarioRepository.guardar(admin);
                log.info("Se aprovisionó la cuenta SUPER_ADMIN configurada.");
            } else {
                log.info("Ya existe una cuenta SUPER_ADMIN; no se aprovisionó otra.");
            }
        };
    }
}
