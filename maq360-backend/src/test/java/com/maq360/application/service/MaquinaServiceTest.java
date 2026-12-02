package com.maq360.application.service;

import com.maq360.domain.exception.CodigoInternoDuplicadoException;
import com.maq360.domain.exception.MaquinaNoEncontradaException;
import com.maq360.domain.exception.NumeroSerieDuplicadoException;
import com.maq360.domain.model.Criticidad;
import com.maq360.domain.model.EstadoOperativo;
import com.maq360.domain.model.Maquina;
import com.maq360.domain.port.in.ActualizarMaquinaUseCase.ActualizarMaquinaCommand;
import com.maq360.domain.port.in.RegistrarMaquinaUseCase.RegistrarMaquinaCommand;
import com.maq360.domain.port.out.MaquinaRepositoryPort;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/**
 * Pruebas unitarias puras para MaquinaService.
 * 
 * Demuestra una ventaja clave de la arquitectura hexagonal:
 * podemos probar toda la lógica de negocio simulando (mock) el puerto de salida,
 * sin necesidad de levantar Spring ni conectarse a la base de datos.
 */
@ExtendWith(MockitoExtension.class)
class MaquinaServiceTest {

    @Mock
    private MaquinaRepositoryPort maquinaRepository;

    private MaquinaService maquinaService;
    private UUID empresaId;

    @BeforeEach
    void setUp() {
        maquinaService = new MaquinaService(maquinaRepository);
        empresaId = UUID.randomUUID();
    }

    @Test
    void deberiaRegistrarMaquinaCuandoDatosSonValidos() {
        var command = new RegistrarMaquinaCommand(
                empresaId,
                "TOR-001",
                "Torno CNC",
                "Haas",
                "ST-10",
                "SN-12345",
                2022,
                "Nave A",
                LocalDate.of(2023, 1, 15),
                "Torno de precisión",
                EstadoOperativo.OPERATIVA,
                Criticidad.ALTA
        );

        when(maquinaRepository.existePorEmpresaIdYCodigoInterno(empresaId, "TOR-001")).thenReturn(false);
        when(maquinaRepository.existePorEmpresaIdYNumeroSerie(empresaId, "SN-12345")).thenReturn(false);
        when(maquinaRepository.guardar(any(Maquina.class))).thenAnswer(inv -> inv.getArgument(0));

        Maquina resultado = maquinaService.registrar(command);

        assertNotNull(resultado.getId());
        assertNotNull(resultado.getIdentificadorPublicoQR());
        assertNotEquals(resultado.getId(), resultado.getIdentificadorPublicoQR());
        assertEquals("TOR-001", resultado.getCodigoInterno());
        verify(maquinaRepository).guardar(any(Maquina.class));
    }

    @Test
    void deberiaLanzarExcepcionSiCodigoInternoYaExisteEnLaEmpresa() {
        var command = new RegistrarMaquinaCommand(
                empresaId, "TOR-001", "Torno CNC", "Haas", "ST-10",
                null, 2022, "Nave A", null, null, null, null
        );

        when(maquinaRepository.existePorEmpresaIdYCodigoInterno(empresaId, "TOR-001")).thenReturn(true);

        assertThrows(CodigoInternoDuplicadoException.class, () -> maquinaService.registrar(command));
        verify(maquinaRepository, never()).guardar(any());
    }

    @Test
    void deberiaLanzarExcepcionSiNumeroSerieYaExisteEnLaEmpresa() {
        var command = new RegistrarMaquinaCommand(
                empresaId, "TOR-002", "Fresadora", "Haas", "VF-2",
                "SN-999", 2021, "Nave B", null, null, null, null
        );

        when(maquinaRepository.existePorEmpresaIdYCodigoInterno(empresaId, "TOR-002")).thenReturn(false);
        when(maquinaRepository.existePorEmpresaIdYNumeroSerie(empresaId, "SN-999")).thenReturn(true);

        assertThrows(NumeroSerieDuplicadoException.class, () -> maquinaService.registrar(command));
        verify(maquinaRepository, never()).guardar(any());
    }

    @Test
    void deberiaImpedirAccesoAMaquinaDeOtraEmpresa() {
        UUID otraEmpresaId = UUID.randomUUID();
        Maquina maquinaDeEmpresaA = Maquina.crear(
                empresaId, "TOR-001", "Torno", "Haas", "ST-10",
                null, 2022, "Nave A", null, null, null, null
        );

        when(maquinaRepository.buscarPorId(maquinaDeEmpresaA.getId()))
                .thenReturn(Optional.of(maquinaDeEmpresaA));

        assertThrows(
                MaquinaNoEncontradaException.class,
                () -> maquinaService.buscarPorId(maquinaDeEmpresaA.getId(), otraEmpresaId)
        );
    }

    @Test
    void deberiaCambiarEstadoOperativoCorrectamente() {
        Maquina maquina = Maquina.crear(
                empresaId, "TOR-001", "Torno", "Haas", "ST-10",
                null, 2022, "Nave A", null, null, EstadoOperativo.OPERATIVA, Criticidad.MEDIA
        );

        when(maquinaRepository.buscarPorId(maquina.getId())).thenReturn(Optional.of(maquina));
        when(maquinaRepository.guardar(any(Maquina.class))).thenAnswer(inv -> inv.getArgument(0));

        Maquina actualizada = maquinaService.cambiarEstado(
                maquina.getId(), empresaId, EstadoOperativo.EN_MANTENIMIENTO
        );

        assertEquals(EstadoOperativo.EN_MANTENIMIENTO, actualizada.getEstadoOperativo());
        verify(maquinaRepository).guardar(maquina);
    }

    @Test
    void deberiaActualizarDatosSinFallarPorSuPropioCodigoInterno() {
        Maquina maquina = Maquina.crear(
                empresaId, "TOR-001", "Torno", "Haas", "ST-10",
                "SN-100", 2022, "Nave A", null, null, EstadoOperativo.OPERATIVA, Criticidad.MEDIA
        );

        when(maquinaRepository.buscarPorId(maquina.getId())).thenReturn(Optional.of(maquina));
        when(maquinaRepository.guardar(any(Maquina.class))).thenAnswer(inv -> inv.getArgument(0));

        var command = new ActualizarMaquinaCommand(
                maquina.getId(), empresaId, "TOR-001", "Torno Actualizado",
                "Haas", "ST-10", "SN-100", 2022, "Nave C",
                null, "Nueva ubicación", Criticidad.ALTA
        );

        Maquina resultado = maquinaService.actualizar(command);

        assertEquals("Torno Actualizado", resultado.getNombre());
        assertEquals("Nave C", resultado.getUbicacion());
        assertEquals(Criticidad.ALTA, resultado.getCriticidad());
        verify(maquinaRepository, never()).existePorEmpresaIdYCodigoInterno(any(), any());
        verify(maquinaRepository, never()).existePorEmpresaIdYNumeroSerie(any(), any());
    }
}
