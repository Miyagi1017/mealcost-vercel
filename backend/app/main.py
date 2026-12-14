from datetime import datetime, timezone, timedelta
from typing import Optional
import json
import os
import unicodedata
from pathlib import Path
import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sqlalchemy import create_engine, String, Float, Integer, DateTime, ForeignKey, Boolean, inspect, text
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship, sessionmaker
from app.live_prices import (
    LivePriceConfigurationError, LivePriceProviderError,
    compare_live_prices, provider_status,
)

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./mealcost.db")
connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(DATABASE_URL, connect_args=connect_args)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)

class Base(DeclarativeBase): pass
class Store(Base):
    __tablename__ = "stores"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(80), unique=True)
    slug: Mapped[str] = mapped_column(String(80), unique=True)
class Product(Base):
    __tablename__ = "products"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(160), index=True)
    unit: Mapped[str] = mapped_column(String(20), default="g")
    category: Mapped[str] = mapped_column(String(80), default="Autre")
    barcode: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
class Offer(Base):
    __tablename__ = "offers"
    id: Mapped[int] = mapped_column(primary_key=True)
    product_id: Mapped[int] = mapped_column(ForeignKey("products.id"))
    store_id: Mapped[int] = mapped_column(ForeignKey("stores.id"))
    pack_quantity: Mapped[float] = mapped_column(Float)
    pack_unit: Mapped[str] = mapped_column(String(20))
    price: Mapped[float] = mapped_column(Float)
    source: Mapped[str] = mapped_column(String(80), default="Saisie manuelle")
    observed_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc))
    demo: Mapped[bool] = mapped_column(Boolean, default=True)
    postcode: Mapped[Optional[str]] = mapped_column(String(10), nullable=True, index=True)
    city: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    store_label: Mapped[Optional[str]] = mapped_column(String(180), nullable=True)
    product = relationship("Product")
    store = relationship("Store")
class Recipe(Base):
    __tablename__ = "recipes"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(160))
    slug: Mapped[Optional[str]] = mapped_column(String(120), nullable=True, index=True)
    description: Mapped[str] = mapped_column(String(500), default="")
    servings: Mapped[int] = mapped_column(Integer, default=2)
    prep_minutes: Mapped[int] = mapped_column(Integer, default=20)
    source_book_id: Mapped[Optional[int]] = mapped_column(ForeignKey("cookbook_sources.id"), nullable=True)
    source_page: Mapped[Optional[str]] = mapped_column(String(40), nullable=True)
    items = relationship("RecipeItem", cascade="all, delete-orphan", back_populates="recipe")
    source_book = relationship("CookbookSource")
class RecipeItem(Base):
    __tablename__ = "recipe_items"
    id: Mapped[int] = mapped_column(primary_key=True)
    recipe_id: Mapped[int] = mapped_column(ForeignKey("recipes.id"))
    product_id: Mapped[int] = mapped_column(ForeignKey("products.id"))
    quantity: Mapped[float] = mapped_column(Float)
    unit: Mapped[str] = mapped_column(String(20))
    recipe = relationship("Recipe", back_populates="items")
    product = relationship("Product")

class CookbookSource(Base):
    __tablename__ = "cookbook_sources"
    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(240))
    authors: Mapped[str] = mapped_column(String(240))
    publication_year: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    volume: Mapped[Optional[str]] = mapped_column(String(40), nullable=True)
    source_url: Mapped[str] = mapped_column(String(1000), unique=True)
    archive_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    description: Mapped[str] = mapped_column(String(1000), default="")
    source_type: Mapped[str] = mapped_column(String(40), default="external_pdf")

Base.metadata.create_all(engine)
# Lightweight SQLite/PostgreSQL-compatible additive migration for existing MVP databases.
with engine.begin() as conn:
    existing_columns = {c["name"] for c in inspect(engine).get_columns("offers")}
    for column, sql_type in (("postcode", "VARCHAR(10)"), ("city", "VARCHAR(100)"), ("store_label", "VARCHAR(180)")):
        if column not in existing_columns:
            conn.execute(text(f"ALTER TABLE offers ADD COLUMN {column} {sql_type}"))
    recipe_columns = {c["name"] for c in inspect(engine).get_columns("recipes")}
    for column, sql_type in (("slug", "VARCHAR(120)"), ("source_book_id", "INTEGER"), ("source_page", "VARCHAR(40)")):
        if column not in recipe_columns:
            conn.execute(text(f"ALTER TABLE recipes ADD COLUMN {column} {sql_type}"))
app = FastAPI(title="MealCost API", version="0.8.0", description="API de planification de repas, coûts, minuteurs et bibliothèque culinaire.")
allowed_origins = [origin.strip() for origin in os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",") if origin.strip()]
app.add_middleware(CORSMiddleware, allow_origins=allowed_origins, allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

class ProductIn(BaseModel): name: str; unit: str = "g"; category: str = "Autre"; barcode: Optional[str] = None
class OfferIn(BaseModel): product_id: int; store_id: int; pack_quantity: float = Field(gt=0); pack_unit: str; price: float = Field(gt=0); source: str = "Saisie manuelle"; demo: bool = True; postcode: Optional[str] = None; city: Optional[str] = None; store_label: Optional[str] = None
class ItemIn(BaseModel): product_id: int; quantity: float = Field(gt=0); unit: str
class RecipeIn(BaseModel): name: str; description: str = ""; servings: int = Field(default=2, gt=0); prep_minutes: int = Field(default=20, ge=0, le=1440); items: list[ItemIn] = []; source_book_id: Optional[int] = None; source_page: Optional[str] = None
class BudgetIn(BaseModel): budget: float = Field(ge=0); recipe_ids: list[int] = []

# Fiches éditoriales et prix estimés, générés par scripts/export-catalogue.mjs.
CATALOGUE = json.loads((Path(__file__).parent / "catalogue.json").read_text(encoding="utf-8"))
ESTIMATE_SOURCE = "Estimation MealCost"

# Seed data is deliberately marked as demo: never confuse it with live shelf prices.
def seed():
    db = SessionLocal()
    if db.query(Store).count() == 0:
        stores = [Store(name=n, slug=s) for n,s in [("Carrefour","carrefour"),("E.Leclerc","leclerc"),("Lidl","lidl"),("Aldi","aldi"),("Intermarché","intermarche"),("Auchan","auchan"),("Système U","systeme-u")]]
        db.add_all(stores); db.commit()
    cookbook_url = "https://upload.wikimedia.org/wikipedia/commons/f/fa/Encyclopedia_of_cookery%3B_1001_recipes%2C_menus_%26_rules_for_modern%2C_scientific_and_economic_cookery_%28Vol._4%29_%28IA_encyclopediaofco04chri%29.pdf"
    if not db.query(CookbookSource).filter_by(source_url=cookbook_url).first():
        db.add(CookbookSource(
            title="Encyclopedia of Cookery: 1001 Recipes, Menus & Rules for Modern, Scientific and Economic Cookery",
            authors="Eugene Christian et Molly Griswold Christian", publication_year=1920, volume="4",
            source_url=cookbook_url, archive_url="https://archive.org/details/encyclopediaofco04chri",
            description="Ouvrage historique de cuisine. Référence ajoutée à la bibliothèque MealCost ; les recettes ne sont pas encore extraites ni vérifiées dans le PDF.",
            source_type="external_pdf",
        )); db.commit()
    if not db.query(Store).filter_by(slug="tang-freres").first():
        db.add(Store(name="Tang Frères", slug="tang-freres")); db.commit()
    if not db.query(Store).filter_by(slug="paris-store").first():
        db.add(Store(name="Paris Store", slug="paris-store")); db.commit()
    if db.query(Product).count() == 0:
        store_ids = {x.slug: x.id for x in db.query(Store).all()}
        product_ids = {}
        for item in CATALOGUE["products"]:
            p = Product(name=item["name"], unit=item["unit"], category=item["category"])
            db.add(p); db.flush(); product_ids[item["key"]] = p.id
            for slug, price in item["prices"].items():
                db.add(Offer(product_id=p.id, store_id=store_ids[slug], pack_quantity=item["pack"], pack_unit=item["unit"], price=price, source=ESTIMATE_SOURCE, demo=True))
        for fiche in CATALOGUE["recipes"]:
            r = Recipe(name=fiche["name"], slug=fiche["slug"], description=fiche["description"], servings=fiche["servings"], prep_minutes=fiche["totalMin"])
            r.items = [RecipeItem(product_id=product_ids[i["product"]], quantity=i["qty"], unit=i["unit"]) for i in fiche["ingredients"]]
            db.add(r)
        db.commit()
    db.close()
seed()

def to_base(q, unit):
    u=unit.lower()
    if u in ("kg",): return q*1000,"g"
    if u in ("g",): return q,"g"
    if u in ("l",): return q*1000,"ml"
    if u in ("ml",): return q,"ml"
    if u in ("pièce","piece","pcs"): return q,"pièce"
    return q,u

def offer_cost_per_base(offer, target_unit):
    qty,unit=to_base(offer.pack_quantity,offer.pack_unit)
    if unit != target_unit: return None
    return offer.price/qty

def get_product_cost(db, product_id, quantity, unit):
    offers=db.query(Offer).filter_by(product_id=product_id).all()
    q,base=to_base(quantity,unit)
    candidates=[]
    for o in offers:
        unit_cost=offer_cost_per_base(o,base)
        if unit_cost is not None:
            candidates.append({"offer":o,"consumed":unit_cost*q,"packs":max(1,int((q/(to_base(o.pack_quantity,o.pack_unit)[0]))+0.999999))})
    if not candidates: return {"consumed_cost":None,"purchase_cost":None,"offer":None}
    real_candidates=[c for c in candidates if not c["offer"].demo]
    if real_candidates:
        candidates=real_candidates
    best=min(candidates,key=lambda x:x["consumed"])
    o=best["offer"]
    return {"consumed_cost":round(best["consumed"],2),"purchase_cost":round(best["packs"]*o.price,2),"packs":best["packs"],"offer":{"store":o.store.name,"price":o.price,"source":o.source,"demo":o.demo,"observed_at":o.observed_at.isoformat()}}

@app.get("/health")
def health(): return {"status":"ok","service":"MealCost API","version":"0.8.0"}
@app.get("/cookbooks")
def cookbooks():
    db = SessionLocal()
    rows = db.query(CookbookSource).order_by(CookbookSource.publication_year.desc().nullslast(), CookbookSource.title).all()
    out = [{"id": b.id, "title": b.title, "authors": b.authors, "publication_year": b.publication_year,
            "volume": b.volume, "source_url": b.source_url, "archive_url": b.archive_url,
            "description": b.description, "source_type": b.source_type} for b in rows]
    db.close()
    return out

@app.get("/cookbooks/{cookbook_id}")
def cookbook_detail(cookbook_id: int):
    db = SessionLocal(); book = db.get(CookbookSource, cookbook_id)
    if not book:
        db.close(); raise HTTPException(404, "Ouvrage introuvable")
    out = {"id": book.id, "title": book.title, "authors": book.authors, "publication_year": book.publication_year,
           "volume": book.volume, "source_url": book.source_url, "archive_url": book.archive_url,
           "description": book.description, "source_type": book.source_type}
    db.close(); return out

@app.get("/stores")
def stores():
    db=SessionLocal(); rows=db.query(Store).order_by(Store.name).all(); out=[{"id":x.id,"name":x.name,"slug":x.slug} for x in rows]; db.close(); return out
@app.get("/products")
def products(q: str = ""):
    db=SessionLocal(); query=db.query(Product)
    if q: query=query.filter(Product.name.ilike(f"%{q}%"))
    rows=query.order_by(Product.name).all(); out=[{"id":p.id,"name":p.name,"unit":p.unit,"category":p.category,"barcode":p.barcode} for p in rows]; db.close(); return out
@app.post("/products")
def create_product(data: ProductIn):
    db=SessionLocal(); p=Product(**data.model_dump()); db.add(p); db.commit(); db.refresh(p); out={"id":p.id,"name":p.name,"unit":p.unit,"category":p.category}; db.close(); return out
@app.get("/offers")
def offers(product_id: Optional[int]=None, postcode: Optional[str]=None):
    db=SessionLocal(); q=db.query(Offer)
    if product_id: q=q.filter_by(product_id=product_id)
    if postcode: q=q.filter(Offer.postcode == postcode)
    rows=q.all(); out=[{"id":o.id,"product_id":o.product_id,"product":o.product.name,"store_id":o.store_id,"store":o.store.name,"pack_quantity":o.pack_quantity,"pack_unit":o.pack_unit,"price":o.price,"unit_price":round(o.price/to_base(o.pack_quantity,o.pack_unit)[0],4),"unit_base":to_base(o.pack_quantity,o.pack_unit)[1],"source":o.source,"demo":o.demo,"observed_at":o.observed_at.isoformat(),"postcode":o.postcode,"city":o.city,"store_label":o.store_label} for o in rows]; db.close(); return out
@app.post("/offers")
def create_offer(data: OfferIn):
    db=SessionLocal();
    if not db.get(Product,data.product_id) or not db.get(Store,data.store_id): db.close(); raise HTTPException(404,"Produit ou magasin introuvable")
    o=Offer(**data.model_dump()); db.add(o); db.commit(); db.refresh(o); result={"id":o.id,"message":"Offre enregistrée"}; db.close(); return result
@app.get("/recipes")
def recipes():
    db=SessionLocal(); rows=db.query(Recipe).all(); out=[]
    for r in rows:
        total=0; items=[]; missing_prices=0
        for it in r.items:
            cost=get_product_cost(db,it.product_id,it.quantity,it.unit)
            if cost["consumed_cost"] is not None: total+=cost["consumed_cost"]
            else: missing_prices+=1
            items.append({"product_id":it.product_id,"product":it.product.name,"quantity":it.quantity,"unit":it.unit,"cost":cost})
        out.append({"id":r.id,"slug":r.slug,"name":r.name,"description":r.description,"servings":r.servings,"prep_minutes":r.prep_minutes,"items":items,"total_cost":round(total,2),"cost_per_serving":round(total/r.servings,2),"has_missing_prices":missing_prices>0,"missing_price_count":missing_prices,
                    "source_book_id": r.source_book_id, "source_page": r.source_page,
                    "source_book_title": r.source_book.title if r.source_book else None})
    db.close(); return out
@app.get("/catalogue")
def catalogue():
    """Fiches complètes, avec le coût de chaque ingrédient dans chaque enseigne."""
    db = SessionLocal()
    slugs = {x.id: x.slug for x in db.query(Store).all()}
    by_product = {}
    for o in db.query(Offer).all():
        by_product.setdefault(o.product_id, []).append(o)
    rows = {r.slug: r for r in db.query(Recipe).filter(Recipe.slug.isnot(None)).all()}
    out = []
    for fiche in CATALOGUE["recipes"]:
        r = rows.get(fiche["slug"])
        if not r:
            continue
        ingredients = []; total = 0.0
        for item in r.items:
            q, base = to_base(item.quantity, item.unit)
            prices = {}
            for o in by_product.get(item.product_id, []):
                unit_cost = offer_cost_per_base(o, base)
                if unit_cost is not None:
                    slug = slugs[o.store_id]
                    prices[slug] = min(prices.get(slug, float("inf")), round(unit_cost * q, 4))
            total += round(min(prices.values()), 2) if prices else 0
            ingredients.append({"product_id": item.product_id, "name": item.product.name, "qty": item.quantity, "unit": item.unit, "prices": prices})
        out.append({**fiche, "id": r.id, "ingredients": ingredients, "totalCost": round(total, 2), "costPerServing": round(total / r.servings, 2)})
    db.close()
    return {"stores": CATALOGUE["stores"], "recipes": out, "price_source": ESTIMATE_SOURCE}

@app.post("/recipes")
def create_recipe(data: RecipeIn):
    db=SessionLocal()
    if data.source_book_id and not db.get(CookbookSource, data.source_book_id):
        db.close(); raise HTTPException(404, "Ouvrage source introuvable")
    r=Recipe(name=data.name,description=data.description,servings=data.servings,prep_minutes=data.prep_minutes,source_book_id=data.source_book_id,source_page=data.source_page)
    for item in data.items:
        if not db.get(Product,item.product_id): db.close(); raise HTTPException(404,f"Produit {item.product_id} introuvable")
        r.items.append(RecipeItem(**item.model_dump()))
    db.add(r); db.commit(); db.refresh(r); result={"id":r.id,"name":r.name}; db.close(); return result
@app.delete("/recipes/{recipe_id}")
def delete_recipe(recipe_id:int):
    db=SessionLocal(); r=db.get(Recipe,recipe_id)
    if not r: db.close(); raise HTTPException(404,"Recette introuvable")
    db.delete(r); db.commit(); db.close(); return {"deleted":True}
@app.get("/compare/{product_id}")
def compare(product_id:int):
    db=SessionLocal(); p=db.get(Product,product_id)
    if not p: db.close(); raise HTTPException(404,"Produit introuvable")
    rows=db.query(Offer).filter_by(product_id=product_id).all(); out=[]
    for o in rows:
        q,u=to_base(o.pack_quantity,o.pack_unit); out.append({"store":o.store.name,"price":o.price,"pack_quantity":o.pack_quantity,"pack_unit":o.pack_unit,"unit_price":round(o.price/q,4),"unit":u,"source":o.source,"demo":o.demo,"observed_at":o.observed_at.isoformat()})
    out.sort(key=lambda x:x["unit_price"]); db.close(); return {"product":p.name,"offers":out}
def selected_recipes(db, selection):
    """Lit « slug:portions,slug:portions ». Sans sélection, toutes les recettes comptent."""
    if selection is None:
        return [(r, 1) for r in db.query(Recipe).all()]
    chosen = []
    for part in filter(None, selection.split(",")):
        slug, _, portions = part.partition(":")
        r = db.query(Recipe).filter_by(slug=slug).first()
        if not r:
            db.close(); raise HTTPException(404, f"Recette inconnue : {slug}")
        if portions and (not portions.isdigit() or not 1 <= int(portions) <= 12):
            db.close(); raise HTTPException(422, "Le nombre de portions doit être compris entre 1 et 12.")
        chosen.append((r, int(portions) / r.servings if portions else 1))
    return chosen

@app.get("/shopping/optimize")
def optimize_shopping_basket(postcode: Optional[str] = None, max_age_days: int = 180, selection: Optional[str] = None):
    """Compare les conditionnements enregistrés pour le panier consolidé.

    Les offres observées (non démo) sont prioritaires. Le résultat donne le
    panier au moins cher par produit ainsi que le coût si l'on achète dans une
    seule enseigne. Les prix communautaires restent datés et non garantis.
    """
    if postcode and (not postcode.isdigit() or len(postcode) != 5):
        raise HTTPException(422, "Le code postal doit contenir 5 chiffres.")
    if max_age_days < 1 or max_age_days > 3650:
        raise HTTPException(422, "La fraîcheur doit être comprise entre 1 et 3650 jours.")
    db=SessionLocal()
    cutoff = datetime.now(timezone.utc).replace(tzinfo=None) - timedelta(days=max_age_days)
    quantities={}
    for recipe, ratio in selected_recipes(db, selection):
        for item in recipe.items:
            key=(item.product_id,item.unit)
            quantities[key]=quantities.get(key,0)+item.quantity*ratio
    rows=[]; store_totals={}; missing=[]; split_total=0.0
    for (product_id,unit),quantity in quantities.items():
        product=db.get(Product,product_id)
        q,base=to_base(quantity,unit)
        offer_query=db.query(Offer).filter_by(product_id=product_id)
        if postcode:
            offer_query=offer_query.filter(Offer.postcode == postcode)
        offers=offer_query.all()
        compatible=[]
        for offer in offers:
            observed = offer.observed_at.replace(tzinfo=None) if offer.observed_at.tzinfo else offer.observed_at
            if not offer.demo and observed < cutoff:
                continue
            pack_q,pack_unit=to_base(offer.pack_quantity,offer.pack_unit)
            if pack_unit==base and pack_q>0:
                packs=max(1,int((q/pack_q)+0.999999))
                compatible.append({"store":offer.store.name,"store_id":offer.store_id,"packs":packs,"pack_quantity":offer.pack_quantity,"pack_unit":offer.pack_unit,"pack_price":offer.price,"purchase_total":round(packs*offer.price,2),"unit_price":round(offer.price/pack_q,5),"source":offer.source,"demo":offer.demo,"observed_at":offer.observed_at.isoformat(),"postcode":offer.postcode,"city":offer.city,"store_label":offer.store_label})
        real=[x for x in compatible if not x['demo']]
        if real: compatible=real
        if not compatible:
            missing.append(product.name)
            rows.append({"product":product.name,"quantity":quantity,"unit":unit,"offers":[],"best_offer":None})
            continue
        compatible.sort(key=lambda x:x['purchase_total'])
        best=compatible[0]
        split_total+=best['purchase_total']
        store_totals[best['store']]=round(store_totals.get(best['store'],0)+best['purchase_total'],2)
        rows.append({"product":product.name,"quantity":quantity,"unit":unit,"offers":compatible,"best_offer":best})
    # Cost of buying all available items in each single store, based on the cheapest compatible offer there.
    single_store=[]
    scoped_offers=db.query(Offer)
    if postcode: scoped_offers=scoped_offers.filter(Offer.postcode == postcode)
    all_store_names=sorted({o.store.name for o in scoped_offers.all()})
    for store_name in all_store_names:
        total=0.0; complete=True
        for row in rows:
            if not row['offers']:
                complete=False; continue
            choices=[o for o in row['offers'] if o['store']==store_name]
            if not choices: complete=False
            else: total+=min(choices,key=lambda x:x['purchase_total'])['purchase_total']
        if complete:
            single_store.append({"store":store_name,"total":round(total,2)})
    single_store.sort(key=lambda x:x['total'])
    db.close()
    return {"items":rows,"postcode":postcode,"max_age_days":max_age_days,"split_store_total":round(split_total,2),"split_store_totals":store_totals,"single_store_options":single_store,"missing_prices":sorted(set(missing)),"notice":"Les prix communautaires sont limités au code postal demandé et aux relevés non démo datant de moins de la durée choisie. Les prix peuvent différer en rayon."}


@app.post("/budget/check")
def budget_check(data: BudgetIn):
    db=SessionLocal(); total=0; missing=[]; detail=[]
    ids=data.recipe_ids or [r.id for r in db.query(Recipe).all()]
    for rid in ids:
        r=db.get(Recipe,rid)
        if not r: continue
        for it in r.items:
            c=get_product_cost(db,it.product_id,it.quantity,it.unit)
            if c["purchase_cost"] is None: missing.append(it.product.name)
            else: total+=c["purchase_cost"]
            detail.append({"product":it.product.name,"quantity":it.quantity,"unit":it.unit,"purchase_cost":c["purchase_cost"],"best_offer":c["offer"]})
    total=round(total,2); db.close(); return {"budget":data.budget,"estimated_purchase_total":total,"remaining":round(data.budget-total,2),"within_budget":total<=data.budget,"missing_prices":sorted(set(missing)),"items":detail}


def is_retailer(location, retailer):
    """Vérifie l'enseigne : Open Prices ignore en silence un filtre qu'il ne connaît pas."""
    def plain(value):
        return unicodedata.normalize("NFKD", value or "").encode("ascii", "ignore").decode().casefold()
    return plain(retailer) in plain(location.get("osm_name"))


@app.get("/live/status")
def live_price_status():
    """Indique si le connecteur de prix réel est configuré."""
    return provider_status()

@app.get("/live/compare")
async def live_price_compare(q: str, postcode: Optional[str] = None, limit: int = 10):
    """Interroge les prix du catalogue en ligne du fournisseur, sans inventer ni persister de prix."""
    query = q.strip()
    if len(query) < 2:
        raise HTTPException(422, "La recherche doit contenir au moins 2 caractères.")
    if postcode and (not postcode.isdigit() or len(postcode) != 5):
        raise HTTPException(422, "Le code postal doit contenir 5 chiffres.")
    if limit < 1 or limit > 20:
        raise HTTPException(422, "La limite doit être comprise entre 1 et 20.")
    try:
        return await compare_live_prices(query, postcode, limit)
    except LivePriceConfigurationError as exc:
        raise HTTPException(503, str(exc)) from exc
    except LivePriceProviderError as exc:
        raise HTTPException(502, str(exc)) from exc


@app.post("/live/sync-community")
async def sync_community_prices(limit: int = 100, postcode: Optional[str] = None):
    """Importe les relevés Open Prices Tang Frères et Paris Store dans le comparateur.

    Seuls les relevés avec prix EUR et conditionnement exploitable sont importés.
    Les données sont marquées non-démo, avec leur date et leur source.
    """
    if limit < 1 or limit > 100:
        raise HTTPException(422, "La limite doit être comprise entre 1 et 100.")
    if postcode and (not postcode.isdigit() or len(postcode) != 5):
        raise HTTPException(422, "Le code postal doit contenir 5 chiffres.")
    db=SessionLocal(); summary=[]
    for retailer,slug in [("Tang Frères","tang-freres"),("Paris Store","paris-store")]:
        params={"location__osm_name__like":retailer,"location__type":"OSM","currency":"EUR","type":"PRODUCT","duplicate_of__isnull":"true","order_by":"-date","size":limit}
        if postcode: params["location__osm_address_postcode"] = postcode
        try:
            async with httpx.AsyncClient(timeout=httpx.Timeout(25.0),headers={"User-Agent":"MealCost/0.5 (Open Prices community sync)"}) as client:
                response=await client.get("https://prices.openfoodfacts.org/api/v1/prices",params=params)
                response.raise_for_status(); payload=response.json()
        except httpx.HTTPStatusError as exc:
            db.close(); raise HTTPException(502,f"Open Prices ({retailer}) a répondu HTTP {exc.response.status_code}.") from exc
        except (httpx.HTTPError,ValueError) as exc:
            db.close(); raise HTTPException(502,f"Impossible de récupérer les relevés {retailer}.") from exc
        store=db.query(Store).filter_by(slug=slug).first()
        if not store:
            store=Store(name=retailer,slug=slug); db.add(store); db.commit(); db.refresh(store)
        imported=0; skipped=0; updated=0
        for item in payload.get("items",[]) if isinstance(payload,dict) else []:
            product_data=item.get("product") or {}; location=item.get("location") or {}
            name=(item.get("product_name") or product_data.get("product_name") or "").strip()
            price=item.get("price"); pack_qty=product_data.get("product_quantity"); pack_unit=(product_data.get("product_quantity_unit") or "").strip().lower()
            item_postcode = str(location.get("osm_address_postcode") or "").strip()
            if not is_retailer(location, retailer):
                skipped+=1; continue
            if postcode and item_postcode != postcode:
                skipped+=1; continue
            if not name or not isinstance(price,(int,float)) or price<=0 or not isinstance(pack_qty,(int,float)) or pack_qty<=0 or pack_unit not in ("g","kg","ml","l","cl","piece","pieces","pcs"):
                skipped+=1; continue
            barcode=item.get("product_code") or product_data.get("code")
            product=None
            if barcode:
                product=db.query(Product).filter_by(barcode=str(barcode)).first()
            if not product:
                product=db.query(Product).filter(Product.name.ilike(name)).first()
            if not product:
                category="Autre"
                product=Product(name=name,unit=pack_unit,category=category,barcode=str(barcode) if barcode else None)
                db.add(product); db.commit(); db.refresh(product)
            # Keep source date where parseable; otherwise use current UTC and retain source date in source label.
            observed=datetime.now(timezone.utc)
            raw_date=item.get("date")
            if raw_date:
                try:
                    observed=datetime.fromisoformat(str(raw_date).replace("Z","+00:00"))
                    if observed.tzinfo is None: observed=observed.replace(tzinfo=timezone.utc)
                except ValueError: pass
            source="Open Prices / Open Food Facts · relevé communautaire" + (f" · {raw_date}" if raw_date else "")
            existing=db.query(Offer).filter_by(product_id=product.id,store_id=store.id,price=float(price),pack_quantity=float(pack_qty),pack_unit=pack_unit,source=source).first()
            if existing:
                skipped+=1; continue
            db.add(Offer(product_id=product.id,store_id=store.id,pack_quantity=float(pack_qty),pack_unit=pack_unit,price=float(price),source=source,observed_at=observed, demo=False, postcode=item_postcode or None, city=location.get("osm_address_city"), store_label=location.get("osm_name") or location.get("osm_display_name")))
            imported+=1
        db.commit()
        summary.append({"retailer":retailer,"imported":imported,"skipped":skipped,"total_available":payload.get("total",0) if isinstance(payload,dict) else 0})
    db.close()
    return {"fetched_at":datetime.now(timezone.utc).isoformat(),"provider":"Open Prices / Open Food Facts","data_type":"community_observations","license":"ODbL-1.0","results":summary,"postcode_filter":postcode,"notice":"Les prix importés sont des observations communautaires datées, pas des prix officiels garantis en temps réel. Avec un code postal, seuls les relevés dont le code postal correspond exactement sont importés."}


@app.get("/live/paris-store")
async def paris_store_prices(q: Optional[str] = None, limit: int = 50, postcode: Optional[str] = None):
    """Retourne les relevés publics Open Prices observés dans les magasins Paris Store.

    Les données sont communautaires et datées, pas un flux officiel de l'enseigne.
    """
    if limit < 1 or limit > 100:
        raise HTTPException(422, "La limite doit être comprise entre 1 et 100.")
    if postcode and (not postcode.isdigit() or len(postcode) != 5):
        raise HTTPException(422, "Le code postal doit contenir 5 chiffres.")
    params = {
        "location__osm_name__like": "Paris Store",
        "location__type": "OSM",
        "currency": "EUR",
        "type": "PRODUCT",
        "duplicate_of__isnull": "true",
        "order_by": "-date",
        "size": limit,
    }
    if postcode: params["location__osm_address_postcode"] = postcode
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(20.0), headers={"User-Agent": "MealCost/0.4 (price-comparison)"}) as client:
            response = await client.get("https://prices.openfoodfacts.org/api/v1/prices", params=params)
            response.raise_for_status()
            payload = response.json()
    except httpx.HTTPStatusError as exc:
        raise HTTPException(502, f"Open Prices a répondu HTTP {exc.response.status_code}.") from exc
    except (httpx.HTTPError, ValueError) as exc:
        raise HTTPException(502, "Impossible de joindre Open Prices pour le moment.") from exc

    items = payload.get("items", []) if isinstance(payload, dict) else []
    normalized = []
    for item in items:
        location = item.get("location") or {}
        product = item.get("product") or {}
        name = item.get("product_name") or product.get("product_name") or "Produit non nommé"
        if q and q.strip().casefold() not in name.casefold():
            continue
        item_postcode = str(location.get("osm_address_postcode") or "").strip()
        if not is_retailer(location, "Paris Store"):
            continue
        if postcode and item_postcode != postcode:
            continue
        normalized.append({
            "product": name,
            "barcode": item.get("product_code") or product.get("code"),
            "price": item.get("price"),
            "currency": item.get("currency", "EUR"),
            "price_per": item.get("price_per"),
            "pack_quantity": product.get("product_quantity"),
            "pack_unit": product.get("product_quantity_unit"),
            "store": location.get("osm_name") or location.get("osm_display_name") or "Paris Store",
            "city": location.get("osm_address_city"),
            "postcode": location.get("osm_address_postcode"),
            "date": item.get("date"),
            "source": "Open Prices (Open Food Facts)",
            "proof_type": (item.get("proof") or {}).get("type"),
            "proof_url": (item.get("proof") or {}).get("file_path"),
        })
    return {
        "provider": "Open Prices / Open Food Facts",
        "retailer": "Paris Store",
        "fetched_at": datetime.now(timezone.utc).isoformat(),
        "data_is_live": False,
        "data_type": "community_observations",
        "license": "ODbL-1.0",
        "total_available": payload.get("total", len(items)) if isinstance(payload, dict) else len(items),
        "returned": len(normalized),
        "notice": "Prix communautaires relevés en magasin, à la date indiquée. Ils peuvent être anciens et différer du prix actuel.",
        "items": normalized,
    }


@app.get("/live/tang-freres")
async def tang_freres_prices(q: Optional[str] = None, limit: int = 50, postcode: Optional[str] = None):
    """Retourne les relevés publics Open Prices observés dans les magasins Tang Frères.

    Ces données sont communautaires et datées : elles ne constituent pas un flux
    de prix officiel ni une garantie du prix actuellement affiché en rayon.
    """
    if limit < 1 or limit > 100:
        raise HTTPException(422, "La limite doit être comprise entre 1 et 100.")
    if postcode and (not postcode.isdigit() or len(postcode) != 5):
        raise HTTPException(422, "Le code postal doit contenir 5 chiffres.")
    params = {
        "location__osm_name__like": "Tang Frères",
        "location__type": "OSM",
        "currency": "EUR",
        "type": "PRODUCT",
        "duplicate_of__isnull": "true",
        "order_by": "-date",
        "size": limit,
    }
    if postcode: params["location__osm_address_postcode"] = postcode
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(20.0), headers={"User-Agent": "MealCost/0.3 (price-comparison)"}) as client:
            response = await client.get("https://prices.openfoodfacts.org/api/v1/prices", params=params)
            response.raise_for_status()
            payload = response.json()
    except httpx.HTTPStatusError as exc:
        raise HTTPException(502, f"Open Prices a répondu HTTP {exc.response.status_code}.") from exc
    except (httpx.HTTPError, ValueError) as exc:
        raise HTTPException(502, "Impossible de joindre Open Prices pour le moment.") from exc

    items = payload.get("items", []) if isinstance(payload, dict) else []
    normalized = []
    for item in items:
        location = item.get("location") or {}
        product = item.get("product") or {}
        name = item.get("product_name") or product.get("product_name") or "Produit non nommé"
        if q and q.strip().casefold() not in name.casefold():
            continue
        item_postcode = str(location.get("osm_address_postcode") or "").strip()
        if not is_retailer(location, "Tang Frères"):
            continue
        if postcode and item_postcode != postcode:
            continue
        normalized.append({
            "product": name,
            "barcode": item.get("product_code") or product.get("code"),
            "price": item.get("price"),
            "currency": item.get("currency", "EUR"),
            "price_per": item.get("price_per"),
            "pack_quantity": product.get("product_quantity"),
            "pack_unit": product.get("product_quantity_unit"),
            "store": location.get("osm_name") or location.get("osm_display_name") or "Tang Frères",
            "city": location.get("osm_address_city"),
            "postcode": location.get("osm_address_postcode"),
            "date": item.get("date"),
            "source": "Open Prices (Open Food Facts)",
            "proof_type": (item.get("proof") or {}).get("type"),
            "proof_url": (item.get("proof") or {}).get("file_path"),
        })
    return {
        "provider": "Open Prices / Open Food Facts",
        "retailer": "Tang Frères",
        "fetched_at": datetime.now(timezone.utc).isoformat(),
        "data_is_live": False,
        "data_type": "community_observations",
        "license": "ODbL-1.0",
        "total_available": payload.get("total", len(items)) if isinstance(payload, dict) else len(items),
        "returned": len(normalized),
        "notice": "Prix communautaires relevés en magasin, à la date indiquée. Ils peuvent être anciens et différer du prix actuel.",
        "items": normalized,
    }
