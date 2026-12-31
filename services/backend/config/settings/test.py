"""Test settings (uses SQLite + LocMemCache when Postgres/Redis are not running)."""

import os

from .base import *  # noqa: F401, F403

DEBUG = False

if os.environ.get("USE_POSTGRES_IN_TESTS", "false").lower() != "true":
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.sqlite3",
            "NAME": ":memory:",
        }
    }

CACHES = {
    "default": {
        "BACKEND": "django.core.cache.backends.locmem.LocMemCache",
        "LOCATION": "ece-test-cache",
    }
}

PASSWORD_HASHERS = [
    "django.contrib.auth.hashers.MD5PasswordHasher",
]
