package com.maq360.domain.port.out;

import java.util.UUID;

public interface ValidarReactivacionOperarioPort {
    void validar(UUID empresaId, UUID operarioId);
}
