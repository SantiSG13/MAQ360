package com.maq360.infrastructure.config;

import com.maq360.application.service.MaquinaService;
import com.maq360.domain.port.out.MaquinaRepositoryPort;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Configuración de Beans para el módulo de Maquinaria.
 * 
 * Registra MaquinaService en el contenedor de Spring desde la capa de infraestructura,
 * permitiendo que la capa de aplicación permanezca completamente libre de anotaciones de Spring.
 */
@Configuration
public class MaquinaBeanConfig {

    @Bean
    public MaquinaService maquinaService(MaquinaRepositoryPort maquinaRepositoryPort) {
        return new MaquinaService(maquinaRepositoryPort);
    }
}
