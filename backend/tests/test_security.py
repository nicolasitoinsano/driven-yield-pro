from datetime import datetime, timedelta, timezone

import pytest
from fastapi import HTTPException
from jose import jwt

from app import security
from app.security import (
    hash_password, verify_password, create_token, decode_token,
    hash_one_time_secret, verify_one_time_secret, get_current_user, require_admin,
)

def test_rf_seguridad_01_hashea_y_verifica_contrasenas():
    """RF-SEGURIDAD-01: Nunca guarda contraseñas en texto plano y valida el hash bcrypt."""
    raw_password = "SecretPassword123!"
    hashed = hash_password(raw_password)
    assert hashed != raw_password
    assert verify_password(raw_password, hashed) is True
    assert verify_password("WrongPassword", hashed) is False

def test_rf_seguridad_02_crea_y_decodifica_jwt_valido():
    """RF-SEGURIDAD-02: Genera JWT con identidad y rol, y luego lo valida correctamente."""
    payload = {"sub": 42, "role": "cliente"}
    token = create_token(payload)
    assert isinstance(token, str)
    decoded = decode_token(token)
    assert decoded["sub"] == "42"
    assert decoded["role"] == "cliente"


def test_rf_seguridad_03_protege_codigos_de_un_solo_uso():
    """RF-SEGURIDAD-03: Guarda códigos de verificación como HMAC y rechaza uno diferente."""
    secret = "123456"
    stored_hash = hash_one_time_secret(secret)
    assert stored_hash != secret
    assert verify_one_time_secret(secret, stored_hash) is True
    assert verify_one_time_secret("654321", stored_hash) is False


def test_rf_seguridad_04_rechaza_jwt_invalido_o_vencido():
    """RF-SEGURIDAD-04: Rechaza tokens corruptos y tokens cuya vigencia ya terminó."""
    with pytest.raises(HTTPException) as invalid:
        decode_token("esto-no-es-un-token")
    assert invalid.value.status_code == 401

    expired = jwt.encode(
        {"sub": "7", "role": "cliente", "exp": datetime.now(timezone.utc) - timedelta(minutes=1)},
        security.SECRET_KEY,
        algorithm=security.ALGORITHM,
    )
    with pytest.raises(HTTPException) as expired_error:
        decode_token(expired)
    assert expired_error.value.status_code == 401


def test_rf_seguridad_05_exige_bearer_token_completo():
    """RF-SEGURIDAD-05: Bloquea solicitudes sin Bearer token o sin identidad y rol."""
    with pytest.raises(HTTPException) as missing:
        get_current_user(None)
    assert missing.value.status_code == 401

    incomplete = create_token({"sub": 7})
    with pytest.raises(HTTPException) as malformed:
        get_current_user(f"Bearer {incomplete}")
    assert malformed.value.status_code == 401


def test_rf_seguridad_06_restringe_operaciones_admin_por_rol():
    """RF-SEGURIDAD-06: Solo un token con rol administrador pasa la protección de administrador."""
    client_token = create_token({"sub": 7, "role": "cliente"})
    with pytest.raises(HTTPException) as forbidden:
        require_admin(f"Bearer {client_token}")
    assert forbidden.value.status_code == 403

    admin_token = create_token({"sub": 1, "role": "admin"})
    assert require_admin(f"Bearer {admin_token}")["sub"] == 1
