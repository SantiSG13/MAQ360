package com.maq360.domain.model;
import java.util.*;
public final class ContinuidadMantenimiento {
    private ContinuidadMantenimiento() {}
    public static boolean incompletoAprobado(OrdenTrabajo o){return o.getTipo()==TipoOrdenTrabajo.MANTENIMIENTO && o.getEstado()==EstadoOrdenTrabajo.COMPLETADA && "INCOMPLETO".equals(o.getSeguimiento().resultado());}
    public static boolean resuelto(OrdenTrabajo o,List<OrdenTrabajo> historial){return resuelto(o,historial,new HashSet<>());}
    private static boolean resuelto(OrdenTrabajo o,List<OrdenTrabajo> historial,Set<UUID> vistos){
        if(!vistos.add(o.getId())) return false;
        return historial.stream().filter(n->o.getId().equals(n.getMantenimientoAnteriorId()) && o.getEmpresaId().equals(n.getEmpresaId()) && Objects.equals(o.getMaquinaId(),n.getMaquinaId()) && n.getTipo()==TipoOrdenTrabajo.MANTENIMIENTO && n.getEstado()==EstadoOrdenTrabajo.COMPLETADA)
            .anyMatch(n->"COMPLETO".equals(n.getSeguimiento().resultado()) || incompletoAprobado(n) && resuelto(n,historial,new HashSet<>(vistos)));
    }
}
