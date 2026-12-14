"""Point d'entrée Vercel : sert l'API FastAPI de MealCost sous /api.

La base SQLite est recréée dans /tmp à chaque démarrage à partir du catalogue :
rien n'y est conservé. L'API n'ayant pas de comptes utilisateurs, les écritures
sont refusées, sauf si MEALCOST_ALLOW_WRITES=1 (usage local).
"""
import os
import sys
import tempfile
from pathlib import Path

if "DATABASE_URL" not in os.environ:
    db_file = Path(tempfile.gettempdir()) / f"mealcost-{os.getpid()}.db"
    db_file.unlink(missing_ok=True)
    os.environ["DATABASE_URL"] = f"sqlite:///{db_file.as_posix()}"
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "backend"))

from fastapi import FastAPI  # noqa: E402
from fastapi.responses import JSONResponse  # noqa: E402

from app.main import app as mealcost  # noqa: E402

READ_ONLY_POSTS = {"/api/budget/check"}

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)


@app.middleware("http")
async def public_rules(request, call_next):
    path = request.url.path
    is_read = request.method in ("GET", "HEAD", "OPTIONS") or path in READ_ONLY_POSTS
    if not is_read and os.getenv("MEALCOST_ALLOW_WRITES") != "1":
        return JSONResponse({"detail": "API publique en lecture seule."}, status_code=403)
    response = await call_next(request)
    if request.method == "GET" and response.status_code == 200:
        if path == "/api/catalogue":
            response.headers["Cache-Control"] = "public, max-age=0, s-maxage=86400"
        elif path in ("/api/live/tang-freres", "/api/live/paris-store"):
            response.headers["Cache-Control"] = "public, max-age=0, s-maxage=1800"
    return response


app.mount("/api", mealcost)
