package com.maq360.infrastructure.config;

import com.maq360.application.service.MaquinaService;
import com.maq360.domain.port.out.MaquinaRepositoryPort;
import com.maq360.domain.port.out.OrdenTrabajoRepositoryPort;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Configuración de Beans para el módulo de Maquinaria.
 * 
 * Registra MaquinaService en el contenedor de Spring desde la capa de infraestructura,
 * permitiendo aplicar los límites transaccionales de escritura en la capa de aplicación.
 */
@Configuration
public class MaquinaBeanConfig {

    @Bean
    public MaquinaService maquinaService(MaquinaRepositoryPort maquinaRepositoryPort, OrdenTrabajoRepositoryPort ordenes) {
        return new MaquinaService(maquinaRepositoryPort, ordenes);
    }
}
