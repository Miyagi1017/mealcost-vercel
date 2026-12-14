"""Connecteur AZ Labs Grocery API (France).

Les réponses sont gardées brutes pour ne pas inventer de champs lorsque le
fournisseur fait évoluer son schéma. Les prix de démonstration ne sont jamais
fusionnés avec les résultats de cette API.
"""
from __future__ import annotations

import os
from datetime import datetime, timezone
from typing import Any

import httpx

BASE_URL = os.getenv("GROCERY_API_BASE_URL", "https://azlabs.ai/api/v1/grocery")


class LivePriceConfigurationError(Exception):
    pass


class LivePriceProviderError(Exception):
    pass


def provider_status() -> dict[str, Any]:
    return {
        "provider": "AZ Labs Grocery API",
        "configured": bool(os.getenv("AZLABS_API_KEY")),
        "country": "fr",
        "base_url": BASE_URL,
        "note": "Les résultats dépendent du code postal et de la couverture du fournisseur.",
    }


async def compare_live_prices(query: str, postcode: str | None = None, limit: int = 10) -> dict[str, Any]:
    api_key = os.getenv("AZLABS_API_KEY")
    if not api_key:
        raise LivePriceConfigurationError(
            "Connecteur non configuré : ajoutez AZLABS_API_KEY dans le fichier .env du backend."
        )

    params: dict[str, Any] = {"q": query, "country": "fr", "limit": limit}
    if postcode:
        params["postcode"] = postcode

    headers = {
        "Authorization": f"Bearer {api_key}",
        "Accept": "application/json",
        "User-Agent": "MealCost/0.2 (+price-comparison)",
    }
    url = f"{BASE_URL.rstrip('/')}/compare"

    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(20.0)) as client:
            response = await client.get(url, params=params, headers=headers)
            if response.status_code == 401:
                raise LivePriceConfigurationError("Clé API refusée ou expirée par le fournisseur.")
            if response.status_code == 429:
                raise LivePriceProviderError("Quota API atteint. Réessayez après le renouvellement du quota.")
            response.raise_for_status()
            payload = response.json()
    except (LivePriceConfigurationError, LivePriceProviderError):
        raise
    except httpx.HTTPStatusError as exc:
        raise LivePriceProviderError(f"Le fournisseur a répondu HTTP {exc.response.status_code}.") from exc
    except (httpx.HTTPError, ValueError) as exc:
        raise LivePriceProviderError("Impossible de joindre le fournisseur ou de lire sa réponse JSON.") from exc

    return {
        "provider": "AZ Labs Grocery API",
        "country": "fr",
        "query": query,
        "postcode": postcode,
        "fetched_at": datetime.now(timezone.utc).isoformat(),
        "source_url": url,
        "data_is_live": True,
        "provider_payload": payload,
    }
