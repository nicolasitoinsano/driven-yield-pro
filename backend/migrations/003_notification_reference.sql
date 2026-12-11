-- Compatibilidad con instalaciones que ya tenían la tabla notificacion.
-- Es aditiva: no borra notificaciones ni altera citas existentes.
ALTER TABLE notificacion
ADD COLUMN IF NOT EXISTS id_referencia INT;
