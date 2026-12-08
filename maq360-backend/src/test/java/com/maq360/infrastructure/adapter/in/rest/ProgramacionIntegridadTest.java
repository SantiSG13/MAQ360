package com.maq360.infrastructure.adapter.in.rest;

import com.maq360.domain.exception.ConflictoProgramacionException;
import com.maq360.domain.model.RolUsuario;
import com.maq360.infrastructure.adapter.out.persistence.*;
import com.maq360.infrastructure.security.UsuarioPrincipal;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ProgramacionIntegridadTest {
    private final UUID empresa = UUID.randomUUID();
    private final UUID operario = UUID.randomUUID();
    private final UUID maquina = UUID.randomUUID();
    private final SpringDataUsuarioRepository usuarios = mock(SpringDataUsuarioRepository.class);
    private final SpringDataProgramacionOperadorRepository turnos = mock(SpringDataProgramacionOperadorRepository.class);
    private final SpringDataMaquinaRepository maquinas = mock(SpringDataMaquinaRepository.class);
    private final DisponibilidadTurno disponibilidad = new DisponibilidadTurno(turnos, maquinas);

    @Test
    void rechazaOperariosInactivosODeOtraEmpresaAntesDeEscribir() {
        var usuario = mock(UsuarioEntity.class);
        var controller = new ProgramacionOperadorController(turnos, usuarios, disponibilidad);
        var jefe = new UsuarioPrincipal(UUID.randomUUID(), empresa, "jefe@example.test", RolUsuario.ADMINISTRADOR);
        var request = new ProgramacionOperadorController.ProgramacionRequest(
                maquina, "NOCHE", "22:00", "06:00", "Lunes", "", "");
        when(usuarios.buscarParaActualizar(operario)).thenReturn(Optional.of(usuario));
        when(usuario.getRol()).thenReturn(RolUsuario.OPERARIO);
        when(usuario.getEmpresaId()).thenReturn(empresa, UUID.randomUUID());

        assertTrue(assertThrows(IllegalArgumentException.class,
                () -> controller.guardar(jefe, operario, request)).getMessage().contains("activos"));
        assertThrows(IllegalArgumentException.class, () -> controller.guardar(jefe, operario, request));
        verifyNoInteractions(turnos, maquinas);
    }

    @Test
    void reactivacionConsultaSoloReservasActivasYRechazaCruceDeMedianoche() {
        var conservado = turno(operario, "Lunes", "22:00", "06:00");
        var otro = turno(UUID.randomUUID(), "Martes", "05:00", "07:00");
        when(turnos.findByEmpresaIdAndOperadorId(empresa, operario)).thenReturn(Optional.of(conservado));
        var operativa = mock(MaquinaEntity.class);
        when(operativa.getEstadoOperativo()).thenReturn(com.maq360.domain.model.EstadoOperativo.OPERATIVA);
        when(maquinas.findByIdForUpdate(maquina, empresa)).thenReturn(Optional.of(operativa));
        when(turnos.buscarReservasDeActivos(empresa, maquina)).thenReturn(List.of(), List.of(otro));

        assertDoesNotThrow(() -> disponibilidad.validar(empresa, operario));
        assertThrows(ConflictoProgramacionException.class, () -> disponibilidad.validar(empresa, operario));
        verify(turnos, never()).save(any());
    }

    @Test
    void maquinaEnEsperaNoAdmiteReservaYPermiteConservarTurnoSinMaquina() {
        var espera = mock(MaquinaEntity.class);
        when(espera.getEstadoOperativo()).thenReturn(com.maq360.domain.model.EstadoOperativo.EN_ESPERA_MANTENIMIENTO);
        when(maquinas.findByIdForUpdate(maquina, empresa)).thenReturn(Optional.of(espera));
        var inicio = java.time.LocalTime.of(22, 0);
        var fin = java.time.LocalTime.of(6, 0);
        assertThrows(ConflictoProgramacionException.class, () ->
                disponibilidad.validarReserva(empresa, operario, maquina, "Lunes", inicio, fin, "Ocupada"));
        assertDoesNotThrow(() -> disponibilidad.validarReserva(empresa, operario, null, "Lunes", inicio, fin, "Ocupada"));
        verifyNoInteractions(turnos);
    }
    private ProgramacionOperadorEntity turno(UUID usuario, String dia, String inicio, String fin) {
        return new ProgramacionOperadorEntity(UUID.randomUUID(), empresa, usuario, maquina,
                "PERSONALIZADO", inicio, fin, dia, "", "", LocalDateTime.now());
    }
}
