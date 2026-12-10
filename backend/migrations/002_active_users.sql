-- Corrige instalaciones Supabase creadas con la migración inicial.
-- El panel administrativo usa este campo para las bajas lógicas.

ALTER TABLE usuario
    ADD COLUMN IF NOT EXISTS activo INT NOT NULL DEFAULT 1;
