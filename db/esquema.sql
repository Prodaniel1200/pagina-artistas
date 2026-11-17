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
  anio_inicio       int,
  trayectoria       text,
  soporte           text
);

create table inscripciones (
  id               uuid primary key default gen_random_uuid(),
  artista_id       uuid not null references artistas(id),
  convocatoria_id  uuid not null references convocatorias(id),
  categoria_id     uuid references categorias(id),
  estado           text not null default 'borrador'
                   check (estado in ('borrador','inscrito','habilitado','inhabilitado','ganador')),
  motivo           text,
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
