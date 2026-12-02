package com.maq360.infrastructure.adapter.in.rest.mapper;

import com.maq360.domain.model.Maquina;
import com.maq360.domain.port.in.ActualizarMaquinaUseCase.ActualizarMaquinaCommand;
import com.maq360.domain.port.in.RegistrarMaquinaUseCase.RegistrarMaquinaCommand;
import com.maq360.infrastructure.adapter.in.rest.dto.request.ActualizarMaquinaRequest;
import com.maq360.infrastructure.adapter.in.rest.dto.request.RegistrarMaquinaRequest;
import com.maq360.infrastructure.adapter.in.rest.dto.response.MaquinaPasaporteResponse;
import com.maq360.infrastructure.adapter.in.rest.dto.response.MaquinaResponse;
import org.springframework.stereotype.Component;

import java.util.UUID;

/**
 * Mapper de la capa REST.
 * Traduce entre los DTOs HTTP (Request/Response) y los objetos del Dominio
 * (Commands y Maquina).
 */
@Component
public class MaquinaRestMapper {

    public RegistrarMaquinaCommand toRegistrarCommand(UUID empresaId, RegistrarMaquinaRequest request) {
        return new RegistrarMaquinaCommand(
                empresaId,
                request.codigoInterno(),
                request.nombre(),
                request.marca(),
                request.modelo(),
                request.numeroSerie(),
                request.anioFabricacion(),
                request.ubicacion(),
                request.fechaAdquisicion(),
                request.descripcion(),
                request.estadoOperativo(),
                request.criticidad()
        );
    }

    public ActualizarMaquinaCommand toActualizarCommand(
            UUID maquinaId,
            UUID empresaId,
            ActualizarMaquinaRequest request
    ) {
        return new ActualizarMaquinaCommand(
                maquinaId,
                empresaId,
                request.codigoInterno(),
                request.nombre(),
                request.marca(),
                request.modelo(),
                request.numeroSerie(),
                request.anioFabricacion(),
                request.ubicacion(),
                request.fechaAdquisicion(),
                request.descripcion(),
                request.criticidad()
        );
    }

    public MaquinaResponse toResponse(Maquina maquina) {
        return new MaquinaResponse(
                maquina.getId(),
                maquina.getEmpresaId(),
                maquina.getCodigoInterno(),
                maquina.getNombre(),
                maquina.getMarca(),
                maquina.getModelo(),
                maquina.getNumeroSerie(),
                maquina.getAnioFabricacion(),
                maquina.getUbicacion(),
                maquina.getFechaAdquisicion(),
                maquina.getDescripcion(),
                maquina.getEstadoOperativo(),
                maquina.getCriticidad(),
                maquina.getIdentificadorPublicoQR(),
                maquina.getCreatedAt(),
                maquina.getUpdatedAt()
        );
    }

    public MaquinaPasaporteResponse toPasaporteResponse(Maquina maquina) {
        return new MaquinaPasaporteResponse(
                maquina.getCodigoInterno(),
                maquina.getNombre(),
                maquina.getMarca(),
                maquina.getModelo(),
                maquina.getNumeroSerie(),
                maquina.getAnioFabricacion(),
                maquina.getUbicacion(),
                maquina.getDescripcion(),
                maquina.getEstadoOperativo(),
                maquina.getCriticidad(),
                maquina.getIdentificadorPublicoQR()
        );
    }
}
