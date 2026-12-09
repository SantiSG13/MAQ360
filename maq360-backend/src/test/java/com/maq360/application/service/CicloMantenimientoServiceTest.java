package com.maq360.application.service;

import com.maq360.domain.model.*;
import com.maq360.domain.port.in.GestionarOrdenesTrabajoUseCase;
import com.maq360.domain.port.out.*;
import com.maq360.domain.exception.*;
import com.maq360.application.service.CicloMantenimientoService.*;
import org.junit.jupiter.api.*;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import java.time.*;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class CicloMantenimientoServiceTest {
    final UUID empresa=UUID.randomUUID(), maquinaId=UUID.randomUUID();
    final Usuario tecnico=Usuario.crearUsuarioEmpresa(empresa,"Técnico","tecnico@example.test","ficticio",RolUsuario.TECNICO);
    final Usuario jefe=Usuario.crearUsuarioEmpresa(empresa,"Jefe","jefe@example.test","ficticio",RolUsuario.ADMINISTRADOR);
    final OrdenTrabajoRepositoryPort ordenes=mock(OrdenTrabajoRepositoryPort.class);
    final UsuarioRepositoryPort usuarios=mock(UsuarioRepositoryPort.class);
    final MaquinaRepositoryPort maquinas=mock(MaquinaRepositoryPort.class);
    final GestionarOrdenesTrabajoUseCase revisiones=mock(GestionarOrdenesTrabajoUseCase.class);
    final CicloMantenimientoService servicio=new CicloMantenimientoService(ordenes,usuarios,maquinas,revisiones);
    final Maquina maquina=mock(Maquina.class);
    OrdenTrabajo orden;
    @BeforeEach void configurar() {
        orden=OrdenTrabajo.crear(empresa,maquinaId,tecnico.getId(),jefe.getId(),TipoOrdenTrabajo.MANTENIMIENTO,"Revisión","Problema original",PrioridadOrdenTrabajo.ALTA,LocalDate.now(ZoneId.of("America/Bogota")),LocalDate.now().plusDays(7));
        when(ordenes.buscarParaActualizar(orden.getId(),empresa)).thenReturn(Optional.of(orden));
        when(usuarios.buscarParaActualizar(tecnico.getId())).thenReturn(Optional.of(tecnico));
        when(usuarios.buscarParaActualizar(jefe.getId())).thenReturn(Optional.of(jefe));
        when(maquinas.buscarParaActualizar(maquinaId,empresa)).thenReturn(Optional.of(maquina));
        when(maquina.getEmpresaId()).thenReturn(empresa);
        when(maquina.getEstadoOperativo()).thenReturn(EstadoOperativo.EN_ESPERA_MANTENIMIENTO);
        when(ordenes.listarPorEmpresa(empresa)).thenAnswer(i->List.of(orden));
        when(ordenes.guardar(any())).thenAnswer(i->i.getArgument(0));
        when(revisiones.resolverRevision(eq(empresa),eq(orden.getId()),anyBoolean(),any())).thenAnswer(i->{
            // Reutiliza las reglas reales del dominio, incluida la preservación del contenido.
            orden.resolverRevision(i.getArgument(2),i.getArgument(3));return orden;
        });
    }
    OrdenTrabajo accion(Accion a,String resultado,String pendientes) {
        return servicio.ejecutar(empresa,orden.getId(),tecnico.getId(),RolUsuario.TECNICO,
            new Cambio(a,orden.getSeguimiento().version(),"Diagnóstico y trabajos realizados","Filtro",resultado,pendientes,null));
    }
    void iniciar() { accion(Accion.INICIAR,null,null); }
    void enviar(String resultado) { iniciar();accion(Accion.ENVIAR,resultado,"Falta verificar el motor"); }
    @Test void iniciaYRegistraHoraBackendSinReactivar() {
        iniciar();assertEquals(EstadoOrdenTrabajo.EN_PROGRESO,orden.getEstado());assertNotNull(orden.getSeguimiento().inicioReal());
        verify(maquina).ponerEnMantenimiento();verify(maquina,never()).reactivarOperacion();
    }
    @Test void inicioRepetidoNoReiniciaFecha() {
        iniciar();var inicio=orden.getSeguimiento().inicioReal();assertThrows(IllegalArgumentException.class,this::iniciar);assertEquals(inicio,orden.getSeguimiento().inicioReal());
    }
    @Test void noIniciaAntesDeFecha() {
        var futura=OrdenTrabajo.crear(empresa,maquinaId,tecnico.getId(),jefe.getId(),TipoOrdenTrabajo.MANTENIMIENTO,"Futura","Revisión",PrioridadOrdenTrabajo.MEDIA,LocalDate.now(ZoneId.of("America/Bogota")).plusDays(1),null);
        when(ordenes.buscarParaActualizar(futura.getId(),empresa)).thenReturn(Optional.of(futura));
        assertThrows(IllegalArgumentException.class,()->servicio.ejecutar(empresa,futura.getId(),tecnico.getId(),RolUsuario.TECNICO,new Cambio(Accion.INICIAR,0,null,null,null,null,null)));
    }
    @Test void rechazaTecnicoInactivo() { tecnico.desactivar();assertThrows(AccesoDenegadoException.class,this::iniciar); }
    @Test void rechazaTecnicoNoAsignado() {
        var otro=Usuario.crearUsuarioEmpresa(empresa,"Otro","otro@example.test","ficticio",RolUsuario.TECNICO);
        when(usuarios.buscarParaActualizar(otro.getId())).thenReturn(Optional.of(otro));
        assertThrows(AccesoDenegadoException.class,()->servicio.ejecutar(empresa,orden.getId(),otro.getId(),RolUsuario.TECNICO,new Cambio(Accion.INICIAR,0,null,null,null,null,null)));
    }
    @Test void rechazaEmpresaAjenaSinModificar() {assertThrows(OrdenTrabajoNoEncontradaException.class,()->servicio.ejecutar(UUID.randomUUID(),orden.getId(),tecnico.getId(),RolUsuario.TECNICO,new Cambio(Accion.INICIAR,0,null,null,null,null,null)));verify(maquinas,never()).guardar(any());}
    @ParameterizedTest @EnumSource(value=RolUsuario.class,names={"OPERARIO","SUPER_ADMIN","ADMINISTRADOR"})
    void noIniciaConRolAjeno(RolUsuario rol) {assertThrows(AccesoDenegadoException.class,()->servicio.ejecutar(empresa,orden.getId(),tecnico.getId(),rol,new Cambio(Accion.INICIAR,0,null,null,null,null,null)));}
    @Test void conservaFueraDeServicio() {when(maquina.getEstadoOperativo()).thenReturn(EstadoOperativo.FUERA_DE_SERVICIO);iniciar();verify(maquina,never()).ponerEnMantenimiento();verify(maquina,never()).reactivarOperacion();}
    @Test void rechazaOtraIntervencion() {var otra=OrdenTrabajo.crear(empresa,maquinaId,tecnico.getId(),jefe.getId(),TipoOrdenTrabajo.MANTENIMIENTO,"Otra","Problema",PrioridadOrdenTrabajo.MEDIA,null,null);when(ordenes.listarPorEmpresa(empresa)).thenReturn(List.of(orden,otra));assertThrows(IllegalArgumentException.class,this::iniciar);}
    @Test void guardaUnicoInformeSinFinalizarYConservaPlazo() {var limite=orden.getFechaLimite();iniciar();accion(Accion.GUARDAR,null,null);accion(Accion.GUARDAR,null,null);assertEquals(EstadoOrdenTrabajo.EN_PROGRESO,orden.getEstado());assertEquals("Diagnóstico y trabajos realizados",orden.getInforme());assertEquals("Filtro",orden.getMaterialesUsados());assertEquals(limite,orden.getFechaLimite());assertNull(orden.getSeguimiento().enviadoAt());assertEquals(3,orden.getSeguimiento().version());}
    @Test void rechazaActualizacionDesfasada() {iniciar();assertThrows(IllegalArgumentException.class,()->servicio.ejecutar(empresa,orden.getId(),tecnico.getId(),RolUsuario.TECNICO,new Cambio(Accion.GUARDAR,0,"Viejo",null,null,null,null)));assertNull(orden.getInforme());}
    @Test void enviaCompletoSinReactivar() {enviar("COMPLETO");assertEquals(EstadoOrdenTrabajo.EN_REVISION,orden.getEstado());assertEquals("COMPLETO",orden.getSeguimiento().resultado());assertNotNull(orden.getSeguimiento().enviadoAt());verify(maquina,never()).reactivarOperacion();}
    @Test void enviaIncompletoConExplicacion() {enviar("INCOMPLETO");assertEquals(EstadoOrdenTrabajo.EN_REVISION,orden.getEstado());assertEquals("Falta verificar el motor",orden.getSeguimiento().pendientes());}
    @Test void exigeExplicacionIncompleto() {iniciar();assertThrows(IllegalArgumentException.class,()->accion(Accion.ENVIAR,"INCOMPLETO",""));assertEquals(EstadoOrdenTrabajo.EN_PROGRESO,orden.getEstado());}
    @Test void exigeSeleccionResultado() {iniciar();assertThrows(IllegalArgumentException.class,()->accion(Accion.ENVIAR,null,null));}
    @Test void noEditaDuranteRevisionNiDuplicaEnvio() {enviar("COMPLETO");assertThrows(IllegalArgumentException.class,()->accion(Accion.GUARDAR,null,null));assertThrows(IllegalArgumentException.class,()->accion(Accion.ENVIAR,"COMPLETO",null));}
    OrdenTrabajo revisar(Accion accion,String comentario) {return servicio.ejecutar(empresa,orden.getId(),jefe.getId(),RolUsuario.ADMINISTRADOR,new Cambio(accion,orden.getSeguimiento().version(),null,null,null,null,comentario));}
    @Test void apruebaSinReactivarYRegistraRevisor() {enviar("INCOMPLETO");revisar(Accion.APROBAR,"Informe recibido, queda pendiente reparación");assertEquals(EstadoOrdenTrabajo.COMPLETADA,orden.getEstado());assertEquals(jefe.getId(),orden.getSeguimiento().revisorId());assertTrue(orden.getSeguimiento().historialRevision().contains("Informe recibido"));verify(maquina,never()).reactivarOperacion();assertThrows(IllegalArgumentException.class,()->revisar(Accion.APROBAR,null));}
    @Test void devuelveConservandoInformeMaterialesYPlazo() {enviar("COMPLETO");var plazo=orden.getFechaLimite();revisar(Accion.DEVOLVER,"Añadir mediciones");assertEquals(EstadoOrdenTrabajo.EN_PROGRESO,orden.getEstado());assertEquals("Filtro",orden.getMaterialesUsados());assertNotNull(orden.getInforme());assertEquals(plazo,orden.getFechaLimite());assertTrue(orden.getSeguimiento().historialRevision().contains("Añadir mediciones"));}
    @Test void devolucionExigeComentario() {enviar("COMPLETO");assertThrows(IllegalArgumentException.class,()->revisar(Accion.DEVOLVER," "));}
    @Test void tecnicoNoAprueba() {enviar("COMPLETO");assertThrows(AccesoDenegadoException.class,()->accion(Accion.APROBAR,null,null));}
    @Test void reservaRechazaOperariosSinAlterarHorario() {when(maquinas.tieneProgramaciones(empresa,maquinaId)).thenReturn(true);assertThrows(IllegalArgumentException.class,()->servicio.reservarNueva(orden));verify(maquinas,never()).guardar(any());}
    @Test void noDevuelveATecnicoInactivoConReglasReales() {
        enviar("COMPLETO");tecnico.desactivar();
        var real=new OrdenTrabajoService(ordenes,usuarios,maquinas,mock(MantenimientoPreventivoRepositoryPort.class));
        var cicloReal=new CicloMantenimientoService(ordenes,usuarios,maquinas,real);
        assertThrows(IllegalArgumentException.class,()->cicloReal.ejecutar(empresa,orden.getId(),jefe.getId(),RolUsuario.ADMINISTRADOR,new Cambio(Accion.DEVOLVER,orden.getSeguimiento().version(),null,null,null,null,"Continuar revisión")));
        assertEquals(EstadoOrdenTrabajo.EN_REVISION,orden.getEstado());assertEquals("Filtro",orden.getMaterialesUsados());
    }
    @Test void informeIncompletoAprobadoNoPermiteReactivar() {
        enviar("INCOMPLETO");revisar(Accion.APROBAR,"Pendiente reparación");
        var activos=new MaquinaService(maquinas,ordenes);
        assertThrows(IllegalArgumentException.class,()->activos.cambiarEstado(maquinaId,empresa,EstadoOperativo.OPERATIVA));
        verify(maquina,never()).reactivarOperacion();
    }
    @Test void noIniciaConAsignacionesHistoricasVigentes() {
        when(maquinas.tieneProgramaciones(empresa,maquinaId)).thenReturn(true);
        assertThrows(IllegalArgumentException.class,this::iniciar);assertEquals(EstadoOrdenTrabajo.PENDIENTE,orden.getEstado());
    }
    @Test void jefeDeOtraEmpresaNoRevisa() {
        enviar("COMPLETO");
        assertThrows(OrdenTrabajoNoEncontradaException.class,()->servicio.ejecutar(UUID.randomUUID(),orden.getId(),jefe.getId(),RolUsuario.ADMINISTRADOR,new Cambio(Accion.APROBAR,orden.getSeguimiento().version(),null,null,null,null,null)));
        assertEquals(EstadoOrdenTrabajo.EN_REVISION,orden.getEstado());
    }
    @Test void recargaMedianteAdaptadorConservaBorradorYMetadatos() {
        iniciar();accion(Accion.GUARDAR,null,null);
        var repo=mock(com.maq360.infrastructure.adapter.out.persistence.SpringDataOrdenTrabajoRepository.class);
        when(repo.save(any())).thenAnswer(i->i.getArgument(0));
        var adapter=new com.maq360.infrastructure.adapter.out.persistence.OrdenTrabajoJpaAdapter(repo);
        var recargada=adapter.guardar(orden);
        assertEquals(orden.getInforme(),recargada.getInforme());assertEquals(orden.getMaterialesUsados(),recargada.getMaterialesUsados());
        assertEquals(orden.getSeguimiento(),recargada.getSeguimiento());assertEquals(orden.getFechaLimite(),recargada.getFechaLimite());
    }


    void aprobarIncompleto(){enviar("INCOMPLETO");servicio.ejecutar(empresa,orden.getId(),jefe.getId(),RolUsuario.ADMINISTRADOR,new Cambio(Accion.APROBAR,orden.getSeguimiento().version(),null,null,null,null,null));when(usuarios.buscarPorId(tecnico.getId())).thenReturn(Optional.of(tecnico));}
    Continuacion solicitud(){return new Continuacion(tecnico.getId(),LocalDate.of(2027,1,8),"Continuación","Instalar los repuestos pendientes");}
    @Test void continuacionFuturaConservaOriginalYPlazo(){aprobarIncompleto();var informe=orden.getInforme();var version=orden.getSeguimiento().version();var n=servicio.continuar(empresa,orden.getId(),jefe.getId(),RolUsuario.ADMINISTRADOR,solicitud());assertEquals(orden.getId(),n.getMantenimientoAnteriorId());assertEquals(maquinaId,n.getMaquinaId());assertEquals(LocalDate.of(2027,1,15),n.getFechaLimite());assertEquals(informe,orden.getInforme());assertEquals(version,orden.getSeguimiento().version());assertEquals(EstadoOrdenTrabajo.COMPLETADA,orden.getEstado());}
    @Test void continuacionRechazaNoElegible(){assertThrows(IllegalArgumentException.class,()->servicio.continuar(empresa,orden.getId(),jefe.getId(),RolUsuario.ADMINISTRADOR,solicitud()));}
    @Test void continuacionRechazaTecnicoComoCreador(){aprobarIncompleto();assertThrows(AccesoDenegadoException.class,()->servicio.continuar(empresa,orden.getId(),tecnico.getId(),RolUsuario.TECNICO,solicitud()));}
    @Test void continuacionRechazaTecnicoDeOtraEmpresa(){aprobarIncompleto();var otro=Usuario.crearUsuarioEmpresa(UUID.randomUUID(),"Otro","otro@example.test","ficticio",RolUsuario.TECNICO);when(usuarios.buscarPorId(tecnico.getId())).thenReturn(Optional.of(otro));assertThrows(AccesoDenegadoException.class,()->servicio.continuar(empresa,orden.getId(),jefe.getId(),RolUsuario.ADMINISTRADOR,solicitud()));}
    @Test void continuacionRechazaDuplicadaPermiteReprogramarCancelada(){aprobarIncompleto();var n=servicio.continuar(empresa,orden.getId(),jefe.getId(),RolUsuario.ADMINISTRADOR,solicitud());when(ordenes.listarPorEmpresa(empresa)).thenReturn(List.of(orden,n));assertThrows(IllegalArgumentException.class,()->servicio.continuar(empresa,orden.getId(),jefe.getId(),RolUsuario.ADMINISTRADOR,solicitud()));n.cancelar();assertNotNull(servicio.continuar(empresa,orden.getId(),jefe.getId(),RolUsuario.ADMINISTRADOR,solicitud()));}
    @Test void independienteOCanceladaNoResuelvePeroCadenaCompletaSi(){aprobarIncompleto();var n=OrdenTrabajo.crear(empresa,maquinaId,tecnico.getId(),jefe.getId(),TipoOrdenTrabajo.MANTENIMIENTO,"Otra","Trabajo",PrioridadOrdenTrabajo.MEDIA,LocalDate.now(),null);n.cambiarEstado(EstadoOrdenTrabajo.EN_PROGRESO,null,null);n.cambiarEstado(EstadoOrdenTrabajo.EN_REVISION,"Trabajo realizado",null);n.resolverRevision(true,null);n.restaurarSeguimiento(new SeguimientoMantenimiento(0,null,null,"COMPLETO",null,null,null,null));assertFalse(ContinuidadMantenimiento.resuelto(orden,List.of(orden,n)));n.restaurarMantenimientoAnterior(orden.getId());assertTrue(ContinuidadMantenimiento.resuelto(orden,List.of(orden,n)));}

    @Test void continuacionTecnicoInactivoRechazado(){aprobarIncompleto();tecnico.desactivar();assertThrows(AccesoDenegadoException.class,()->servicio.continuar(empresa,orden.getId(),jefe.getId(),RolUsuario.ADMINISTRADOR,solicitud()));}
    @Test void continuacionOtroTecnicoActivo(){aprobarIncompleto();var otro=Usuario.crearUsuarioEmpresa(empresa,"Otro","otro@example.test","ficticio",RolUsuario.TECNICO);when(usuarios.buscarPorId(otro.getId())).thenReturn(Optional.of(otro));var n=servicio.continuar(empresa,orden.getId(),jefe.getId(),RolUsuario.ADMINISTRADOR,new Continuacion(otro.getId(),solicitud().fechaInicio(),"Otro","Pendientes originales"));assertEquals(otro.getId(),n.getAsignadoAId());}
    @Test void continuacionCanceladaNoResuelve(){aprobarIncompleto();var n=servicio.continuar(empresa,orden.getId(),jefe.getId(),RolUsuario.ADMINISTRADOR,solicitud());n.cancelar();assertFalse(ContinuidadMantenimiento.resuelto(orden,List.of(orden,n)));}
    @Test void cadenaIncompletaPermiteOtraContinuacion(){aprobarIncompleto();var n=servicio.continuar(empresa,orden.getId(),jefe.getId(),RolUsuario.ADMINISTRADOR,solicitud());n.cambiarEstado(EstadoOrdenTrabajo.EN_PROGRESO,null,null);n.cambiarEstado(EstadoOrdenTrabajo.EN_REVISION,"Falta material",null);n.resolverRevision(true,null);n.restaurarSeguimiento(new SeguimientoMantenimiento(0,null,null,"INCOMPLETO","Falta material del motor",null,null,null));when(ordenes.buscarParaActualizar(n.getId(),empresa)).thenReturn(Optional.of(n));when(ordenes.listarPorEmpresa(empresa)).thenReturn(List.of(orden,n));var ultima=servicio.continuar(empresa,n.getId(),jefe.getId(),RolUsuario.ADMINISTRADOR,solicitud());assertEquals(n.getId(),ultima.getMantenimientoAnteriorId());assertFalse(ContinuidadMantenimiento.resuelto(orden,List.of(orden,n,ultima)));}
    @Test void continuacionRechazaReferenciaEmpresaDistinta(){aprobarIncompleto();var otra=UUID.randomUUID();when(ordenes.buscarParaActualizar(orden.getId(),otra)).thenReturn(Optional.of(orden));assertThrows(AccesoDenegadoException.class,()->servicio.continuar(otra,orden.getId(),jefe.getId(),RolUsuario.ADMINISTRADOR,solicitud()));}
}
