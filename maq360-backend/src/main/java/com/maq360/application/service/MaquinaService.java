package com.maq360.application.service;

import com.maq360.domain.exception.CodigoInternoDuplicadoException;
import com.maq360.domain.exception.MaquinaNoEncontradaException;
import com.maq360.domain.exception.NumeroSerieDuplicadoException;
import com.maq360.domain.model.EstadoOperativo;
import com.maq360.domain.model.Maquina;
import com.maq360.domain.port.in.ActualizarMaquinaUseCase;
import com.maq360.domain.port.in.CambiarEstadoMaquinaUseCase;
import com.maq360.domain.port.in.EliminarMaquinaUseCase;
import com.maq360.domain.port.in.ConsultarMaquinaUseCase;
import com.maq360.domain.port.in.RegistrarMaquinaUseCase;
import com.maq360.domain.port.out.MaquinaRepositoryPort;

import java.util.List;
import java.util.Objects;
import java.util.UUID;

/**
 * Servicio de Aplicación: Orquestador de los casos de uso de Maquinaria.
 * 
 * Implementa los puertos de entrada (UseCases) y coordina las reglas de negocio
 * comunicándose con el exterior únicamente a través del puerto de salida (MaquinaRepositoryPort).
 * 
 * Esta clase NO depende de Spring ni de JPA (es Java puro).
 */
public class MaquinaService implements
        RegistrarMaquinaUseCase,
        ConsultarMaquinaUseCase,
        ActualizarMaquinaUseCase,
        CambiarEstadoMaquinaUseCase,
        EliminarMaquinaUseCase {

    private final MaquinaRepositoryPort maquinaRepository;

    public MaquinaService(MaquinaRepositoryPort maquinaRepository) {
        this.maquinaRepository = Objects.requireNonNull(
                maquinaRepository,
                "El puerto de repositorio de máquinas es obligatorio."
        );
    }

    @Override
    public Maquina registrar(RegistrarMaquinaCommand command) {
        Objects.requireNonNull(command, "Los datos para registrar la máquina son obligatorios.");

        // 1. Creamos la entidad de dominio primero: valida obligatorios y normaliza textos
        Maquina nuevaMaquina = Maquina.crear(
                command.empresaId(),
                command.codigoInterno(),
                command.nombre(),
                command.marca(),
                command.modelo(),
                command.numeroSerie(),
                command.anioFabricacion(),
                command.ubicacion(),
                command.fechaAdquisicion(),
                command.descripcion(),
                command.estadoOperativo(),
                command.criticidad()
        );

        // 2. Validamos unicidad de código interno dentro de la misma empresa
        if (maquinaRepository.existePorEmpresaIdYCodigoInterno(
                nuevaMaquina.getEmpresaId(),
                nuevaMaquina.getCodigoInterno())) {
            throw new CodigoInternoDuplicadoException(nuevaMaquina.getCodigoInterno());
        }

        // 3. Validamos unicidad de número de serie dentro de la empresa (si se proporcionó)
        if (nuevaMaquina.getNumeroSerie() != null &&
                maquinaRepository.existePorEmpresaIdYNumeroSerie(
                        nuevaMaquina.getEmpresaId(),
                        nuevaMaquina.getNumeroSerie())) {
            throw new NumeroSerieDuplicadoException(nuevaMaquina.getNumeroSerie());
        }

        // 4. Persistimos a través del puerto de salida
        return maquinaRepository.guardar(nuevaMaquina);
    }

    @Override
    public List<Maquina> listarPorEmpresa(UUID empresaId) {
        Objects.requireNonNull(empresaId, "El identificador de la empresa es obligatorio.");
        return maquinaRepository.listarPorEmpresa(empresaId);
    }

    @Override
    public Maquina buscarPorId(UUID maquinaId, UUID empresaId) {
        Objects.requireNonNull(maquinaId, "El identificador de la máquina es obligatorio.");
        Objects.requireNonNull(empresaId, "El identificador de la empresa es obligatorio.");

        return maquinaRepository.buscarPorId(maquinaId)
                // Aislamiento multi-empresa: si pertenece a otra empresa, se trata como no encontrada
                .filter(maquina -> maquina.getEmpresaId().equals(empresaId))
                .orElseThrow(() -> new MaquinaNoEncontradaException(maquinaId));
    }

    @Override
    public Maquina buscarPorIdentificadorPublicoQR(UUID identificadorPublicoQR) {
        Objects.requireNonNull(identificadorPublicoQR, "El identificador QR es obligatorio.");

        return maquinaRepository.buscarPorIdentificadorPublicoQR(identificadorPublicoQR)
                .orElseThrow(() -> new MaquinaNoEncontradaException(
                        "No se encontró ninguna máquina asociada al código QR proporcionado."
                ));
    }

    @Override
    public Maquina actualizar(ActualizarMaquinaCommand command) {
        Objects.requireNonNull(command, "Los datos para actualizar la máquina son obligatorios.");

        // 1. Verificamos que la máquina exista y pertenezca a la empresa
        Maquina maquina = buscarPorId(command.maquinaId(), command.empresaId());

        String codigoAnterior = maquina.getCodigoInterno();
        String serieAnterior = maquina.getNumeroSerie();

        // 2. Aplicamos la actualización en el modelo de dominio (valida invariantes)
        maquina.actualizarDatosGenerales(
                command.codigoInterno(),
                command.nombre(),
                command.marca(),
                command.modelo(),
                command.numeroSerie(),
                command.anioFabricacion(),
                command.ubicacion(),
                command.fechaAdquisicion(),
                command.descripcion(),
                command.criticidad()
        );

        // 3. Si cambió el código interno, verificamos que el nuevo no esté duplicado en la empresa
        if (!Objects.equals(codigoAnterior, maquina.getCodigoInterno()) &&
                maquinaRepository.existePorEmpresaIdYCodigoInterno(
                        maquina.getEmpresaId(),
                        maquina.getCodigoInterno())) {
            throw new CodigoInternoDuplicadoException(maquina.getCodigoInterno());
        }

        // 4. Si cambió el número de serie y no es nulo, verificamos que no esté duplicado en la empresa
        if (maquina.getNumeroSerie() != null &&
                !Objects.equals(serieAnterior, maquina.getNumeroSerie()) &&
                maquinaRepository.existePorEmpresaIdYNumeroSerie(
                        maquina.getEmpresaId(),
                        maquina.getNumeroSerie())) {
            throw new NumeroSerieDuplicadoException(maquina.getNumeroSerie());
        }

        // 5. Guardamos los cambios
        return maquinaRepository.guardar(maquina);
    }

    @Override
    public Maquina cambiarEstado(UUID maquinaId, UUID empresaId, EstadoOperativo nuevoEstado) {
        Objects.requireNonNull(nuevoEstado, "El nuevo estado operativo es obligatorio.");

        Maquina maquina = buscarPorId(maquinaId, empresaId);

        switch (nuevoEstado) {
            case OPERATIVA -> maquina.reactivarOperacion();
            case EN_MANTENIMIENTO -> maquina.ponerEnMantenimiento();
            case FUERA_DE_SERVICIO -> maquina.marcarFueraDeServicio();
        }

        return maquinaRepository.guardar(maquina);
    }

    @Override
    public void eliminar(UUID maquinaId, UUID empresaId) {
        buscarPorId(maquinaId, empresaId);
        maquinaRepository.eliminar(maquinaId);
    }
}
