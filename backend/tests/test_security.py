from app.security import (
    hash_password, verify_password, create_token, decode_token,
    hash_one_time_secret, verify_one_time_secret,
)

def test_password_hashing():
    raw_password = "SecretPassword123!"
    hashed = hash_password(raw_password)
    assert hashed != raw_password
    assert verify_password(raw_password, hashed) is True
    assert verify_password("WrongPassword", hashed) is False

def test_jwt_token_lifecycle():
    payload = {"sub": 42, "role": "cliente"}
    token = create_token(payload)
    assert isinstance(token, str)
    decoded = decode_token(token)
    assert decoded["sub"] == "42"
    assert decoded["role"] == "cliente"


def test_one_time_secret_is_hashed_and_only_accepts_its_original_value():
    secret = "123456"
    stored_hash = hash_one_time_secret(secret)
    assert stored_hash != secret
    assert verify_one_time_secret(secret, stored_hash) is True
    assert verify_one_time_secret("654321", stored_hash) is False
