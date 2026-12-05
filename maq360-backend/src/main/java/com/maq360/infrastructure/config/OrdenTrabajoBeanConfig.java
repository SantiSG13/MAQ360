package com.maq360.infrastructure.config;

import com.maq360.application.service.OrdenTrabajoService;
import com.maq360.domain.port.in.GestionarOrdenesTrabajoUseCase;
import com.maq360.domain.port.out.MaquinaRepositoryPort;
import com.maq360.domain.port.out.MantenimientoPreventivoRepositoryPort;
import com.maq360.domain.port.out.OrdenTrabajoRepositoryPort;
import com.maq360.domain.port.out.UsuarioRepositoryPort;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OrdenTrabajoBeanConfig {
    @Bean
    public GestionarOrdenesTrabajoUseCase gestionarOrdenesTrabajoUseCase(OrdenTrabajoRepositoryPort ordenes,
                                                                          UsuarioRepositoryPort usuarios,
                                                                          MaquinaRepositoryPort maquinas,
                                                                          MantenimientoPreventivoRepositoryPort planesPreventivos) {
        return new OrdenTrabajoService(ordenes, usuarios, maquinas, planesPreventivos);
    }
}
