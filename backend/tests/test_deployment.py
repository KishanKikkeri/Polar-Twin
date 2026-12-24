import pytest
from fastapi import HTTPException
from app.core.config import Settings, get_settings
from app.api.v1.runtime import mint_token
from app.main import create_app


def test_production_disables_dev_tokens(monkeypatch):
    monkeypatch.setattr(get_settings(), "environment", "production")
    with pytest.raises(HTTPException) as exc:
        mint_token(None)
    assert exc.value.status_code == 404


def test_production_requires_secret(monkeypatch):
    monkeypatch.setattr(get_settings(), "environment", "production")
    monkeypatch.setattr(get_settings(), "auth_secret", Settings(auth_secret="short").auth_secret)
    with pytest.raises(RuntimeError):
        create_app()


def test_neon_url():
    url = "postgresql://user:example@db.invalid/db?sslmode=require"
    assert Settings(database_url=url).database_url == url.replace("postgresql:", "postgresql+psycopg:")
