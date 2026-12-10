# Plan de Migración de Base de Datos: Supabase a Supabase (con Docker)
Mateopro606_
Este documento detalla el procedimiento completo, paso a paso, para migrar la base de datos de un proyecto de **Supabase (Origen)** a otro proyecto de **Supabase (Destino)** para la aplicación **Driven Yield Pro**, utilizando contenedores oficiales de **Docker** (imagen `postgres:16-alpine`).

Al usar Docker, no es necesario instalar utilidades locales como `pg_dump`, `pg_restore` o `psql` en el sistema operativo anfitrión (Windows/Linux/Mac).

---

## 1. Alcance y Esquema de Datos

La migración trasladará el esquema público (`public`), datos completos y secuencias de las siguientes entidades:

- `administrador`
- `usuario`
- `vehiculo`
- `servicio`
- `mecanico`
- `cita`
- `historial_cita`
- `password_reset_tokens`
- `producto`
- `pedido`
- `detalle_factura`
- `carrito`
- `notificacion`

---

## 2. Requisitos Previos

1. **Docker Desktop** instalado y en ejecución en la máquina.
2. **Credenciales de Supabase Origen:**
   - Cadena de conexión PostgreSQL (puerto `5432` - Conexión directa o *Session Mode*).
   - *Ejemplo:* `postgresql://postgres.[REF_ORIGEN]:[PASSWORD]@aws-1-us-east-1.pooler.supabase.com:5432/postgres`
3. **Credenciales de Supabase Destino:**
   - Proyecto recién creado en Supabase.
   - Cadena de conexión PostgreSQL (puerto `5432`).
   - *Ejemplo:* `postgresql://postgres.[REF_DESTINO]:[PASSWORD]@aws-0-us-east-1.pooler.supabase.com:5432/postgres`

> [!IMPORTANT]
> **Nota sobre el puerto de conexión en Supabase:**
> `pg_dump` y `pg_restore` requieren conexiones directas o en modo sesión (`puerto 5432`). **No** utilices el puerto `6543` (Transaction Pooler) para operaciones de volcado y restauración.

---

## 3. Preparación del Entorno de Migración

Crea una carpeta de trabajo temporal para alojar los respaldos generados:

En **PowerShell**:
```powershell
# Ubicarse en la raíz del proyecto
cd c:\Users\mateo\Downloads\driven-yield-pro

# Crear directorio de respaldos
New-Item -ItemType Directory -Force -Path .\backups
```

---

## 4. Fase 1: Extracción / Volcado (pg_dump vía Docker)

Ejecuta el contenedor de Docker para extraer el esquema `public`, los datos y las secuencias en formato personalizado binario comprimido (`custom format` `.dump`), el cual es el formato estándar recomendado por PostgreSQL para restauraciones seguras con `pg_restore`.

### Comando de exportación:

```powershell
docker run --rm `
  -v "${PWD}\backups:/backups" `
  postgres:16-alpine `
  pg_dump `
  --dbname="postgresql://postgres.[REF_ORIGEN]:[PASSWORD]@[HOST_ORIGEN]:5432/postgres" `
  --format=custom `
  --schema=public `
  --no-owner `
  --no-acl `
  --file=/backups/driven_yield_export.dump
```

### Explicación de los parámetros clave:
- `--format=custom (-Fc)`: Genera un archivo binario comprimido y optimizado.
- `--schema=public`: Limita el respaldo al esquema de la aplicación, evitando conflictos con esquemas internos de Supabase (`auth`, `storage`, `vault`, etc.).
- `--no-owner`: Omite comandos de asignación de propietario (evita errores de permisos entre distintos usuarios de proyectos Supabase).
- `--no-acl`: Omite privilegios y permisos de acceso específicos del proyecto anterior.

---

## 5. Fase 2: Restauración en Supabase Destino (pg_restore vía Docker)

Una vez generado el archivo `backups/driven_yield_export.dump`, se restaura en el nuevo proyecto de Supabase.

### Comando de restauración:

```powershell
docker run --rm `
  -v "${PWD}\backups:/backups" `
  postgres:16-alpine `
  pg_restore `
  --dbname="postgresql://postgres.[REF_DESTINO]:[PASSWORD]@[HOST_DESTINO]:5432/postgres" `
  --clean `
  --if-exists `
  --no-owner `
  --no-acl `
  --schema=public `
  /backups/driven_yield_export.dump
```

### Explicación de los parámetros clave:
- `--clean`: Limpia (elimina) tablas existentes en el destino antes de recrearlas si existieran.
- `--if-exists`: Evita errores si las tablas a eliminar aún no existen en el destino.

---

## 6. Fase 3: Sincronización de Secuencias (IDs Autoincrementables)

Para asegurar que nuevas inserciones no fallen con errores de clave duplicada (`duplicate key value violates unique constraint`), ejecutamos un script SQL que ajusta el valor actual de cada secuencia al valor máximo existente en cada tabla:

```powershell
docker run --rm -i postgres:16-alpine `
  psql "postgresql://postgres.[REF_DESTINO]:[PASSWORD]@[HOST_DESTINO]:5432/postgres" << 'EOF'
DO $$
DECLARE
    seq RECORD;
BEGIN
    FOR seq IN 
        SELECT table_name, column_name, column_default 
        FROM information_schema.columns 
        WHERE table_schema = 'public' 
          AND column_default LIKE 'nextval%'
    LOOP
        EXECUTE format('SELECT setval(pg_get_serial_sequence(''%I'', ''%I''), COALESCE(MAX(%I), 1)) FROM %I',
                       seq.table_name, seq.column_name, seq.column_name, seq.table_name);
    END LOOP;
END $$;
EOF
```

---

## 7. Fase 4: Validación y Control de Calidad

### 7.1. Verificación de conteo de registros

Ejecuta una consulta comparativa para confirmar que ambas bases de datos tienen la misma cantidad de filas:

```powershell
docker run --rm -i postgres:16-alpine `
  psql "postgresql://postgres.[REF_DESTINO]:[PASSWORD]@[HOST_DESTINO]:5432/postgres" -c "
SELECT 
  table_name, 
  (xpath('/row/cnt/text()', xml_count))[1]::text::int as total_registros
FROM (
  SELECT 
    table_name, 
    query_to_xml(format('SELECT count(*) as cnt FROM %I', table_name), false, true, '') as xml_count
  FROM information_schema.tables 
  WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
) t
ORDER BY table_name;
"
```

### 7.2. Actualizar configuración en Backend

Edita el archivo `backend/.env` con la nueva URL de conexión:

```env
SUPABASE_URL=postgresql://postgres.[REF_DESTINO]:[PASSWORD]@[HOST_DESTINO]:5432/postgres
```

### 7.3. Pruebas de integración del backend

Ejecuta las pruebas automatizadas del proyecto para validar la conectividad y funcionamiento de la API:

```powershell
cd backend
python -m pytest tests/test_health.py tests/test_security.py -v
```

---

## 8. Plan de Rollback (Contingencia)

En caso de presentarse algún error inesperado durante el cambio:
1. **El proyecto de origen permanece intacto:** Dado que el proceso solo lee del proyecto origen (`pg_dump`), los datos originales no sufren ninguna modificación ni riesgo de corrupción.
2. **Reversión inmediata:** Para revertir la aplicación al proyecto original en menos de 1 minuto:
   - Restaurar el valor original de `SUPABASE_URL` en `backend/.env`.
   - Reiniciar el servicio de FastAPI (`python run.py`).

---

## 9. Script Automatizado Todo-en-Uno (Opcional)

Si prefieres ejecutar todo el proceso con un único script de PowerShell, puedes utilizar el siguiente flujo:

```powershell
# migrate.ps1
$SOURCE_DB = "postgresql://postgres.[REF_ORIGEN]:[PASS_ORIGEN]@[HOST_ORIGEN]:5432/postgres"
$TARGET_DB = "postgresql://postgres.[REF_DESTINO]:[PASS_DESTINO]@[HOST_DESTINO]:5432/postgres"

Write-Host "1. Exportando base de datos origen con Docker..." -ForegroundColor Cyan
docker run --rm -v "${PWD}\backups:/backups" postgres:16-alpine `
  pg_dump --dbname="$SOURCE_DB" --format=custom --schema=public --no-owner --no-acl --file=/backups/backup.dump

Write-Host "2. Importando base de datos destino con Docker..." -ForegroundColor Cyan
docker run --rm -v "${PWD}\backups:/backups" postgres:16-alpine `
  pg_restore --dbname="$TARGET_DB" --clean --if-exists --no-owner --no-acl --schema=public /backups/backup.dump

Write-Host "3. Migración completada exitosamente." -ForegroundColor Green
```
