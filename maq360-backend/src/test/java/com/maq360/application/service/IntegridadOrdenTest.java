package com.maq360.application.service;

import com.maq360.domain.exception.OrdenTrabajoNoEncontradaException;
import com.maq360.domain.model.*;
import com.maq360.domain.port.out.*;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class IntegridadOrdenTest {
    private final UUID empresa = UUID.randomUUID();
    private final UUID jefe = UUID.randomUUID();
    private final Usuario tecnico = Usuario.crearUsuarioEmpresa(
            empresa, "Técnico de prueba", "tecnico@example.test", "hash-ficticio", RolUsuario.TECNICO);
    private final OrdenTrabajoRepositoryPort ordenes = mock(OrdenTrabajoRepositoryPort.class);
    private final UsuarioRepositoryPort usuarios = mock(UsuarioRepositoryPort.class);
    private final OrdenTrabajoService servicio = new OrdenTrabajoService(
            ordenes, usuarios, mock(MaquinaRepositoryPort.class), mock(MantenimientoPreventivoRepositoryPort.class));
    private final EstadoCuentaService estadoCuenta = new EstadoCuentaService(ordenes, (empresaId, operarioId) -> {});

    @Test
    void desactivaTecnicoSinOrdenesQueRequieranSuIntervencion() {
        var completada = enRevision();
        completada.resolverRevision(true, null);
        var cancelada = nuevaOrden();
        cancelada.cancelar();
        when(ordenes.listarPorAsignado(empresa, tecnico.getId())).thenReturn(List.of(completada, cancelada, enRevision()));

        estadoCuenta.aplicar(tecnico, false);

        assertFalse(tecnico.isActivo());
    }

    @Test
    void bloqueaDesactivacionEnEstadosQueRequierenAlTecnico() {
        var pendiente = nuevaOrden();
        var enProgreso = nuevaOrden();
        enProgreso.cambiarEstado(EstadoOrdenTrabajo.EN_PROGRESO, null, null);
        var bloqueada = nuevaOrden();
        bloqueada.cambiarEstado(EstadoOrdenTrabajo.EN_PROGRESO, null, null);
        bloqueada.cambiarEstado(EstadoOrdenTrabajo.BLOQUEADA, "Pendiente de repuesto", null);
        for (var orden : List.of(pendiente, enProgreso, bloqueada)) {
            when(ordenes.listarPorAsignado(empresa, tecnico.getId())).thenReturn(List.of(orden));
            assertThrows(IllegalArgumentException.class, () -> estadoCuenta.aplicar(tecnico, false));
            assertTrue(tecnico.isActivo());
        }
    }

    @Test
    void noDevuelveAUnTecnicoInactivoNiPierdeSuInforme() {
        var orden = enRevision();
        tecnico.desactivar();
        when(ordenes.buscarParaActualizar(orden.getId(), empresa)).thenReturn(Optional.of(orden));
        when(usuarios.buscarParaActualizar(tecnico.getId())).thenReturn(Optional.of(tecnico));

        assertThrows(IllegalArgumentException.class, () -> servicio.resolverRevision(empresa, orden.getId(), false, "Corregir"));
        assertEquals(EstadoOrdenTrabajo.EN_REVISION, orden.getEstado());
        assertEquals("Informe de prueba", orden.getInforme());
        assertEquals("Filtro", orden.getMaterialesUsados());
        verify(ordenes, never()).guardar(any());
    }

    @Test
    void noActualizaOrdenFueraDeLaEmpresaNiUnaYaCancelada() {
        var orden = nuevaOrden();
        orden.cancelar();
        var otraEmpresa = UUID.randomUUID();
        when(ordenes.buscarParaActualizar(orden.getId(), empresa)).thenReturn(Optional.of(orden));
        when(usuarios.buscarParaActualizar(tecnico.getId())).thenReturn(Optional.of(tecnico));

        assertThrows(OrdenTrabajoNoEncontradaException.class, () -> servicio.cancelar(otraEmpresa, orden.getId()));
        assertThrows(IllegalArgumentException.class, () -> servicio.cambiarEstado(
                empresa, orden.getId(), tecnico.getId(), EstadoOrdenTrabajo.EN_PROGRESO, null, null));
        verify(ordenes, never()).guardar(any());
    }

    private OrdenTrabajo nuevaOrden() {
        return OrdenTrabajo.crear(empresa, UUID.randomUUID(), tecnico.getId(), jefe,
                TipoOrdenTrabajo.MANTENIMIENTO, "Revisión", "Verificar", PrioridadOrdenTrabajo.MEDIA, null, null);
    }

    private OrdenTrabajo enRevision() {
        var orden = nuevaOrden();
        orden.cambiarEstado(EstadoOrdenTrabajo.EN_PROGRESO, null, null);
        orden.cambiarEstado(EstadoOrdenTrabajo.EN_REVISION, "Informe de prueba", "Filtro");
        return orden;
    }
}
