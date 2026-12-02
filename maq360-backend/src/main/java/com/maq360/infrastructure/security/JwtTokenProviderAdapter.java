package com.maq360.infrastructure.security;

import com.maq360.domain.model.RolUsuario;
import com.maq360.domain.model.Usuario;
import com.maq360.domain.port.out.TokenProviderPort;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.UUID;

/**
 * Adaptador JWT que genera y valida tokens firmados con HMAC-SHA256.
 */
@Component
public class JwtTokenProviderAdapter implements TokenProviderPort {

    private final SecretKey secretKey;
    private final long expirationMs;

    public JwtTokenProviderAdapter(
            @Value("${app.jwt.secret}") String secret,
            @Value("${app.jwt.expiration-ms:86400000}") long expirationMs
    ) {
        this.secretKey = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.expirationMs = expirationMs;
    }

    @Override
    public String generarToken(Usuario usuario) {
        Date ahora = new Date();
        Date expiracion = new Date(ahora.getTime() + expirationMs);

        var builder = Jwts.builder()
                .subject(usuario.getId().toString())
                .claim("email", usuario.getEmail())
                .claim("rol", usuario.getRol().name())
                .issuedAt(ahora)
                .expiration(expiracion);

        if (usuario.getEmpresaId() != null) {
            builder.claim("empresaId", usuario.getEmpresaId().toString());
        }

        return builder.signWith(secretKey).compact();
    }

    public UsuarioPrincipal extraerPrincipal(String token) {
        Claims claims = Jwts.parser()
                .verifyWith(secretKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();

        UUID id = UUID.fromString(claims.getSubject());
        String email = claims.get("email", String.class);
        RolUsuario rol = RolUsuario.valueOf(claims.get("rol", String.class));

        String empresaIdStr = claims.get("empresaId", String.class);
        UUID empresaId = (empresaIdStr != null) ? UUID.fromString(empresaIdStr) : null;

        return new UsuarioPrincipal(id, empresaId, email, rol);
    }
}
