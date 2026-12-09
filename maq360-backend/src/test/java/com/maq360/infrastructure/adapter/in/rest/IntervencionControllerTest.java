package com.maq360.infrastructure.adapter.in.rest;

import com.maq360.application.service.CicloMantenimientoService;
import com.maq360.domain.model.*;
import com.maq360.domain.port.in.GestionarOrdenesTrabajoUseCase;
import com.maq360.domain.port.out.*;
import com.maq360.infrastructure.config.SecurityConfig;
import com.maq360.infrastructure.security.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import java.util.*;
import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest({IntervencionController.class,OrdenTrabajoController.class})
@Import(SecurityConfig.class)
@MockitoBean(types={UsuarioRepositoryPort.class,EmpresaRepositoryPort.class,JwtTokenProviderAdapter.class})
class IntervencionControllerTest {
    @Autowired MockMvc mvc;
    @MockitoBean CicloMantenimientoService ciclo;
    @MockitoBean GestionarOrdenesTrabajoUseCase ordenes;
    final UUID empresa=UUID.randomUUID(), actor=UUID.randomUUID(), id=UUID.randomUUID();
    org.springframework.test.web.servlet.request.RequestPostProcessor auth(RolUsuario rol) {
        return authentication(new UsernamePasswordAuthenticationToken(new UsuarioPrincipal(actor,empresa,"persona@example.test",rol),null,List.of(new SimpleGrantedAuthority("ROLE_"+rol))));
    }
    @Test void requiereSesion() throws Exception {mvc.perform(patch("/api/v1/ordenes/"+id+"/intervencion").contentType("application/json").content("{\"accion\":\"GUARDAR\",\"version\":0}")).andExpect(status().isUnauthorized());verifyNoInteractions(ciclo);}
    @ParameterizedTest @EnumSource(value=RolUsuario.class,names={"OPERARIO","SUPER_ADMIN"})
    void deniegaRolesNoAutorizados(RolUsuario rol) throws Exception {mvc.perform(patch("/api/v1/ordenes/"+id+"/intervencion").with(auth(rol)).contentType("application/json").content("{\"accion\":\"GUARDAR\",\"version\":0}")).andExpect(status().isForbidden());verifyNoInteractions(ciclo);}
    @Test void exigeVersionYLimitaTexto() throws Exception {
        for(var json:List.of("{\"accion\":\"GUARDAR\"}","{\"accion\":\"GUARDAR\",\"version\":-1}","{\"accion\":\"GUARDAR\",\"version\":0,\"informe\":\""+"a".repeat(4001)+"\"}"))
            mvc.perform(patch("/api/v1/ordenes/"+id+"/intervencion").with(auth(RolUsuario.TECNICO)).contentType("application/json").content(json)).andExpect(status().isBadRequest());
        verifyNoInteractions(ciclo);
    }
    @Test void transmitePrincipalRealAlCasoDeUso() throws Exception {
        var orden=OrdenTrabajo.crear(empresa,UUID.randomUUID(),actor,UUID.randomUUID(),TipoOrdenTrabajo.MANTENIMIENTO,"Revisión","Problema",PrioridadOrdenTrabajo.MEDIA,null,null);
        when(ciclo.ejecutar(eq(empresa),eq(id),eq(actor),eq(RolUsuario.TECNICO),any())).thenReturn(orden);
        mvc.perform(patch("/api/v1/ordenes/"+id+"/intervencion").with(auth(RolUsuario.TECNICO)).contentType("application/json").content("{\"accion\":\"GUARDAR\",\"version\":0,\"informe\":\"Borrador\"}")).andExpect(status().isOk()).andExpect(jsonPath("$.data.seguimiento.version").value(0));
        verify(ciclo).ejecutar(eq(empresa),eq(id),eq(actor),eq(RolUsuario.TECNICO),argThat(c->c.accion()==CicloMantenimientoService.Accion.GUARDAR&&"Borrador".equals(c.informe())));
    }
    @Test void contratoLegadoNoPermiteEnviarSinResultadoNiOmitirRevisionNueva() throws Exception {
        var orden=OrdenTrabajo.reconstituir(id,empresa,UUID.randomUUID(),actor,actor,TipoOrdenTrabajo.MANTENIMIENTO,"Revisión","Problema",PrioridadOrdenTrabajo.MEDIA,EstadoOrdenTrabajo.EN_PROGRESO,null,null,null,null,null,null,null,null);
        when(ordenes.listar(empresa,actor,RolUsuario.TECNICO)).thenReturn(List.of(orden));
        when(ordenes.listar(empresa,actor,RolUsuario.ADMINISTRADOR)).thenReturn(List.of(orden));
        mvc.perform(patch("/api/v1/ordenes/"+id+"/estado").with(auth(RolUsuario.TECNICO)).contentType("application/json").content("{\"estado\":\"EN_REVISION\",\"informe\":\"Texto\"}")).andExpect(status().isBadRequest());
        mvc.perform(patch("/api/v1/ordenes/"+id+"/revision").with(auth(RolUsuario.ADMINISTRADOR)).contentType("application/json").content("{\"aprobado\":true}")).andExpect(status().isBadRequest());
        verify(ordenes,never()).cambiarEstado(any(),any(),any(),any(),any(),any());verify(ordenes,never()).resolverRevision(any(),any(),anyBoolean(),any());
    }

    String continuacionJson(){return "{\"tecnicoId\":\""+actor+"\",\"fechaInicio\":\"2027-01-08\",\"titulo\":\"Continuación\",\"instrucciones\":\"Instalar repuestos pendientes\"}";}
    @ParameterizedTest @EnumSource(value=RolUsuario.class,names={"TECNICO","OPERARIO","SUPER_ADMIN"})
    void continuacionesSoloJefe(RolUsuario rol) throws Exception {mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/v1/ordenes/"+id+"/intervencion/continuaciones").with(auth(rol)).contentType("application/json").content(continuacionJson())).andExpect(status().isForbidden());verifyNoInteractions(ciclo);}
    @Test void continuacionRequiereSesion() throws Exception {mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/v1/ordenes/"+id+"/intervencion/continuaciones").contentType("application/json").content(continuacionJson())).andExpect(status().isUnauthorized());verifyNoInteractions(ciclo);}
    @Test void continuacionValidaFechaObligatoria() throws Exception {mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/v1/ordenes/"+id+"/intervencion/continuaciones").with(auth(RolUsuario.ADMINISTRADOR)).contentType("application/json").content("{}")).andExpect(status().isBadRequest());verifyNoInteractions(ciclo);}
    @Test void continuacionUsaPrincipalYDevuelveVinculo() throws Exception {var n=OrdenTrabajo.crear(empresa,UUID.randomUUID(),actor,actor,TipoOrdenTrabajo.MANTENIMIENTO,"Continuación","Instalar repuestos",PrioridadOrdenTrabajo.MEDIA,null,null);n.restaurarMantenimientoAnterior(id);when(ciclo.continuar(eq(empresa),eq(id),eq(actor),eq(RolUsuario.ADMINISTRADOR),any())).thenReturn(n);mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/v1/ordenes/"+id+"/intervencion/continuaciones").with(auth(RolUsuario.ADMINISTRADOR)).contentType("application/json").content(continuacionJson())).andExpect(status().isOk()).andExpect(jsonPath("$.data.mantenimientoAnteriorId").value(id.toString()));}
}
