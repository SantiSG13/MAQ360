package com.maq360.application.service;

import com.maq360.application.service.GestionReportesService.*;
import com.maq360.domain.exception.AccesoDenegadoException;
import com.maq360.domain.exception.OrdenTrabajoNoEncontradaException;
import com.maq360.domain.model.*;
import com.maq360.domain.port.in.GestionarOrdenesTrabajoUseCase;
import com.maq360.infrastructure.adapter.out.persistence.*;
import com.maq360.infrastructure.adapter.out.persistence.ReporteOperarioEntity.*;
import com.maq360.infrastructure.security.AccesoMaquinaria;
import com.maq360.infrastructure.security.UsuarioPrincipal;
import org.junit.jupiter.api.Test;

import java.time.*;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class GestionReportesServiceTest {
    private final UUID empresa = UUID.randomUUID();
    private final UUID activo = UUID.randomUUID();
    private final UUID tecnico = UUID.randomUUID();
    private final UsuarioPrincipal operario = persona(RolUsuario.OPERARIO);
    private final UsuarioPrincipal jefe = persona(RolUsuario.ADMINISTRADOR);
    private final SpringDataReporteOperarioRepository reportes = mock(SpringDataReporteOperarioRepository.class);
    private final SpringDataMaquinaRepository maquinas = mock(SpringDataMaquinaRepository.class);
    private final SpringDataProgramacionOperadorRepository horarios = mock(SpringDataProgramacionOperadorRepository.class);
    private final GestionarOrdenesTrabajoUseCase ordenes = mock(GestionarOrdenesTrabajoUseCase.class);
    private final AccesoMaquinaria acceso = mock(AccesoMaquinaria.class);
    private final GestionReportesService servicio = new GestionReportesService(reportes, maquinas, horarios, ordenes, acceso);

    @Test
    void operarioEnviaInformativoSinHorarioNiMaquina() {
        when(reportes.save(any())).thenAnswer(inv -> inv.getArgument(0));
        var reporte = servicio.crear(operario, new Nuevo(Tipo.INFORMATIVO, null, "Turno", "Novedad", PrioridadOrdenTrabajo.BAJA));
        assertEquals(operario.id(), reporte.autorId());
        assertNull(reporte.maquinaId());
        assertEquals(Estado.PENDIENTE, reporte.estado());
        verifyNoInteractions(acceso, maquinas, horarios, ordenes);
    }

    @Test
    void reporteDeMaquinariaExigeAsignacionYEmpresa() {
        when(reportes.save(any())).thenAnswer(inv -> inv.getArgument(0));
        var maquina = mock(MaquinaEntity.class);
        when(maquina.getEmpresaId()).thenReturn(empresa);
        when(maquinas.findById(activo)).thenReturn(Optional.of(maquina));
        var solicitud = new Nuevo(Tipo.MAQUINARIA, activo, "Ruido", "Ruido al iniciar", PrioridadOrdenTrabajo.ALTA);
        assertEquals(activo, servicio.crear(operario, solicitud).maquinaId());
        verify(acceso).verificarReporte(operario, activo);
        doThrow(new AccesoDenegadoException("Sin asignación")).when(acceso).verificarReporte(operario, activo);
        assertThrows(AccesoDenegadoException.class, () -> servicio.crear(operario, solicitud));
        verify(reportes, times(1)).save(any());
    }

    @Test
    void consultaDeOperarioSeLimitaAlAutorYEmpresa() {
        servicio.listar(operario);
        verify(reportes).findByEmpresaIdAndAutorIdOrderByCreadoAtDesc(empresa, operario.id());
        verifyNoMoreInteractions(reportes);
    }

    @Test
    void resolverRegistraAuditoriaYNoCambiaMaquinaNiHorario() {
        var reporte = pendiente();
        var resuelto = servicio.resolver(jefe, reporte.id, new Resolver("Recibido"));
        assertEquals(Estado.INFORMATIVO, resuelto.estado());
        assertEquals(jefe.id(), resuelto.revisorId());
        assertNotNull(resuelto.revisadoAt());
        assertEquals("Recibido", resuelto.observacion());
        assertThrows(IllegalArgumentException.class, () -> servicio.resolver(jefe, reporte.id, new Resolver(null)));
        verifyNoInteractions(ordenes, maquinas, horarios);
    }

    @Test
    void conversionVinculaOrdenYConservaTurnoYTextoOriginal() {
        var reporte = pendiente();
        var turno = new ProgramacionOperadorEntity(UUID.randomUUID(), empresa, operario.id(), activo,
                "NOCHE", "22:00", "06:00", "Lunes a viernes", "Área", null, LocalDateTime.now());
        var orden = prepararConversion(turno);
        var convertido = servicio.convertir(jefe, reporte.id, conversion(Set.of(operario.id())));

        assertEquals(Estado.CONVERTIDO, convertido.estado());
        assertEquals(orden.getId(), convertido.mantenimientoId());
        assertEquals("Descripción original", convertido.descripcion());
        assertNull(turno.getMaquinaId());
        assertEquals("NOCHE", turno.getTurno());
        assertEquals("22:00", turno.getHoraInicio());
        assertEquals("06:00", turno.getHoraFin());
        assertEquals("Lunes a viernes", turno.getDiasSemana());
        verify(maquinas.findByIdForUpdate(activo, empresa).orElseThrow()).setEstadoOperativo(EstadoOperativo.EN_ESPERA_MANTENIMIENTO);
        verify(horarios).registrarLiberaciones(eq(reporte.id), eq(empresa), eq(activo), any());
        assertThrows(IllegalArgumentException.class, () -> servicio.convertir(jefe, reporte.id, conversion(Set.of())));
        verify(ordenes, times(1)).crear(any());
    }

    @Test
    void cambioDeAsignacionObligaAConfirmarDeNuevo() {
        var reporte = pendiente();
        var turno = new ProgramacionOperadorEntity(UUID.randomUUID(), empresa, operario.id(), activo,
                "NOCHE", "22:00", "06:00", "Lunes", null, null, LocalDateTime.now());
        prepararConversion(turno);
        assertThrows(IllegalArgumentException.class, () -> servicio.convertir(jefe, reporte.id, conversion(Set.of())));
        assertEquals(Estado.PENDIENTE, reporte.estado);
        assertEquals(activo, turno.getMaquinaId());
        verify(horarios, never()).registrarLiberaciones(any(), any(), any(), any());
    }

    @Test
    void reporteDeOtraEmpresaNoPuedeConvertirse() {
        assertThrows(OrdenTrabajoNoEncontradaException.class, () -> servicio.convertir(jefe, UUID.randomUUID(), conversion(Set.of())));
        verifyNoInteractions(ordenes, maquinas, horarios);
    }

    private UsuarioPrincipal persona(RolUsuario rol) {
        return new UsuarioPrincipal(UUID.randomUUID(), empresa, "prueba@example.test", rol);
    }

    private ReporteOperarioEntity pendiente() {
        var reporte = new ReporteOperarioEntity(empresa, operario.id(), activo, Tipo.MAQUINARIA,
                PrioridadOrdenTrabajo.MEDIA, "Asunto", "Descripción original", LocalDateTime.now());
        when(reportes.buscarParaActualizar(reporte.id, empresa)).thenReturn(Optional.of(reporte));
        return reporte;
    }

    private OrdenTrabajo prepararConversion(ProgramacionOperadorEntity turno) {
        var maquina = mock(MaquinaEntity.class);
        when(maquina.getEstadoOperativo()).thenReturn(EstadoOperativo.OPERATIVA);
        when(maquinas.findByIdForUpdate(activo, empresa)).thenReturn(Optional.of(maquina));
        when(horarios.bloquearAsignaciones(empresa, activo)).thenReturn(List.of(turno));
        var orden = OrdenTrabajo.crear(empresa, activo, tecnico, jefe.id(), TipoOrdenTrabajo.MANTENIMIENTO, "Revisión",
                "Trabajo revisado", PrioridadOrdenTrabajo.ALTA, LocalDate.of(2027, 1, 4), LocalDate.of(2027, 1, 11));
        when(ordenes.crear(any())).thenReturn(orden);
        return orden;
    }

    private Convertir conversion(Set<UUID> confirmados) {
        return new Convertir(activo, tecnico, LocalDate.of(2027, 1, 4), "Revisión", "Trabajo revisado",
                PrioridadOrdenTrabajo.ALTA, confirmados);
    }
}
