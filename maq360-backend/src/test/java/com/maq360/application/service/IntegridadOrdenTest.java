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
    private final MaquinaRepositoryPort maquinas = mock(MaquinaRepositoryPort.class);
    private final OrdenTrabajoService servicio = new OrdenTrabajoService(
            ordenes, usuarios, maquinas, mock(MantenimientoPreventivoRepositoryPort.class));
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

    @Test
    void altaDeMantenimientoRechazaTecnicoInactivoOAjeno() {
        UUID id = UUID.randomUUID();
        var ajeno = Usuario.crearUsuarioEmpresa(UUID.randomUUID(), "Técnico ajeno", "externo@example.test", "hash-ficticio", RolUsuario.TECNICO);
        tecnico.desactivar();
        for (var candidato : List.of(tecnico, ajeno)) {
            when(usuarios.buscarParaActualizar(candidato.getId())).thenReturn(Optional.of(candidato));
            assertThrows(com.maq360.domain.exception.AccesoDenegadoException.class,
                    () -> servicio.crear(mision(id, candidato.getId())));
        }
        verifyNoInteractions(ordenes);
    }

    @Test
    void altaDeMantenimientoRechazaMaquinaAjenaEIntervencionActiva() {
        var maquina = mock(Maquina.class);
        UUID id = UUID.randomUUID();
        when(usuarios.buscarParaActualizar(tecnico.getId())).thenReturn(Optional.of(tecnico));
        assertThrows(com.maq360.domain.exception.MaquinaNoEncontradaException.class,
                () -> servicio.crear(mision(id, tecnico.getId())));

        when(maquinas.buscarParaActualizar(id, empresa)).thenReturn(Optional.of(maquina));
        when(ordenes.tieneIntervencionActiva(empresa, id)).thenReturn(true);
        assertThrows(IllegalArgumentException.class, () -> servicio.crear(mision(id, tecnico.getId())));
        verify(ordenes, never()).guardar(any());
    }

    private com.maq360.domain.port.in.GestionarOrdenesTrabajoUseCase.CrearOrdenCommand mision(UUID maquina, UUID responsable) {
        return new com.maq360.domain.port.in.GestionarOrdenesTrabajoUseCase.CrearOrdenCommand(empresa, jefe, maquina,
                responsable, TipoOrdenTrabajo.MANTENIMIENTO, "Revisión", "Trabajo de prueba", PrioridadOrdenTrabajo.MEDIA,
                java.time.LocalDate.of(2027, 1, 4), null);
    }
}
