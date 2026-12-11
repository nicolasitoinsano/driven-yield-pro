"""RF-AUTH — Pruebas de autenticación sin base de datos ni SMTP reales."""

from contextlib import contextmanager

from fastapi.testclient import TestClient

from app.main import app
from app.routers import auth
from app.security import hash_password


client = TestClient(app)

VALID_REGISTER = {
    "nombre": "Ana Prueba",
    "username": "ana.prueba",
    "email": "ana@example.com",
    "contrasena": "ClaveSegura123",
    "telefono": "3000000000",
}


class _Cursor:
    def __init__(self, row):
        self.row = row
        self.queries = []

    def execute(self, query, params=None):
        self.queries.append((query, params))

    def fetchone(self):
        return self.row


class _Connection:
    def __init__(self, row):
        self.cursor_instance = _Cursor(row)

    def cursor(self):
        return self.cursor_instance


def _assert_invalid_payload(path, payload):
    response = client.post(path, json=payload)
    assert response.status_code == 422


def test_rf_auth_01_rechaza_inicio_de_sesion_con_campos_vacios():
    """RF-AUTH-01: No permite iniciar sesión si usuario o contraseña están vacíos."""
    _assert_invalid_payload("/api/auth/login", {"username": "   ", "contrasena": "clave"})


def test_rf_auth_02_rechaza_registro_con_correo_invalido():
    """RF-AUTH-02: Valida el formato del correo antes de iniciar el registro."""
    _assert_invalid_payload("/api/auth/register", {**VALID_REGISTER, "email": "correo-invalido"})


def test_rf_auth_03_rechaza_usuario_demasiado_corto():
    """RF-AUTH-03: Exige un nombre de usuario de al menos tres caracteres."""
    _assert_invalid_payload("/api/auth/register", {**VALID_REGISTER, "username": "ab"})


def test_rf_auth_04_rechaza_contrasena_demasiado_corta_en_registro():
    """RF-AUTH-04: Exige una contraseña de al menos seis caracteres al registrarse."""
    _assert_invalid_payload("/api/auth/register", {**VALID_REGISTER, "contrasena": "12345"})


def test_rf_auth_05_rechaza_codigo_de_verificacion_incompleto():
    """RF-AUTH-05: Solo acepta códigos de verificación de seis dígitos."""
    _assert_invalid_payload("/api/auth/verify-registration", {"email": "ana@example.com", "codigo": "123"})


def test_rf_auth_06_rechaza_contrasena_corta_al_restaurar():
    """RF-AUTH-06: Mantiene la política de contraseña al recuperar una cuenta."""
    _assert_invalid_payload("/api/auth/reset-password", {"token": "token-de-prueba", "contrasena": "12345"})


def test_rf_auth_07_registro_y_recuperacion_requieren_smtp(monkeypatch):
    """RF-AUTH-07: Impide registro y recuperación cuando el envío de correo no está configurado."""
    monkeypatch.setattr(auth, "email_is_configured", lambda: False)

    registration = client.post("/api/auth/register", json=VALID_REGISTER)
    reset = client.post("/api/auth/forgot-password", json={"email": VALID_REGISTER["email"]})

    assert registration.status_code == 503
    assert reset.status_code == 503
    assert "correos" in registration.json()["detail"].lower()


def test_rf_auth_08_inicio_de_sesion_devuelve_token_y_perfil(monkeypatch):
    """RF-AUTH-08: Inicia sesión con un usuario simulado y entrega token más perfil seguro."""
    user = {
        "id_usuario": 12,
        "nombre": "Ana Prueba",
        "username": "ana.prueba",
        "email": "ana@example.com",
        "telefono": "3000000000",
        "contrasena": hash_password("ClaveSegura123"),
    }

    @contextmanager
    def fake_db():
        yield _Connection(user)

    monkeypatch.setattr(auth, "get_db", fake_db)
    response = client.post(
        "/api/auth/login",
        json={"username": "ana.prueba", "contrasena": "ClaveSegura123"},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["user"] == {
        "id": 12,
        "nombre": "Ana Prueba",
        "username": "ana.prueba",
        "email": "ana@example.com",
        "telefono": "3000000000",
        "role": "cliente",
    }
    assert isinstance(body["token"], str) and body["token"]


def test_rf_auth_09_no_revela_si_fallo_usuario_o_contrasena(monkeypatch):
    """RF-AUTH-09: Devuelve un mensaje genérico para impedir enumerar cuentas."""
    user = {
        "id_usuario": 12,
        "nombre": "Ana Prueba",
        "username": "ana.prueba",
        "email": "ana@example.com",
        "telefono": "",
        "contrasena": hash_password("ClaveCorrecta123"),
    }

    @contextmanager
    def fake_db():
        yield _Connection(user)

    monkeypatch.setattr(auth, "get_db", fake_db)
    response = client.post(
        "/api/auth/login",
        json={"username": "ana.prueba", "contrasena": "ClaveIncorrecta"},
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Usuario o contraseña incorrectos"


def test_rf_auth_10_cierre_y_ruta_admin_sin_token_son_seguros():
    """RF-AUTH-10: Permite cerrar sesión y bloquea estadísticas de administrador sin token."""
    assert client.post("/api/auth/logout").json() == {"ok": True}

    response = client.get("/api/admin/stats")
    assert response.status_code == 401
    assert response.json()["detail"] == "No autenticado"
