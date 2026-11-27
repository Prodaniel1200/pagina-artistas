-- ==========================================================================
-- Hip Hop Kennedy · esquema sugerido de base de datos (PostgreSQL)
-- Es una PROPUESTA para acordar con el grupo de base de datos; no se ha
-- ejecutado contra un servidor real. Ajusten nombres y tipos a su modelo.
-- ==========================================================================

create table usuarios (
  id          uuid primary key default gen_random_uuid(),
  nombre      text not null,
  correo      text not null unique,
  clave_hash  text not null,                       -- nunca guardar la contraseña en texto plano
  rol         text not null check (rol in ('artista','juradx','operador')),
  creado_en   timestamptz not null default now()
);

create table convocatorias (
  id         uuid primary key default gen_random_uuid(),
  nombre     text not null,
  localidad  text not null,
  anio       int  not null,
  estado     text not null default 'abierta' check (estado in ('abierta','cerrada'))
);

-- Las categorías cambian en cada edición: por eso dependen de la convocatoria.
create table categorias (
  id               uuid primary key default gen_random_uuid(),
  convocatoria_id  uuid not null references convocatorias(id),
  nombre           text not null
);

create table artistas (
  id                uuid primary key default gen_random_uuid(),
  usuario_id        uuid not null unique references usuarios(id),
  tipo_id           text not null,
  documento         text not null unique,          -- llave para detectar duplicados
  nombres           text not null,
  apellidos         text not null,
  nombre_artistico  text not null,
  edad              int  not null check (edad between 6 and 99),
  nacionalidad      text,
  genero            text not null,
  enfoque           text,                          -- dato sensible: opcional
  discapacidad      text,                          -- dato sensible: opcional
  direccion         text, barrio text, upz text,
  localidad         text not null,
  elementos         text[] not null,
  integrantes       int default 1,
  redes             text,
  show_en_vivo      text not null check (show_en_vivo ~* '^https?://'),  -- enlace de un show en vivo (obligatorio)
  anio_inicio       int,
  alcance_digital   int,                           -- seguidores de su red principal (lo pide la Hoja1 del Consejo)
  trayectoria       text,
  soporte           text,
  cert_emisor       text,                          -- 'Junta de Acción Comunal' | 'Declaración juramentada' | 'Otro'
  cert_fecha        date,                          -- fecha de expedición del soporte de residencia
  autoriza_representante boolean default false,    -- obligatorio si edad < 18 (Ley 1581 de 2012)
  -- UPZ de Kennedy: lista cerrada. Si localidad = 'Kennedy', la UPZ debe ser una de estas.
  check (localidad <> 'Kennedy' or upz in ('Américas','Bavaria','Calandaima','Carvajal','Castilla','Corabastos',
         'Gran Britalia','Kennedy Central','Las Margaritas','Patio Bonito','Timiza','Tintal Norte'))
);

create table inscripciones (
  id               uuid primary key default gen_random_uuid(),
  artista_id       uuid not null references artistas(id),
  convocatoria_id  uuid not null references convocatorias(id),
  categoria_id     uuid references categorias(id),
  estado           text not null default 'borrador'
                   check (estado in ('borrador','inscrito','habilitado','inhabilitado','ganador')),
  motivo           text,
  contrato         text,                           -- para ganadores: número de contrato (vacío en el 43,5 % del histórico)
  operador         text,                           -- para ganadores: operador del festival
  fecha            date not null default current_date,
  unique (artista_id, convocatoria_id),
  -- Toda inhabilitación debe quedar con su motivo.
  check (estado <> 'inhabilitado' or (motivo is not null and length(trim(motivo)) > 0))
);

create table documentos (
  id              uuid primary key default gen_random_uuid(),
  inscripcion_id  uuid not null references inscripciones(id),
  tipo            text not null check (tipo in ('identidad','residencia','hoja_vida','stage_plot')),
  ruta            text not null,                   -- ruta del archivo en el almacenamiento privado
  nombre          text not null,
  tamano          int  not null,
  subido_en       timestamptz not null default now(),
  unique (inscripcion_id, tipo)
);

create table consentimientos (
  id          uuid primary key default gen_random_uuid(),
  artista_id  uuid not null references artistas(id),
  version     text not null,
  aceptado_en timestamptz not null default now()
);

-- Regla de duplicidad: un artista no puede tener inscripciones activas en dos
-- localidades al mismo tiempo. Esta función es la que debe responder la ruta
-- GET /documentos/:documento/verificar
create or replace function verificar_documento(p_documento text, p_convocatoria uuid)
returns table (duplicado boolean, localidad text) language sql stable as $$
  select true, c.localidad
  from inscripciones i
  join artistas a on a.id = i.artista_id
  join convocatorias c on c.id = i.convocatoria_id
  where a.documento = p_documento
    and i.estado in ('inscrito','habilitado','ganador')
    and c.estado = 'abierta'
    and c.id <> p_convocatoria
  limit 1;
$$;

-- Vista para el panel de estadísticas (sin nombres ni documentos).
create view vw_estadisticas as
select c.id as convocatoria_id, i.estado, a.genero, a.localidad,
       case when a.edad <= 11 then '6 a 11 años' when a.edad <= 17 then '12 a 17 años'
            when a.edad <= 28 then '18 a 28 años' else '29 años o más' end as rango_edad,
       unnest(a.elementos) as elemento
from inscripciones i
join artistas a on a.id = i.artista_id
join convocatorias c on c.id = i.convocatoria_id
where i.estado <> 'borrador';


-- ==========================================================================
-- Verificación de residencia (OE3 del proyecto de analítica)
-- La hace el operador. «no_verificada» es un indicio para la entidad competente, no una acusación.
-- ==========================================================================
create table verificaciones_residencia (
  inscripcion_id  uuid primary key references inscripciones(id),
  estado          text not null default 'pendiente' check (estado in ('pendiente','verificada','no_verificada')),
  verificado_por  uuid references usuarios(id),
  verificado_en   timestamptz,
  nota            text
);

-- Quién cambió un estado y cuándo (trazabilidad ante una queja).
create table cambios_estado (
  id              uuid primary key default gen_random_uuid(),
  inscripcion_id  uuid not null references inscripciones(id),
  estado_anterior text,
  estado_nuevo    text not null,
  motivo          text,
  cambiado_por    uuid not null references usuarios(id),
  cambiado_en     timestamptz not null default now()
);

-- Histórico depurado y anonimizado (216 registros, 2017–2026). Sin nombres: solo el código P001, P002…
-- Los campos que el histórico no trae (localidad, género, edad) quedan fuera a propósito.
create table historico_festivales (
  codigo      text not null,                       -- misma persona o agrupación = mismo código (189 únicos)
  anio        int  not null,
  elemento    text not null,
  categoria   text,                                -- 'Sin dato' cuando venía vacío
  estado      text not null check (estado in ('ganador','habilitado','inhabilitado')),
  por_confirmar boolean not null default false     -- 88 registros marcados para confirmar con el Consejo
);

-- Casos para verificar, ANONIMIZADOS: código en vez de nombre; sin documento, dirección ni barrio.
-- «n_en_direccion» cuenta documentos distintos con la misma dirección (indicio, no prueba).
create view vw_casos_verificacion as
select 'P' || lpad((row_number() over (order by i.fecha, i.id))::text, 3, '0') as codigo,
       i.estado, a.localidad, a.upz, i.fecha,
       coalesce(v.estado, 'pendiente') as verificacion,
       (a.localidad <> 'Kennedy') as declara_fuera_de_kennedy,
       not exists (select 1 from documentos d where d.inscripcion_id = i.id and d.tipo = 'residencia') as sin_certificado,
       (select count(distinct a2.documento) from artistas a2 where lower(trim(a2.direccion)) = lower(trim(a.direccion))) as n_en_direccion
from inscripciones i
join artistas a on a.id = i.artista_id
left join verificaciones_residencia v on v.inscripcion_id = i.id
where i.estado <> 'borrador';

-- --------------------------------------------------------------------------
-- Ronda 3: lista de verificación de requisitos que hace el operador.
-- Un requisito ligado a un documento solo se marca después de abrirlo (abiertos).
-- --------------------------------------------------------------------------
create table revisiones_requisitos (
  inscripcion_id  uuid not null references inscripciones(id),
  requisito       text not null check (requisito in ('identidad','edad','residencia','hoja_vida','stage_plot','show','duplicidad','datos')),
  valor           text not null check (valor in ('cumple','no_cumple','no_aplica')),
  nota            text,
  revisado_por    uuid references usuarios(id),
  revisado_en     timestamptz not null default now(),
  primary key (inscripcion_id, requisito)
);

create table documentos_abiertos (
  inscripcion_id  uuid not null references inscripciones(id),
  tipo            text not null,                   -- tipo de documento o 'show'
  abierto_por     uuid references usuarios(id),
  abierto_en      timestamptz not null default now(),
  primary key (inscripcion_id, tipo, abierto_por)
);
