-- Ejecutar antes/después con el backend detenido. Incluye TODOS los campos de MAQ-008.4.
BEGIN READ ONLY;
SET LOCAL statement_timeout='30s';
SELECT 'auditoria_plataforma' AS tabla,count(*) AS filas,md5(coalesce(string_agg(md5((to_jsonb(t)-'mantenimiento_anterior_id')::text),'' ORDER BY md5((to_jsonb(t)-'mantenimiento_anterior_id')::text)),'')) AS huella FROM public.auditoria_plataforma t
UNION ALL
SELECT 'empresas' AS tabla,count(*) AS filas,md5(coalesce(string_agg(md5((to_jsonb(t)-'mantenimiento_anterior_id')::text),'' ORDER BY md5((to_jsonb(t)-'mantenimiento_anterior_id')::text)),'')) AS huella FROM public.empresas t
UNION ALL
SELECT 'mantenimientos_preventivos' AS tabla,count(*) AS filas,md5(coalesce(string_agg(md5((to_jsonb(t)-'mantenimiento_anterior_id')::text),'' ORDER BY md5((to_jsonb(t)-'mantenimiento_anterior_id')::text)),'')) AS huella FROM public.mantenimientos_preventivos t
UNION ALL
SELECT 'maquinas' AS tabla,count(*) AS filas,md5(coalesce(string_agg(md5((to_jsonb(t)-'mantenimiento_anterior_id')::text),'' ORDER BY md5((to_jsonb(t)-'mantenimiento_anterior_id')::text)),'')) AS huella FROM public.maquinas t
UNION ALL
SELECT 'ordenes_trabajo' AS tabla,count(*) AS filas,md5(coalesce(string_agg(md5((to_jsonb(t)-'mantenimiento_anterior_id')::text),'' ORDER BY md5((to_jsonb(t)-'mantenimiento_anterior_id')::text)),'')) AS huella FROM public.ordenes_trabajo t
UNION ALL
SELECT 'programacion_operadores' AS tabla,count(*) AS filas,md5(coalesce(string_agg(md5((to_jsonb(t)-'mantenimiento_anterior_id')::text),'' ORDER BY md5((to_jsonb(t)-'mantenimiento_anterior_id')::text)),'')) AS huella FROM public.programacion_operadores t
UNION ALL
SELECT 'reporte_liberaciones' AS tabla,count(*) AS filas,md5(coalesce(string_agg(md5((to_jsonb(t)-'mantenimiento_anterior_id')::text),'' ORDER BY md5((to_jsonb(t)-'mantenimiento_anterior_id')::text)),'')) AS huella FROM public.reporte_liberaciones t
UNION ALL
SELECT 'reportes_operarios' AS tabla,count(*) AS filas,md5(coalesce(string_agg(md5((to_jsonb(t)-'mantenimiento_anterior_id')::text),'' ORDER BY md5((to_jsonb(t)-'mantenimiento_anterior_id')::text)),'')) AS huella FROM public.reportes_operarios t
UNION ALL
SELECT 'usuarios' AS tabla,count(*) AS filas,md5(coalesce(string_agg(md5((to_jsonb(t)-'mantenimiento_anterior_id')::text),'' ORDER BY md5((to_jsonb(t)-'mantenimiento_anterior_id')::text)),'')) AS huella FROM public.usuarios t
ORDER BY tabla;
ROLLBACK;
