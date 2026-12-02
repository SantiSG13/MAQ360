package com.maq360.infrastructure.adapter.in.rest.dto.response;

import com.maq360.domain.model.MantenimientoPreventivo;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

public record MantenimientoPreventivoResponse(UUID id, UUID empresaId, UUID maquinaId, UUID tecnicoId, UUID creadoPorId,
        String nombre, String instrucciones, int intervaloDias, LocalDate proximaFecha, boolean activo,
        UUID ordenActivaId, LocalDateTime ultimoMantenimientoAt, LocalDateTime createdAt, LocalDateTime updatedAt) {
    public static MantenimientoPreventivoResponse fromDomain(MantenimientoPreventivo p) {
        return new MantenimientoPreventivoResponse(p.getId(),p.getEmpresaId(),p.getMaquinaId(),p.getTecnicoId(),p.getCreadoPorId(),
                p.getNombre(),p.getInstrucciones(),p.getIntervaloDias(),p.getProximaFecha(),p.isActivo(),p.getOrdenActivaId(),
                p.getUltimoMantenimientoAt(),p.getCreatedAt(),p.getUpdatedAt());
    }
}
