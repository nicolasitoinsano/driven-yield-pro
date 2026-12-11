"""RF-NOTIFICACIONES — Pruebas de compatibilidad del esquema de avisos."""

from app.routers.notificaciones import _ensure_tabla


class _Cursor:
    def __init__(self):
        self.queries = []

    def execute(self, query, params=None):
        self.queries.append((query, params))


def test_rf_notificaciones_01_actualiza_tabla_existente_sin_borrar_datos():
    """RF-NOTIFICACIONES-01: Agrega id_referencia si falta en una tabla existente."""
    cursor = _Cursor()

    _ensure_tabla(cursor)

    statements = [query for query, _ in cursor.queries]
    assert any("CREATE TABLE IF NOT EXISTS notificacion" in query for query in statements)
    assert any(
        "ALTER TABLE notificacion ADD COLUMN IF NOT EXISTS id_referencia INT" in query
        for query in statements
    )
