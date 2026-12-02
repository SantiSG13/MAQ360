package com.maq360.domain.port.in;

public interface ConsultarEstadisticasPlataformaUseCase {
    Estadisticas consultar();

    record Estadisticas(long empresas, long usuarios) { }
}
