"""RF-CITAS — Pruebas unitarias de la lógica de citas sin conexión a Supabase."""

import datetime as dt

import pytest
from fastapi import HTTPException

from app.routers.citas import (
    CitaBody,
    _format_cita,
    _format_hora,
    _resolve_or_create_vehiculo,
    _resolve_servicio,
    _seleccionar_mecanico_automatico,
)


class _Cursor:
    def __init__(self, responses):
        self.responses = list(responses)
        self.queries = []

    def execute(self, query, params=None):
        self.queries.append((query, params))

    def fetchone(self):
        return self.responses.pop(0) if self.responses else None


class _Connection:
    def __init__(self, responses):
        self.cursor_instance = _Cursor(responses)

    def cursor(self):
        return self.cursor_instance


def _cita(**changes):
    values = {
        "cliente": "Ana Prueba",
        "servicio": "Cambio de aceite y filtro",
        "fecha": "2026-12-15",
        "hora": "10:00",
    }
    values.update(changes)
    return CitaBody(**values)


def test_rf_citas_01_formatea_fechas_y_horas_de_postgresql():
    """RF-CITAS-01: Convierte fechas y horas de PostgreSQL a formatos legibles por el frontend."""
    assert _format_hora(dt.timedelta(hours=9, minutes=30)) == "09:30"
    assert _format_hora(dt.time(14, 5)) == "14:05"
    assert _format_hora(None) == ""

    result = _format_cita({"fecha": dt.date(2026, 12, 15), "hora": dt.time(8, 0)})
    assert result == {"fecha": "2026-12-15", "hora": "08:00"}


def test_rf_citas_02_conserva_marca_y_modelo_sin_texto_de_vehiculo():
    """RF-CITAS-02: Guarda marca y modelo explícitos aunque el resumen de vehículo esté vacío."""
    connection = _Connection([None, {"id_vehiculo": 99}])
    vehicle_id = _resolve_or_create_vehiculo(
        connection,
        uid=7,
        body=_cita(marca="Toyota", modelo="Yaris", vehiculo=""),
    )

    assert vehicle_id == 99
    cursor = connection.cursor_instance
    assert cursor.queries[0][1] == ("Toyota", "Yaris", 7)
    assert cursor.queries[1][1] == ("Toyota", "Yaris", "2024", "N/A", "SIN-PLACA", 7)


def test_rf_citas_03_rechaza_servicio_no_registrado():
    """RF-CITAS-03: Evita agendar con un servicio inexistente o sustituirlo silenciosamente."""
    with pytest.raises(HTTPException) as error:
        _resolve_servicio(_Connection([None]), "Servicio inexistente")

    assert error.value.status_code == 400
    assert "Servicio inexistente" in error.value.detail


def test_rf_citas_04_asigna_mecanico_de_especialidad_compatible():
    """RF-CITAS-04: Busca un mecánico especializado con sintaxis compatible con Supabase/PostgreSQL."""
    connection = _Connection([{"id_mecanico": 4}])

    assert _seleccionar_mecanico_automatico(connection, "Frenos") == 4
    query, params = connection.cursor_instance.queries[0]
    assert "CONCAT" not in query
    assert "RANDOM()" in query
    assert "|| especialidad ||" in query
    assert params == ("%Frenos%", "Frenos")
