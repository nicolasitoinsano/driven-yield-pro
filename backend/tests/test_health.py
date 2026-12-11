from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_rf_salud_01_api_reporta_estado_disponible():
    """RF-SALUD-01: Confirma que el endpoint raíz responde y publica el estado de la API."""
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert "api" in data
