package com.maq360.infrastructure.config;

import com.maq360.application.service.AdminEmpresaService;
import com.maq360.application.service.AuthService;
import com.maq360.application.service.EstadoCuentaService;
import com.maq360.domain.port.out.OrdenTrabajoRepositoryPort;
import com.maq360.domain.port.out.ValidarReactivacionOperarioPort;
import com.maq360.application.service.UsuarioService;
import com.maq360.application.service.UsuariosPlataformaService;
import com.maq360.application.service.EstadisticasPlataformaService;
import com.maq360.domain.port.out.EmpresaRepositoryPort;
import com.maq360.domain.port.out.PasswordEncoderPort;
import com.maq360.domain.port.out.TokenProviderPort;
import com.maq360.domain.port.out.UsuarioRepositoryPort;
import com.maq360.domain.port.in.GestionarUsuariosPlataformaUseCase;
import com.maq360.domain.port.in.ConsultarEstadisticasPlataformaUseCase;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Registra los servicios de autenticación, usuarios y empresas en Spring,
 * manteniendo la capa de aplicación libre de anotaciones de framework.
 */
@Configuration
public class AuthBeanConfig {

    @Bean
    public AuthService authService(
            EmpresaRepositoryPort empresaRepository,
            UsuarioRepositoryPort usuarioRepository,
            PasswordEncoderPort passwordEncoder,
            TokenProviderPort tokenProvider
    ) {
        return new AuthService(empresaRepository, usuarioRepository, passwordEncoder, tokenProvider);
    }

    @Bean
    public EstadoCuentaService estadoCuentaService(OrdenTrabajoRepositoryPort ordenes,
                                                   ValidarReactivacionOperarioPort reactivacion) {
        return new EstadoCuentaService(ordenes, reactivacion);
    }

    @Bean
    public UsuarioService usuarioService(
            UsuarioRepositoryPort usuarioRepository,
            PasswordEncoderPort passwordEncoder, EstadoCuentaService estadoCuenta
    ) {
        return new UsuarioService(usuarioRepository, passwordEncoder, estadoCuenta);
    }

    @Bean
    public AdminEmpresaService adminEmpresaService(EmpresaRepositoryPort empresaRepository) {
        return new AdminEmpresaService(empresaRepository);
    }

    @Bean
    public GestionarUsuariosPlataformaUseCase usuariosPlataformaService(UsuarioRepositoryPort usuarioRepository, EstadoCuentaService estadoCuenta) {
        return new UsuariosPlataformaService(usuarioRepository, estadoCuenta);
    }

    @Bean
    public ConsultarEstadisticasPlataformaUseCase estadisticasPlataformaService(
            EmpresaRepositoryPort empresaRepository, UsuarioRepositoryPort usuarioRepository
    ) {
        return new EstadisticasPlataformaService(empresaRepository, usuarioRepository);
    }
}
