package com.maq360.infrastructure.config;

import com.maq360.application.service.MantenimientoPreventivoService;
import com.maq360.domain.port.in.GestionarMantenimientosPreventivosUseCase;
import com.maq360.domain.port.in.GestionarOrdenesTrabajoUseCase;
import com.maq360.domain.port.out.*;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class MantenimientoPreventivoBeanConfig {
    @Bean
    public GestionarMantenimientosPreventivosUseCase gestionarMantenimientosPreventivosUseCase(
            MantenimientoPreventivoRepositoryPort planes, MaquinaRepositoryPort maquinas,
            UsuarioRepositoryPort usuarios, GestionarOrdenesTrabajoUseCase ordenes) {
        return new MantenimientoPreventivoService(planes,maquinas,usuarios,ordenes);
    }
}
