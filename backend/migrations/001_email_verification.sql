-- Ejecutar una vez en la base de datos PostgreSQL/Supabase ya existente.
-- El backend también crea pending_registration automáticamente, pero este archivo
-- deja el cambio documentado para despliegues controlados.

CREATE TABLE IF NOT EXISTS pending_registration (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(150) NOT NULL UNIQUE,
    telefono VARCHAR(50) NOT NULL DEFAULT '',
    contrasena_hash VARCHAR(255) NOT NULL,
    code_hash VARCHAR(64) NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    attempts SMALLINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
