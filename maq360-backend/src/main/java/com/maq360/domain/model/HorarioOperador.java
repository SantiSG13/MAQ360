package com.maq360.domain.model;

import java.text.Normalizer;
import java.time.LocalTime;
import java.util.BitSet;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Utilidades de dominio para validar disponibilidad semanal de una máquina. */
public final class HorarioOperador {
    private static final int MINUTOS_DIA = 24 * 60;
    private static final int MINUTOS_SEMANA = 7 * MINUTOS_DIA;
    private static final String[] DIAS = {"lunes", "martes", "miercoles", "jueves", "viernes", "sabado", "domingo"};
    private static final Pattern RANGO = Pattern.compile("(lunes|martes|miercoles|jueves|viernes|sabado|domingo)\\s*(?:a|hasta|-)\\s*(lunes|martes|miercoles|jueves|viernes|sabado|domingo)");

    private HorarioOperador() {}

    public static Set<Integer> parsearDias(String texto) {
        if (texto == null || texto.isBlank()) throw new IllegalArgumentException("Selecciona al menos un día laborable.");
        String normalizado = Normalizer.normalize(texto, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT);
        if (normalizado.contains("todos") || normalizado.contains("diario") || normalizado.contains("cada dia"))
            return Set.of(0, 1, 2, 3, 4, 5, 6);

        Set<Integer> seleccionados = new HashSet<>();
        Matcher rangos = RANGO.matcher(normalizado);
        StringBuffer sinRangos = new StringBuffer();
        while (rangos.find()) {
            int inicio = indiceDia(rangos.group(1));
            int fin = indiceDia(rangos.group(2));
            int dia = inicio;
            while (true) {
                seleccionados.add(dia);
                if (dia == fin) break;
                dia = (dia + 1) % 7;
            }
            rangos.appendReplacement(sinRangos, " ");
        }
        rangos.appendTail(sinRangos);
        String resto = sinRangos.toString();
        for (int i = 0; i < DIAS.length; i++) {
            if (Pattern.compile("\\b" + DIAS[i] + "\\b").matcher(resto).find()) seleccionados.add(i);
        }
        if (seleccionados.isEmpty()) throw new IllegalArgumentException("Indica días reconocibles, por ejemplo: lunes, martes, miércoles.");
        return seleccionados;
    }

    public static boolean seCruzan(String diasA, LocalTime inicioA, LocalTime finA,
                                   String diasB, LocalTime inicioB, LocalTime finB) {
        BitSet ocupacionA = ocupacion(diasA, inicioA, finA);
        BitSet ocupacionB = ocupacion(diasB, inicioB, finB);
        ocupacionA.and(ocupacionB);
        return !ocupacionA.isEmpty();
    }

    private static BitSet ocupacion(String dias, LocalTime inicio, LocalTime fin) {
        if (inicio.equals(fin)) throw new IllegalArgumentException("La hora de inicio y fin no pueden ser iguales.");
        int minutoInicio = inicio.getHour() * 60 + inicio.getMinute();
        int minutoFin = fin.getHour() * 60 + fin.getMinute();
        BitSet minutos = new BitSet(MINUTOS_SEMANA);
        for (int dia : parsearDias(dias)) {
            int absolutoInicio = dia * MINUTOS_DIA + minutoInicio;
            int duracion = Math.floorMod(minutoFin - minutoInicio, MINUTOS_DIA);
            for (int desplazamiento = 0; desplazamiento < duracion; desplazamiento++)
                minutos.set((absolutoInicio + desplazamiento) % MINUTOS_SEMANA);
        }
        return minutos;
    }

    private static int indiceDia(String nombre) {
        for (int i = 0; i < DIAS.length; i++) if (DIAS[i].equals(nombre)) return i;
        throw new IllegalArgumentException("Día no reconocido.");
    }
}
