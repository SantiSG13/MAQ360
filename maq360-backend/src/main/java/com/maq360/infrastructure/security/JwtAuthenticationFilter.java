package com.maq360.infrastructure.security;

import com.maq360.domain.model.RolUsuario;
import com.maq360.domain.port.out.EmpresaRepositoryPort;
import com.maq360.domain.port.out.UsuarioRepositoryPort;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

/**
 * Filtro que intercepta cada petición HTTP, lee el encabezado Authorization: Bearer <token>
 * y autentica al usuario en el SecurityContext de Spring.
 */
@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtTokenProviderAdapter jwtTokenProvider;
    private final UsuarioRepositoryPort usuarioRepository;
    private final EmpresaRepositoryPort empresaRepository;

    public JwtAuthenticationFilter(
            JwtTokenProviderAdapter jwtTokenProvider,
            UsuarioRepositoryPort usuarioRepository,
            EmpresaRepositoryPort empresaRepository
    ) {
        this.jwtTokenProvider = jwtTokenProvider;
        this.usuarioRepository = usuarioRepository;
        this.empresaRepository = empresaRepository;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String header = request.getHeader("Authorization");

        if (header != null && header.startsWith("Bearer ")) {
            String token = header.substring(7);
            try {
                UsuarioPrincipal tokenPrincipal = jwtTokenProvider.extraerPrincipal(token);
                var usuario = usuarioRepository.buscarPorId(tokenPrincipal.id()).orElseThrow();
                if (!usuario.isActivo() || usuario.getRol() != tokenPrincipal.rol()
                        || !java.util.Objects.equals(usuario.getEmpresaId(), tokenPrincipal.empresaId())) {
                    throw new IllegalArgumentException("La cuenta o sus permisos ya no están vigentes.");
                }
                if (usuario.getRol() == RolUsuario.SUPER_ADMIN) {
                    if (usuario.getEmpresaId() != null) throw new IllegalArgumentException("SUPER_ADMIN no puede tener empresa.");
                } else {
                    var empresa = empresaRepository.buscarPorId(usuario.getEmpresaId()).orElseThrow();
                    if (!empresa.isActiva()) throw new IllegalArgumentException("La empresa está suspendida.");
                }
                UsuarioPrincipal principal = new UsuarioPrincipal(
                        usuario.getId(), usuario.getEmpresaId(), usuario.getEmail(), usuario.getRol()
                );
                var authority = new SimpleGrantedAuthority("ROLE_" + principal.rol().name());
                var auth = new UsernamePasswordAuthenticationToken(principal, null, List.of(authority));
                SecurityContextHolder.getContext().setAuthentication(auth);
            } catch (Exception ignored) {
                SecurityContextHolder.clearContext();
            }
        }

        filterChain.doFilter(request, response);
    }
}
