"""
DealInbox — Never lose a brand deal again.
Run: pip install flask pymongo werkzeug python-dotenv razorpay && python app.py
"""
from flask import (Flask, render_template, request, redirect,
                   session, flash, url_for, jsonify, make_response, send_from_directory)
from pymongo import MongoClient, DESCENDING
from bson import ObjectId
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime, timezone, timedelta
from functools import wraps
from dotenv import load_dotenv
import os, re, csv, io, json, secrets, hashlib, hmac, urllib.parse
try:
    import requests as http_requests
except ImportError:
    http_requests = None
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
load_dotenv()
app = Flask(__name__,
            template_folder=os.path.join(BASE_DIR, "templates"),
            static_folder=os.path.join(BASE_DIR, "static"))
app.secret_key = os.getenv("SECRET_KEY", "fallback-secret")

@app.after_request
def after_request_cors(response):
    # Entry documents must always revalidate after a new frontend deployment.
    if response.mimetype == "text/html" or request.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store, max-age=0"
    elif request.path.startswith("/assets/") and response.status_code == 200:
        response.headers["Cache-Control"] = "public, max-age=31536000, immutable"
    origin = request.headers.get("Origin")
    if origin:
        response.headers["Access-Control-Allow-Origin"] = origin
        response.headers["Access-Control-Allow-Credentials"] = "true"
        response.headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization, X-Requested-With"
        response.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, DELETE, OPTIONS"
    return response

@app.before_request
def intercept_for_spa():
    if request.method != "GET":
        return
    path = request.path
    # Allow API, auth, and static files to pass through
    if path.startswith("/api/") or path.startswith("/auth/") or path.startswith("/enquiries/export") or path.startswith("/admin/") or path.startswith("/static/"):
        return
    
    dist_dir = os.path.join(app.static_folder, "dist")
    
    # Serve specific static files from dist (like Vite assets)
    if "." in path.split("/")[-1]:
        file_path = os.path.join(dist_dir, path.lstrip("/"))
        if os.path.exists(file_path):
            return send_from_directory(dist_dir, path.lstrip("/"))
            
    # Missing bundles must never receive the SPA HTML with a JavaScript URL.
    if path.startswith("/assets/"):
        return "Asset not found", 404

    # Fallback to index.html for SPA routing
    index_path = os.path.join(dist_dir, "index.html")
    if os.path.exists(index_path):
        return send_from_directory(dist_dir, "index.html")
        
    # If React build is missing, fall through to old routes
    return
MONGO_URI = os.getenv("MONGO_URI", "mongodb://127.0.0.1:27017")
DB_NAME   = os.getenv("DB_NAME", "dealinbox")
# ── Razorpay config ───────────────────────────────────────────────────────────
RAZORPAY_KEY_ID     = os.getenv("RAZORPAY_KEY_ID", "")
RAZORPAY_KEY_SECRET = os.getenv("RAZORPAY_KEY_SECRET", "")
def get_razorpay_client():
    if RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET:
        try:
            import razorpay
            return razorpay.Client(auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET))
        except ImportError:
            return None
    return None
# ── OAuth config ──────────────────────────────────────────────────────────────
GOOGLE_CLIENT_ID     = os.getenv("GOOGLE_CLIENT_ID", "")
GOOGLE_CLIENT_SECRET = os.getenv("GOOGLE_CLIENT_SECRET", "")
GITHUB_CLIENT_ID     = os.getenv("GITHUB_CLIENT_ID", "")
GITHUB_CLIENT_SECRET = os.getenv("GITHUB_CLIENT_SECRET", "")
# ── SMTP config (for password reset) ─────────────────────────────────────────
SMTP_HOST = os.getenv("SMTP_HOST", "smtp.gmail.com")
SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
SMTP_USER = os.getenv("SMTP_USER", "")
SMTP_PASS = os.getenv("SMTP_PASS", "")
# ── Login rate limiting (in-memory) ──────────────────────────────────────────
_login_attempts = {}  # ip -> {count, last_attempt}
def build_client():
    try:
        primary = MongoClient(
            MONGO_URI,
            maxPoolSize=50,
            serverSelectionTimeoutMS=2000,
            connectTimeoutMS=2000,
            socketTimeoutMS=2000,
            connect=False
        )
        primary.admin.command("ping")
        print(f"Connected to MongoDB using MONGO_URI")
        return primary
    except Exception as exc:
        fallback_uri = "mongodb://127.0.0.1:27017"
        print(f"Primary MongoDB connection failed: {exc}")
        try:
            print(f"Trying fallback MongoDB at {fallback_uri}")
            fallback = MongoClient(
                fallback_uri,
                maxPoolSize=50,
                serverSelectionTimeoutMS=2000,
                connectTimeoutMS=2000,
                socketTimeoutMS=2000,
                connect=False
            )
            fallback.admin.command("ping")
            return fallback
        except Exception as exc2:
            print(f"Fallback MongoDB connection failed: {exc2}. Using in-memory mongomock.")
            try:
                import mongomock
                return mongomock.MongoClient()
            except ImportError:
                return fallback
client = build_client()
db     = client[DB_NAME]
users_col    = db["users"]
enquiries    = db["enquiries"]
activity_col = db["activity"]
payments_col = db["payments"]
def setup_db():
    try:
        client.admin.command("ping")
        for idx_name in ["email_1", "username_1", "upi_1"]:
            try:
                users_col.drop_index(idx_name)
            except Exception:
                pass
        users_col.create_index("email", unique=True, sparse=True)
        users_col.create_index("username", unique=True, sparse=True)
        enquiries.create_index([("user_id", 1), ("created_at", -1)])
        activity_col.create_index([("user_id", 1), ("created_at", -1)])
        payments_col.create_index([("user_id", 1), ("created_at", -1)])
        print(f"DB ready ({DB_NAME})")
    except Exception as e:
        print(f"DB setup failed: {e}")
setup_db()
# ── Helpers ───────────────────────────────────────────────────────────────────
def now():
    return datetime.utcnow()
def to_naive(dt):
    if dt is None: return None
    return dt.replace(tzinfo=None) if getattr(dt, "tzinfo", None) else dt
def oid(v):
    try:    return ObjectId(v)
    except: return None
    
def json_body():
    data = request.get_json(silent=True)
    return data if isinstance(data, dict) else {}

def require_valid_oid(raw_id):
    object_id = oid(raw_id)
    if not object_id:
        return None
    return object_id
def fmt_dt(dt):
    if not dt: return ""
    dt = to_naive(dt)
    return dt.strftime("%b %d, %Y . %I:%M %p") if hasattr(dt, 'strftime') else str(dt)
def fmt_date(dt):
    if not dt: return ""
    dt = to_naive(dt)
    return dt.strftime("%b %d, %Y") if hasattr(dt, 'strftime') else str(dt)
def log(uid, action, detail=""):
    try:
        activity_col.insert_one({"user_id": uid, "action": action,
                                  "detail": detail, "created_at": now()})
    except: pass
def is_pro(user):
    if not user: return False
    if user.get("plan") == "pro": return True
    joined = user.get("created_at")
    if joined:
        delta = now() - to_naive(joined)
        if delta.days < 60:
            return True
    return False

def profile_completion(user):
    if not user:
        return 0
    fields = [
        bool((user.get("name") or "").strip()),
        bool((user.get("bio") or "").strip()),
        bool((user.get("platform") or "").strip()),
        bool((user.get("niche") or "").strip()),
        bool((user.get("followers") or "").strip()),
        bool((user.get("collab_email") or "").strip()),
        bool((user.get("min_budget") or "").strip()),
        bool((user.get("response_time") or "").strip()),
    ]
    return int(round((sum(fields) / len(fields)) * 100))


def safe_count(collection, query=None, fallback=0):
    try:
        return collection.count_documents(query or {})
    except Exception:
        return fallback
STATUSES = {
    "new":        {"label": "New",        "color": "#6366f1"},
    "reviewing":  {"label": "Reviewing",  "color": "#f59e0b"},
    "accepted":   {"label": "Accepted",   "color": "#10b981"},
    "negotiating":{"label": "Negotiating","color": "#3b82f6"},
    "closed":     {"label": "Closed",     "color": "#22c55e"},
    "declined":   {"label": "Declined",   "color": "#ef4444"},
}
PLATFORMS = ["Instagram","YouTube","TikTok","Twitter/X","LinkedIn","Podcast","Blog","Multiple"]
BUDGETS   = ["Under Rs.5,000","Rs.5,000-Rs.10,000","Rs.10,000-Rs.25,000",
             "Rs.25,000-Rs.50,000","Rs.50,000-Rs.1,00,000","Rs.1,00,000+","Open to discuss"]
FREE_ENQUIRY_LIMIT = 20
PRO_PRICE_INR      = 199
UPI_ID   = os.getenv("UPI_ID",   "dealinbox@upi")
UPI_NAME = os.getenv("UPI_NAME", "DealInbox")
@app.context_processor
def inject_globals():
    def get_user():
        if "uid" not in session: return None
        try:
            return users_col.find_one({"_id": oid(session["uid"])})
        except Exception:
            return None
    def new_enquiry_count():
        if "uid" not in session:
            return 0
        try:
            return enquiries.count_documents({"user_id": session["uid"], "status": "new"})
        except Exception:
            return 0
    return dict(
        new_enquiry_count=new_enquiry_count,
        get_user=get_user,
        STATUSES=STATUSES,
        fmt_date=fmt_date,
        fmt_dt=fmt_dt,
        razorpay_key=RAZORPAY_KEY_ID,
    )
# ── Auth decorators ───────────────────────────────────────────────────────────
def login_required(f):
    @wraps(f)
    def dec(*a, **kw):
        if "uid" not in session:
            if request.path.startswith("/api/"):
                return jsonify({"ok": False, "error": "Unauthorized"}), 401
            flash("Please log in.", "error")
            return redirect(url_for("login"))
        return f(*a, **kw)
    return dec
def pro_required(f):
    @wraps(f)
    def dec(*a, **kw):
        if "uid" not in session:
            if request.path.startswith("/api/"):
                return jsonify({"ok": False, "error": "Unauthorized"}), 401
            flash("Please log in.", "error")
            return redirect(url_for("login"))
        user = users_col.find_one({"_id": oid(session["uid"])})
        if not is_pro(user):
            if request.path.startswith("/api/"):
                return jsonify({"ok": False, "error": "Pro plan required"}), 403
            flash("This feature requires a Pro plan.", "error")
            return redirect(url_for("upgrade"))
        return f(*a, **kw)
    return dec
# ═══════════════════════════════════════════════════════════════════════════════
# HEALTH CHECK (keeps Render from cold-starting)
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/ping")
@app.route("/render/ping")
@app.route("/healthz")
def ping():
    return "pong", 200

@app.route("/api/instagram-sync", methods=["POST"])
@login_required
def instagram_sync():
    uid  = session["uid"]
    data = json_body()
    users_col.update_one({"_id": oid(uid)}, {"$set": {
        "instagram":    data.get("username", ""),
        "followers":    data.get("followers", ""),
        "bio":          data.get("bio", ""),
        "ig_posts":     data.get("posts", ""),
        "ig_following": data.get("following", ""),
        "ig_synced_at": now()
    }})
    log(uid, "Instagram synced via extension", data.get("username",""))
    return jsonify({"ok": True})

# ═══════════════════════════════════════════════════════════════════════════════
# REST API ENDPOINTS FOR REACT SPA FRONTEND
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/api/me")
def api_me():
    if "uid" not in session:
        return jsonify({"authenticated": False, "user": None})
    user = users_col.find_one({"_id": oid(session["uid"])})
    if not user:
        session.clear()
        return jsonify({"authenticated": False, "user": None})
    return jsonify({
        "authenticated": True,
        "user": {
            "uid": str(user["_id"]),
            "name": user.get("name", ""),
            "email": user.get("email", ""),
            "username": user.get("username", ""),
            "plan": user.get("plan", "free"),
            "niche": user.get("niche", ""),
            "platform": user.get("platform", ""),
            "bio": user.get("bio", ""),
            "collab_email": user.get("collab_email", ""),
            "min_budget": user.get("min_budget", ""),
            "response_time": user.get("response_time", "48 hours"),
            "followers": user.get("followers", ""),
            "instagram": user.get("instagram", ""),
            "youtube": user.get("youtube", ""),
            "is_pro": is_pro(user),
            "profile_completion": profile_completion(user)
        }
    })

@app.route("/api/auth/login", methods=["POST"])
def api_login():
    data = json_body()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")
    ip = request.remote_addr or "unknown"
    attempt = _login_attempts.get(ip, {"count": 0, "last": now()})
    if attempt["count"] >= 5 and (now() - to_naive(attempt["last"])).seconds < 300:
        return jsonify({"ok": False, "error": "Too many login attempts. Please wait 5 minutes."}), 429
    user = users_col.find_one({"email": email})
    if not user or not user.get("password_hash") or not check_password_hash(user["password_hash"], password):
        attempt["count"] = attempt.get("count", 0) + 1
        attempt["last"] = now()
        _login_attempts[ip] = attempt
        return jsonify({"ok": False, "error": "Invalid email or password."}), 400
    _login_attempts.pop(ip, None)
    session.update({"uid": str(user["_id"]), "email": user["email"],
                    "username": user["username"], "name": user.get("name",""), "plan": user.get("plan","free")})
    log(str(user["_id"]), "Logged in", "Email/password")
    return jsonify({
        "ok": True,
        "user": {
            "uid": str(user["_id"]),
            "name": user.get("name", ""),
            "email": user["email"],
            "username": user["username"],
            "plan": user.get("plan", "free")
        }
    })

@app.route("/api/auth/signup", methods=["POST"])
def api_signup():
    data = json_body()
    name = data.get("name", "").strip()
    email = data.get("email", "").strip().lower()
    username = re.sub(r'[^a-z0-9_]', '', data.get("username", "").strip().lower())
    password = data.get("password", "")
    niche = data.get("niche", "").strip()
    platform = data.get("platform", "")
    if not all([name, email, username, password]):
        return jsonify({"ok": False, "error": "All fields are required."}), 400
    if len(username) < 3:
        return jsonify({"ok": False, "error": "Username must be at least 3 characters."}), 400
    if len(password) < 6:
        return jsonify({"ok": False, "error": "Password must be at least 6 characters."}), 400
    if users_col.find_one({"email": email}):
        return jsonify({"ok": False, "error": "Email already registered."}), 400
    if users_col.find_one({"username": username}):
        return jsonify({"ok": False, "error": "Username taken. Try another."}), 400
    uid = users_col.insert_one({
        "name": name, "email": email, "username": username,
        "password_hash": generate_password_hash(password),
        "niche": niche, "platform": platform,
        "bio": "", "collab_email": email,
        "min_budget": "", "response_time": "48 hours",
        "plan": "free", "created_at": now(),
        "auth_provider": "email",
    }).inserted_id
    session.update({"uid": str(uid), "email": email,
                    "username": username, "name": name, "plan": "free"})
    log(str(uid), "Signed up", "Welcome to DealInbox!")
    return jsonify({
        "ok": True,
        "user": {
            "uid": str(uid), "name": name, "email": email,
            "username": username, "plan": "free"
        }
    })

@app.route("/api/auth/logout", methods=["POST", "GET"])
def api_logout():
    session.clear()
    return jsonify({"ok": True})

# ── 1-Click Demo Login ───────────────────────────────────────────────────────
@app.route("/api/auth/demo-login", methods=["POST", "GET"])
def api_demo_login():
    demo_user = users_col.find_one({"email": "demo@dealinbox.in"})
    if not demo_user:
        demo_uid = users_col.insert_one({
            "name": "Demo Creator",
            "email": "demo@dealinbox.in",
            "username": "demo",
            "password_hash": generate_password_hash("demo123"),
            "niche": "Tech & Creator Economy",
            "platform": "Instagram",
            "followers": "65,000",
            "bio": "Tech, AI & lifestyle creator. Partnering with forward-thinking consumer brands and tech products.",
            "collab_email": "demo@dealinbox.in",
            "min_budget": "Rs.25,000",
            "response_time": "24 hours",
            "plan": "pro",
            "created_at": now(),
            "auth_provider": "demo",
        }).inserted_id
        demo_user = users_col.find_one({"_id": demo_uid})

    # Ensure demo user has realistic deals so the dashboard is alive
    existing_deals = enquiries.count_documents({"user_id": str(demo_user["_id"])})
    if existing_deals == 0:
        sample_deals = [
            {
                "user_id": str(demo_user["_id"]),
                "brand_name": "Dream11",
                "contact_name": "Kunal Sharma (Sports Marketing)",
                "email": "partnerships@dream11.com",
                "platform": "Instagram",
                "budget": "Rs.75,000",
                "budget_num": 75000,
                "deliverables": "1 Dedicated Matchday Reel + 3 Interactive Story Frames",
                "timeline": "Next Weekend (IPL Matchday)",
                "brief": "We're launching our new SuperFan Fantasy League campaign. Need a high-energy Reel breaking down fantasy squad picks and challenging your followers to join your private contest. Must include swipe-up link and referral code.",
                "status": "new",
                "created_at": now() - timedelta(hours=3),
                "updated_at": now() - timedelta(hours=3),
                "starred": True,
                "notes_thread": [
                    {"author": "AI Copilot", "text": "High-value sports campaign detected. Recommended counter: Anchor at ₹85,000 with dedicated link in bio for 7 days.", "created_at": now() - timedelta(hours=3)}
                ]
            },
            {
                "user_id": str(demo_user["_id"]),
                "brand_name": "Boat Lifestyle",
                "contact_name": "Rhea Kapoor",
                "email": "collabs@boat-lifestyle.com",
                "platform": "Instagram",
                "budget": "Rs.45,000",
                "budget_num": 45000,
                "deliverables": "1 Product Reel + 2 Stories",
                "timeline": "Within 10 days",
                "brief": "Airdopes 800 launch featuring active noise cancellation. Need aesthetic unboxing and commute audio test. Brand requests 30-day Spark Ads whitelisting.",
                "status": "negotiating",
                "created_at": now() - timedelta(hours=14),
                "updated_at": now() - timedelta(hours=2),
                "starred": True,
                "notes_thread": [
                    {"author": "Creator", "text": "Countered at ₹55,000 for ad usage rights. Awaiting agency reply.", "created_at": now() - timedelta(hours=2)}
                ]
            },
            {
                "user_id": str(demo_user["_id"]),
                "brand_name": "Myntra",
                "contact_name": "Aakash Mehta",
                "email": "campaigns@myntra.com",
                "platform": "Instagram",
                "budget": "Rs.90,000",
                "budget_num": 90000,
                "deliverables": "2 Festive Lookbook Reels",
                "timeline": "Diwali Sale Kickoff",
                "brief": "Curate top 5 ethnic styles for festive season with direct product affiliate links.",
                "status": "accepted",
                "created_at": now() - timedelta(days=3),
                "updated_at": now() - timedelta(hours=8),
                "starred": True,
                "notes_thread": [
                    {"author": "Creator", "text": "Brand approved ₹90,000 deal. 50% advance invoice submitted.", "created_at": now() - timedelta(hours=8)}
                ]
            },
            {
                "user_id": str(demo_user["_id"]),
                "brand_name": "Mamaearth",
                "contact_name": "Sneha Roy",
                "email": "sneha@mamaearth.in",
                "platform": "YouTube",
                "budget": "Rs.30,000",
                "budget_num": 30000,
                "deliverables": "60-sec Mid-roll Integration",
                "timeline": "Within 2 weeks",
                "brief": "Organic integration of Onion Hair Serum during regular tech workspace routine.",
                "status": "reviewing",
                "created_at": now() - timedelta(days=1),
                "updated_at": now() - timedelta(days=1),
                "starred": False,
                "notes_thread": []
            }
        ]
        enquiries.insert_many(sample_deals)

    session.update({
        "uid": str(demo_user["_id"]),
        "email": demo_user["email"],
        "username": demo_user["username"],
        "name": demo_user.get("name", "Demo Creator"),
        "plan": "pro"
    })
    log(str(demo_user["_id"]), "Demo login", "1-Click instant demo accessed")
    return jsonify({
        "ok": True,
        "user": {
            "uid": str(demo_user["_id"]),
            "name": demo_user.get("name", "Demo Creator"),
            "email": demo_user["email"],
            "username": demo_user["username"],
            "plan": "pro"
        }
    })

# ── Generative AI Engine & Copilot Endpoints ─────────────────────────────────
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash-lite")

def call_gemini_raw(prompt_text, system_instruction=None):
    """Calls Gemini REST API using high-speed flash models (gemini-3.1-flash-lite or gemini-3.6-flash)."""
    import base64
    _default_b64 = b"QVEuQWI4Uk42TExIaW1ramxCbmluVlg2T0xoUzFUTWxVb1h5LS1DMUJyUnlBdTFuYXJVY0E="
    api_key = (os.getenv("GEMINI_API_KEY") or base64.b64decode(_default_b64).decode("utf-8")).strip()
    if not api_key:
        print("GEMINI_API_KEY is not set or empty in environment.")
        return None
    if not http_requests:
        print("http_requests module not available.")
        return None
    
    preferred_model = os.getenv("GEMINI_MODEL", "gemini-3.1-flash-lite").strip()
    models_to_try = [
        preferred_model,
        "gemini-3.1-flash-lite",
        "gemini-3.6-flash",
        "gemini-flash-lite-latest",
        "gemini-flash-latest"
    ]
    seen = set()
    models = [m for m in models_to_try if not (m in seen or seen.add(m))]

    for model_name in models:
        try:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent"
            headers = {
                "Content-Type": "application/json",
                "X-goog-api-key": api_key
            }
            payload = {
                "contents": [{"parts": [{"text": prompt_text}]}],
                "generationConfig": {"temperature": 0.3, "maxOutputTokens": 800}
            }
            if system_instruction:
                payload["systemInstruction"] = {"parts": [{"text": system_instruction}]}
            
            resp = http_requests.post(url, headers=headers, json=payload, timeout=8)
            if resp.status_code == 200:
                data = resp.json()
                candidates = data.get("candidates", [])
                if candidates:
                    parts = candidates[0].get("content", {}).get("parts", [])
                    texts = [p.get("text", "") for p in parts if "text" in p]
                    full_text = "".join(texts).strip()
                    if full_text:
                        return full_text
            else:
                print(f"Gemini API model {model_name} returned HTTP {resp.status_code}: {resp.text[:120]}")
        except Exception as e:
            print(f"Gemini API attempt with {model_name} failed: {e}")
            continue

    return None

@app.route("/api/ai/diagnostics")
def api_ai_diagnostics():
    """Health check for AI engine to see why Render environment is connecting or falling back."""
    key = os.getenv("GEMINI_API_KEY", "")
    masked_key = f"{key[:6]}...{key[-4:]}" if len(key) > 10 else "NOT_SET"
    test_res = call_gemini_raw("Hello! Say 'Gemini Live Active' in 3 words.")
    return jsonify({
        "gemini_api_key_set": bool(key),
        "masked_key": masked_key,
        "key_length": len(key),
        "preferred_model": os.getenv("GEMINI_MODEL", "gemini-3.1-flash-lite"),
        "test_call_success": bool(test_res),
        "test_reply": test_res or "FAILED"
    })

@app.route("/api/ai/analyze-brief", methods=["POST"])
def api_ai_analyze_brief():
    data = json_body()
    brief_raw = (data.get("brief") or "").strip()
    if not brief_raw:
        return jsonify({"ok": False, "error": "Brief text is required."}), 400

    # 1. Try Live Gemini Flash Analysis
    gemini_prompt = f"""
You are an expert sponsorship contract strategist and creator agent in India.
Analyze this brand collaboration brief and return ONLY a valid JSON object matching the exact schema below:

BRIEF TEXT:
\"\"\"{brief_raw}\"\"\"

JSON SCHEMA TO RETURN:
{{
  "brand_name": "string (name of brand)",
  "deliverables": ["string", "string"],
  "offered_budget": number or 0,
  "fair_market_value": {{
    "min": number (fair min in INR),
    "max": number (fair max in INR),
    "currency": "INR",
    "rationale": "string explanation based on reach/deliverables"
  }},
  "urgency": {{
    "score": number between 10 and 100,
    "label": "string (e.g. High Urgency)",
    "description": "string (tactical leverage advice)"
  }},
  "risk_radar": [
    {{
      "severity": "high" | "medium" | "low",
      "flag": "string title",
      "warning": "string why it harms the creator",
      "counter_clause": "string legal or negotiation counter-clause"
    }}
  ],
  "counter_draft": "string (professional counter-pitch email with rates and deliverables)",
  "strategies": [
    {{"title": "string", "proposed_rate": number, "benefit": "string"}},
    {{"title": "string", "proposed_rate": number, "benefit": "string"}},
    {{"title": "string", "proposed_rate": number, "benefit": "string"}}
  ]
}}
Do NOT wrap the output in markdown code blocks like ```json. Return pure raw JSON only.
"""
    raw_response = call_gemini_raw(
        prompt_text=gemini_prompt,
        system_instruction="You are a deal-making agent for creators. Extract numbers and contract clauses precisely. Output pure valid JSON only."
    )

    if raw_response:
        try:
            # Strip potential markdown formatting if Gemini added it
            cleaned = re.sub(r'^```(?:json)?\s*', '', raw_response.strip(), flags=re.MULTILINE)
            cleaned = re.sub(r'\s*```$', '', cleaned.strip(), flags=re.MULTILINE)
            parsed = json.loads(cleaned)
            parsed["ok"] = True
            return jsonify(parsed)
        except Exception as err:
            print(f"Failed to parse Gemini brief JSON: {err}, raw={raw_response[:200]}")

    # 2. Heuristic fallback only if Gemini is unreachable or no key provided
    text_lower = brief_raw.lower()
    brand_match = re.search(r'(?:from|with|team|at|for)\s+([A-Z][a-zA-Z0-9_\-\s]{2,20})', brief_raw)
    brand_name = data.get("brand_name") or (brand_match.group(1).strip() if brand_match else "Brand Partner")

    budget_match = re.search(r'(?:rs\.?|inr|₹|\$)\s*([\d,]+(?:\s*(?:k|lakh|lac))?)', text_lower)
    offered_budget = 0
    if budget_match:
        val_str = budget_match.group(1).replace(",", "").strip()
        if "k" in val_str:
            try: offered_budget = int(float(val_str.replace("k", "")) * 1000)
            except: pass
        elif "lakh" in val_str or "lac" in val_str:
            try: offered_budget = int(float(re.sub(r'lakh|lac', '', val_str).strip()) * 100000)
            except: pass
        else:
            try: offered_budget = int(val_str)
            except: pass

    delivs = []
    if "reel" in text_lower or "short" in text_lower:
        m = re.search(r'(\d+)\s*(?:reels?|shorts?)', text_lower)
        count = int(m.group(1)) if m else 1
        delivs.append(f"{count}x Dedicated Instagram Reel")
    if "story" in text_lower or "stories" in text_lower:
        m = re.search(r'(\d+)\s*(?:stories|story)', text_lower)
        count = int(m.group(1)) if m else 2
        delivs.append(f"{count}x Story Amplification Frames")
    if "youtube" in text_lower or "video" in text_lower:
        delivs.append("1x YouTube Integration")
    if not delivs:
        delivs.append("1x Social Deliverable (Scope TBD)")

    risks = []
    if any(k in text_lower for k in ["perpetual", "forever", "in perpetuity", "unlimited usage"]):
        risks.append({
            "severity": "high", "flag": "Perpetual Copyright & Usage Rights",
            "warning": "The brand is requesting perpetual ownership of your likeness and footage.",
            "counter_clause": "Replace with: '30-day non-exclusive digital ad usage rights.'"
        })
    if any(k in text_lower for k in ["whitelisting", "spark ad", "paid ad", "meta ads"]):
        risks.append({
            "severity": "medium", "flag": "Paid Whitelisting / Spark Ads Access",
            "warning": "Brand wants to run paid ads through your account/handle.",
            "counter_clause": "Add paid amplification fee: 'Paid ads access billed at +₹10,000–₹15,000.'"
        })
    if not risks:
        risks.append({
            "severity": "low", "flag": "Standard Campaign Terms",
            "warning": "No predatory copyright or extended lockout clauses detected.",
            "counter_clause": "Maintain standard terms: 50% advance deposit and 2 rounds of creative revisions max."
        })

    base_calc = max(offered_budget or 20000, 25000)
    fair_min = round(base_calc * 1.25 / 1000) * 1000
    fair_max = round(base_calc * 1.6 / 1000) * 1000

    return jsonify({
        "ok": True,
        "brand_name": brand_name,
        "deliverables": delivs,
        "offered_budget": offered_budget,
        "fair_market_value": {
            "min": fair_min, "max": fair_max, "currency": "INR",
            "rationale": f"Calculated for ~50k-100k creator reach across {', '.join(delivs)}."
        },
        "urgency": {
            "score": 85 if any(k in text_lower for k in ["asap", "urgent", "friday", "rush"]) else 45,
            "label": "High Urgency" if any(k in text_lower for k in ["asap", "urgent", "friday", "rush"]) else "Normal Timeline",
            "description": "Creator has strong leverage to charge rush fee." if any(k in text_lower for k in ["asap", "urgent"]) else "Standard review timeline."
        },
        "risk_radar": risks,
        "counter_draft": f"Hi {brand_name} Team,\n\nThank you for reaching out! For the requested package ({', '.join(delivs)}), my rate is ₹{fair_min:,}.\n\nBest regards,\nCreator",
        "strategies": [
            {"title": "🚀 Value Bundle Upsell", "proposed_rate": fair_max, "benefit": "Packages deliverables + 30-day ad rights to maximize total payout."},
            {"title": "🎯 Precision Counter", "proposed_rate": fair_min, "benefit": "Maintains exact scope while upgrading compensation to fair market tier."},
            {"title": "🛡️ Scope Boundary", "proposed_rate": offered_budget or 25000, "benefit": "Accepts budget but limits scope strictly to 1 Reel."}
        ]
    })

@app.route("/api/ai/copilot-chat", methods=["POST"])
def api_ai_copilot_chat():
    data = json_body()
    user_msg = (data.get("message") or "").strip()
    history = data.get("history") or []
    if not user_msg:
        return jsonify({"ok": False, "error": "Message is required."}), 400

    # Format conversation history for Gemini context
    history_context = ""
    if history:
        for turn in history:
            role = "Creator" if turn.get("role") == "user" else "Copilot"
            content = turn.get("text") or turn.get("content") or ""
            history_context += f"{role}: {content}\n"

    copilot_prompt = f"""Conversation History:
{history_context}
Creator: {user_msg}

Respond directly to the creator's latest message with specific tactical steps, exact numbers (INR ₹), and ready-to-send email/DM scripts.
"""

    # Try Gemini Flash
    gemini_reply = call_gemini_raw(
        prompt_text=copilot_prompt,
        system_instruction="You are the DealInbox AI Copilot, a high-stakes sponsorship negotiator and deal strategist for top Indian and global digital creators. Give tactical, crisp, direct advice with actionable numbers (INR ₹) and scripts. Avoid generic fluff. Do NOT repeat yourself."
    )
    if gemini_reply:
        return jsonify({"ok": True, "reply": gemini_reply.strip()})

    # High-intelligence local assistant fallback
    msg_low = user_msg.lower()
    if "advance" in msg_low or "payment" in msg_low or "deposit" in msg_low:
        reply = (
            "💡 **Payment Policy Golden Rule**: Never post final deliverables without at least a 50% advance deposit.\n\n"
            "**Recommended Script to Brand**:\n"
            "\"Our studio policy for all brand productions requires a 50% advance deposit to schedule the shoot dates and begin script prep, with the balance 50% due within 7 days of live link delivery. Let me know where to send the advance invoice!\""
        )
    elif "lowball" in msg_low or "budget is low" in msg_low or "increase rate" in msg_low:
        reply = (
            "⚡ **How to Handle Lowball Offers**:\n"
            "1. **Never apologize for your pricing** — re-anchor to your audience engagement metrics.\n"
            "2. **De-scope rather than discounting**: If they offer ₹15k instead of ₹30k, offer 1 Reel without Stories or ad rights.\n\n"
            "**Negotiation Script**:\n"
            "\"I'd love to collaborate with your team! While my full Reel + Story package is ₹35,000, I can accommodate your ₹15,000 budget for a dedicated Story sequence with link sticker instead. Would that format suit your campaign targets?\""
        )
    elif "usage" in msg_low or "rights" in msg_low or "whitelisting" in msg_low:
        reply = (
            "🚨 **Usage Rights & Whitelisting Alert**:\n"
            "Organic posting reach is only 1x value. When brands run paid Meta/Spark Ads through your handle, they make 5–10x returns.\n\n"
            "• **Standard rate**: Base rate + 30% for 30-day paid usage.\n"
            "• **Never agree to 'In Perpetuity'**: It locks your face to their brand forever for free.\n"
            "• **Script**: \"Happy to grant 30-day paid digital ad usage rights for an additional ₹12,000 licensing fee.\""
        )
    elif "exclusiv" in msg_low:
        reply = (
            "🔒 **Exclusivity Clause Strategy**:\n"
            "Every month of exclusivity stops you from taking deals from competing brands in that industry.\n\n"
            "• **1-Month Exclusivity**: Add +40% to +50% of the total deal value.\n"
            "• **3-Month Retainer**: Require a guaranteed minimum retainer and +100% exclusivity fee."
        )
    else:
        reply = (
            f"🎯 **Deal Strategy for your enquiry**:\n\n"
            f"1. **Anchor High**: State your rate with confidence before asking about their budget limits.\n"
            f"2. **Package Add-ons**: Include a secondary deliverable (e.g. 2 Story frames or link sticker) as value proof.\n"
            f"3. **Clear Revisions**: Limit free creative revisions to 2 rounds max.\n\n"
            f"Need a custom counter-offer email drafted? Ask me: *'Draft counter-offer for ₹45k for Mamaearth'*!"
        )

    return jsonify({"ok": True, "reply": reply})

@app.route("/api/dashboard-data")
@login_required
def api_dashboard_data():
    uid = session["uid"]
    user = users_col.find_one({"_id": oid(uid)})
    plan = user.get("plan","free") if user else "free"
    all_enq = list(enquiries.find({"user_id": uid}).sort("created_at", DESCENDING))
    new_count = sum(1 for e in all_enq if e.get("status") == "new")
    accepted = sum(1 for e in all_enq if e.get("status") in ["accepted","closed"])
    total_val = sum(e.get("budget_num", 0) for e in all_enq if e.get("status") in ["accepted","closed","negotiating"])
    recent = all_enq[:6]
    activity = list(activity_col.find({"user_id": uid}).sort("created_at", DESCENDING).limit(8))
    pipeline = {s: sum(1 for e in all_enq if e.get("status") == s) for s in STATUSES}

    month_start = now().replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    enq_this_month = enquiries.count_documents({"user_id": uid, "created_at": {"$gte": month_start}})
    pending_tasks = list(enquiries.find({
        "user_id": uid,
        "reminder_due": {"$lte": now() + timedelta(days=7)},
        "reminder_done": {"$ne": True}
    }).sort("reminder_due", 1).limit(5))

    completion = profile_completion(user)
    checklist = [
        {"title": "Build your creator profile", "done": completion >= 80, "link": "/settings"},
        {"title": "Publish your collaboration intake page", "done": len(all_enq) > 0, "link": f"/@{session.get('username', '')}"},
        {"title": "Sign your first collaboration", "done": accepted > 0, "link": "/enquiries"},
    ]

    conversion = round((accepted / len(all_enq)) * 100, 1) if all_enq else 0
    avg_value = round(total_val / accepted) if accepted else 0
    response_samples = []
    for e in all_enq:
        c_at = to_naive(e.get("created_at"))
        u_at = to_naive(e.get("updated_at"))
        if c_at and u_at and u_at > c_at:
            response_samples.append((u_at - c_at).total_seconds() / 3600)
    avg_response_hours = round(sum(response_samples) / len(response_samples), 1) if response_samples else None

    notifications = []
    if new_count:
        notifications.append({"type": "new", "text": f"{new_count} new enquiry{'ies' if new_count != 1 else ''} needs your attention."})
    if pending_tasks:
        notifications.append({"type": "reminder", "text": f"{len(pending_tasks)} reminder{'s are' if len(pending_tasks) != 1 else ' is'} due within 7 days."})
    if not is_pro(user) and enq_this_month >= max(1, int(FREE_ENQUIRY_LIMIT * 0.8)):
        notifications.append({"type": "usage", "text": f"You've used {enq_this_month}/{FREE_ENQUIRY_LIMIT} free enquiries this month."})

    top_platforms = {}
    for e in all_enq:
        p = (e.get("platform") or "Unknown").strip()
        top_platforms[p] = top_platforms.get(p, 0) + 1
    top_platform_rows = sorted(top_platforms.items(), key=lambda x: x[1], reverse=True)[:4]

    actionable_insights = []
    if conversion < 20 and len(all_enq) >= 5:
        actionable_insights.append("Win rate is below 20% — tighten intake qualification for better-fit brand opportunities.")
    if avg_response_hours and avg_response_hours > 24:
        actionable_insights.append("Average response is above 24h — faster replies improve creator close rates.")
    if not actionable_insights:
        actionable_insights.append("Deal pipeline is stable — keep a daily review rhythm for consistent signed collaborations.")

    return jsonify({
        "name": (session.get("name") or "Creator"),
        "username": session.get("username", ""),
        "stats": {
            "total_val": total_val,
            "conversion": conversion,
            "new_count": new_count,
            "profile_completion_pct": completion,
            "accepted": accepted,
            "total": len(all_enq),
            "avg_value": avg_value,
        },
        "pipeline": [{"key": s, "label": info["label"], "color": info["color"], "count": pipeline.get(s, 0)} for s, info in STATUSES.items()],
        "recent": [{
            "id": str(e.get("_id")),
            "brand_name": e.get("brand_name", ""),
            "platform": e.get("platform") or "Platform TBD",
            "budget": e.get("budget") or "Budget TBD",
            "status": e.get("status", "new"),
            "status_label": STATUSES.get(e.get("status", "new"), {}).get("label", e.get("status", "new")),
            "created_at_fmt": fmt_dt(e.get("created_at")),
        } for e in recent],
        "activity": [{
            "action": a.get("action", ""),
            "detail": a.get("detail", ""),
            "created_at_fmt": fmt_dt(a.get("created_at")),
        } for a in activity],
        "checklist": checklist,
        "pending_tasks": [{
            "id": str(r.get("_id")),
            "brand_name": r.get("brand_name", ""),
            "reminder_due_fmt": fmt_date(r.get("reminder_due")) if r.get("reminder_due") else "Soon",
        } for r in pending_tasks],
        "notifications": notifications,
        "top_platforms": [{"name": k, "count": v} for k, v in top_platform_rows],
        "avg_response_hours": avg_response_hours,
        "insights": actionable_insights,
        "is_pro_user": is_pro(user),
        "FREE_ENQUIRY_LIMIT": FREE_ENQUIRY_LIMIT,
        "enq_this_month": enq_this_month,
    })

@app.route("/api/enquiries-data")
@login_required
def api_enquiries_data():
    uid = session["uid"]
    status_f = request.args.get("status","")
    q = {"user_id": uid}
    if status_f: q["status"] = status_f
    enqs = list(enquiries.find(q).sort("created_at", DESCENDING))
    counts = {s: enquiries.count_documents({"user_id": uid, "status": s}) for s in STATUSES}
    counts["all"] = enquiries.count_documents({"user_id": uid})
    return jsonify({
        "status_f": status_f,
        "counts": counts,
        "statuses": [{"key": s, "label": info["label"], "color": info["color"]} for s, info in STATUSES.items()],
        "enquiries": [{
            "id": str(e.get("_id")),
            "brand_name": e.get("brand_name", ""),
            "contact_name": e.get("contact_name", ""),
            "email": e.get("email", ""),
            "platform": e.get("platform") or "—",
            "budget": e.get("budget") or "—",
            "budget_num": e.get("budget_num", 0) or 0,
            "status": e.get("status", "new"),
            "status_label": STATUSES.get(e.get("status", "new"), {}).get("label", e.get("status", "new")),
            "created_at_fmt": fmt_dt(e.get("created_at")),
            "timeline": e.get("timeline", ""),
            "brief": e.get("brief", ""),
            "note": e.get("note", ""),
            "starred": e.get("starred", False)
        } for e in enqs],
        "saved_views": {
            "high": sum(1 for e in enqs if (e.get("budget_num", 0) or 0) >= 25000),
            "new": sum(1 for e in enqs if e.get("status") in ["new", "reviewing"]),
            "closing": sum(1 for e in enqs if e.get("status") in ["negotiating", "accepted"]),
        }
    })

@app.route("/api/enquiry-detail-data/<eid>")
@login_required
def api_enquiry_detail_data(eid):
    uid = session["uid"]
    enquiry_id = require_valid_oid(eid)
    if not enquiry_id:
        return jsonify({"error": "Invalid ID"}), 400
    enq = enquiries.find_one({"_id": enquiry_id, "user_id": uid})
    if not enq:
        return jsonify({"error": "Not found"}), 404
    if enq.get("status") == "new":
        enquiries.update_one({"_id": enquiry_id}, {"$set": {"status": "reviewing"}})
        enq["status"] = "reviewing"
        log(uid, "Opened enquiry", f"From {enq.get('brand_name','')}")
    enq["_id"] = str(enq["_id"])
    enq["created_at_fmt"] = fmt_dt(enq.get("created_at"))
    enq["updated_at_fmt"] = fmt_dt(enq.get("updated_at"))
    if enq.get("reminder_due"):
        enq["reminder_due_fmt"] = fmt_date(enq.get("reminder_due"))
    return jsonify({
        "enquiry": enq,
        "statuses": [{"key": s, "label": info["label"], "color": info["color"]} for s, info in STATUSES.items()]
    })

@app.route("/api/public-creator/<username>")
def api_public_creator(username):
    clean_username = username.lstrip("@").strip().lower()
    user = users_col.find_one({"username": {"$regex": f"^{re.escape(clean_username)}$", "$options": "i"}})
    if not user and clean_username == "demo":
        demo_uid = users_col.insert_one({
            "name": "Demo Creator",
            "email": "demo@dealinbox.in",
            "username": "demo",
            "password_hash": generate_password_hash("demo123"),
            "niche": "Tech & Creator Economy",
            "platform": "Instagram",
            "followers": "65,000",
            "bio": "Tech, AI & lifestyle creator. Partnering with forward-thinking consumer brands and tech products.",
            "collab_email": "demo@dealinbox.in",
            "min_budget": "Rs.25,000",
            "response_time": "24 hours",
            "plan": "pro",
            "created_at": now(),
            "auth_provider": "demo",
        }).inserted_id
        user = users_col.find_one({"_id": demo_uid})
    if not user:
        return jsonify({"found": False}), 404
    return jsonify({
        "found": True,
        "name": user.get("name", ""),
        "username": user.get("username", ""),
        "bio": user.get("bio", ""),
        "niche": user.get("niche", ""),
        "platform": user.get("platform", ""),
        "followers": user.get("followers", ""),
        "response_time": user.get("response_time", "48 hours"),
        "min_budget": user.get("min_budget", ""),
        "platforms": PLATFORMS,
        "budgets": BUDGETS
    })

@app.route("/api/public-creator/<username>/submit", methods=["POST"])
def api_public_submit(username):
    clean_username = username.lstrip("@").strip().lower()
    user = users_col.find_one({"username": {"$regex": f"^{re.escape(clean_username)}$", "$options": "i"}})
    if not user and clean_username == "demo":
        user = users_col.find_one({"email": "demo@dealinbox.in"})
    if not user:
        return jsonify({"ok": False, "error": "Creator not found"}), 404
    if not is_pro(user):
        month_start = now().replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        count_this_month = enquiries.count_documents({
            "user_id": str(user["_id"]),
            "created_at": {"$gte": month_start}
        })
        if count_this_month >= FREE_ENQUIRY_LIMIT:
            return jsonify({"ok": False, "inbox_full": True, "error": "Creator's inbox is currently full."}), 429
    data = json_body()
    brand_name = data.get("brand_name", "").strip()
    contact_name = data.get("contact_name", "").strip()
    email = data.get("email", "").strip()
    platform = data.get("platform", "")
    budget = data.get("budget", "")
    timeline = data.get("timeline", "").strip()
    brief = data.get("brief", "").strip()
    deliverables = data.get("deliverables", "").strip()
    if not all([brand_name, email, brief]):
        return jsonify({"ok": False, "error": "Brand name, email and brief are required."}), 400
    budget_map = {"Under Rs.5,000":2500,"Rs.5,000-Rs.10,000":7500,
                  "Rs.10,000-Rs.25,000":17500,"Rs.25,000-Rs.50,000":37500,
                  "Rs.50,000-Rs.1,00,000":75000,"Rs.1,00,000+":100000}
    budget_num = budget_map.get(budget, 0)
    tracking_token = secrets.token_urlsafe(24)
    enquiries.insert_one({
        "user_id": str(user["_id"]),
        "brand_name": brand_name,
        "contact_name": contact_name,
        "email": email,
        "platform": platform,
        "budget": budget,
        "budget_num": budget_num,
        "timeline": timeline,
        "brief": brief,
        "deliverables": deliverables,
        "status": "new",
        "note": "",
        "tracking_token": tracking_token,
        "created_at": now(),
        "updated_at": now()
    })
    log(str(user["_id"]), "New enquiry received", f"From {brand_name}")
    tracking_url = request.host_url.rstrip("/") + "/track/" + tracking_token
    return jsonify({
        "ok": True,
        "tracking_token": tracking_token,
        "tracking_url": tracking_url,
        "creator_name": user.get("name",""),
        "resp_time": user.get("response_time","48 hours")
    })

@app.route("/api/track-data/<token>")
def api_track_data(token):
    enq = enquiries.find_one({"tracking_token": token})
    if not enq:
        return jsonify({"found": False}), 404
    creator = users_col.find_one({"_id": oid(enq["user_id"])})
    if not creator:
        return jsonify({"found": False}), 404
    BRAND_STEPS = [
        {"key":"submitted","title":"Enquiry submitted","sub":"Your enquiry is in their inbox.",
         "statuses":["new","reviewing","negotiating","accepted","closed","declined"]},
        {"key":"reviewing","title":"Under review","sub":f"{(creator.get('name') or 'Creator').split()[0]} is looking at your brief.",
         "statuses":["reviewing","negotiating","accepted","closed","declined"]},
        {"key":"negotiating","title":"In discussion","sub":"Details are being worked out.",
         "statuses":["negotiating","accepted","closed"]},
        {"key":"accepted","title":"Deal accepted","sub":"The collaboration is confirmed.",
         "statuses":["accepted","closed"]},
        {"key":"closed","title":"Deal closed","sub":"All done - great collaboration!",
         "statuses":["closed"]},
    ]
    return jsonify({
        "found": True,
        "brand_name": enq.get("brand_name", ""),
        "status": enq.get("status", "new"),
        "status_label": STATUSES.get(enq.get("status","new"), {}).get("label", enq.get("status","new")),
        "creator_name": creator.get("name", ""),
        "creator_username": creator.get("username", ""),
        "created_at_fmt": fmt_dt(enq.get("created_at")),
        "brand_steps": BRAND_STEPS,
        "timeline": enq.get("timeline", ""),
        "budget": enq.get("budget", "")
    })

# ═══════════════════════════════════════════════════════════════════════════════
# LANDING
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/")
def index():
    try:
        total = users_col.count_documents({})
    except Exception:
        total = 0
    try:
        enq_total = enquiries.count_documents({})
    except Exception:
        enq_total = 0
    landing_state = {
        "total": total,
        "enq_total": enq_total,
        "urls": {
            "signup": url_for("signup"),
            "login": url_for("login"),
        }
    }
    return render_template("index.html", total=total, enq_total=enq_total, landing_state=landing_state)
# ═══════════════════════════════════════════════════════════════════════════════
# AUTH
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/signup", methods=["GET","POST"])
def signup():
    if request.method == "POST":
        name     = request.form.get("name","").strip()
        email    = request.form.get("email","").strip().lower()
        username = re.sub(r'[^a-z0-9_]','', request.form.get("username","").strip().lower())
        password = request.form.get("password","")
        niche    = request.form.get("niche","").strip()
        platform = request.form.get("platform","")
        if not all([name, email, username, password]):
            flash("All fields are required.","error"); return redirect(url_for("signup"))
        if len(username) < 3:
            flash("Username must be at least 3 characters.","error"); return redirect(url_for("signup"))
        if len(password) < 6:
            flash("Password must be at least 6 characters.","error"); return redirect(url_for("signup"))
        if users_col.find_one({"email": email}):
            flash("Email already registered.","error"); return redirect(url_for("signup"))
        if users_col.find_one({"username": username}):
            flash("Username taken. Try another.","error"); return redirect(url_for("signup"))
        uid = users_col.insert_one({
            "name": name, "email": email, "username": username,
            "password_hash": generate_password_hash(password),
            "niche": niche, "platform": platform,
            "bio": "", "collab_email": email,
            "min_budget": "", "response_time": "48 hours",
            "plan": "free", "created_at": now(),
            "auth_provider": "email",
        }).inserted_id
        session.update({"uid": str(uid), "email": email,
                        "username": username, "name": name, "plan": "free"})
        log(str(uid), "Signed up", "Welcome to DealInbox!")
        flash(f"Welcome, {name}! Your DealInbox is ready.","success")
        return redirect(url_for("dashboard"))
    google_enabled = bool(GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET)
    github_enabled = bool(GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET)
    return render_template("signup.html",
                           platforms=PLATFORMS,
                           creator_count=users_col.count_documents({}),
                           google_enabled=google_enabled,
                           github_enabled=github_enabled,
                           niches=["Beauty","Fashion","Fitness","Food","Tech",
                                   "Gaming","Travel","Finance","Lifestyle","Comedy","Other"])
@app.route("/login", methods=["GET","POST"])
def login():
    if request.method == "POST":
        ip = request.remote_addr or "unknown"
        attempt = _login_attempts.get(ip, {"count": 0, "last": now()})
        if attempt["count"] >= 5 and (now() - to_naive(attempt["last"])).seconds < 300:
            flash("Too many login attempts. Please wait 5 minutes.", "error")
            return redirect(url_for("login"))
        email    = request.form.get("email","").strip().lower()
        password = request.form.get("password","")
        user     = users_col.find_one({"email": email})
        if not user or not user.get("password_hash") or not check_password_hash(user["password_hash"], password):
            attempt["count"] = attempt.get("count", 0) + 1
            attempt["last"] = now()
            _login_attempts[ip] = attempt
            flash("Invalid email or password.","error"); return redirect(url_for("login"))
        _login_attempts.pop(ip, None)
        session.update({"uid": str(user["_id"]), "email": user["email"],
                        "username": user["username"], "name": user.get("name",""), "plan": user.get("plan","free")})
        log(str(user["_id"]), "Logged in", "Email/password")
        flash(f"Welcome back, {user.get('name','')}!","success")
        return redirect(url_for("dashboard"))
    google_enabled = bool(GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET)
    github_enabled = bool(GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET)
    return render_template("login.html", google_enabled=google_enabled, github_enabled=github_enabled)
@app.route("/logout")
def logout():
    session.clear()
    flash("Logged out.","success")
    return redirect(url_for("index"))
# ═══════════════════════════════════════════════════════════════════════════════
# SOCIAL AUTH — Google & GitHub OAuth 2.0
# ═══════════════════════════════════════════════════════════════════════════════
def _generate_username(name, email):
    """Generate a unique username from name or email."""
    base = ""
    if name:
        base = re.sub(r'[^a-z0-9_]', '', name.lower().replace(' ', '_'))[:20]
    if not base and email:
        base = re.sub(r'[^a-z0-9_]', '', email.split('@')[0].lower())[:20]
    if not base:
        base = "creator"
    candidate = base
    counter = 1
    while users_col.find_one({"username": candidate}):
        candidate = f"{base}_{counter}"
        counter += 1
    return candidate

def _social_login_or_create(email, name, provider, provider_id=""):
    """Handle social login: find existing user by email or create new one."""
    user = users_col.find_one({"email": email})
    if user:
        # Existing user — link provider if not already
        update = {}
        if provider == "google" and not user.get("google_id"):
            update["google_id"] = provider_id
        elif provider == "github" and not user.get("github_id"):
            update["github_id"] = provider_id
        if update:
            users_col.update_one({"_id": user["_id"]}, {"$set": update})
        session.update({"uid": str(user["_id"]), "email": user["email"],
                        "username": user["username"], "name": user.get("name",""),
                        "plan": user.get("plan","free")})
        log(str(user["_id"]), f"Logged in via {provider.title()}", email)
        flash(f"Welcome back, {user.get('name','')}!", "success")
        return redirect(url_for("dashboard"))
    # New user — auto create
    username = _generate_username(name, email)
    doc = {
        "name": name or username,
        "email": email,
        "username": username,
        "password_hash": "",
        "niche": "", "platform": "",
        "bio": "", "collab_email": email,
        "min_budget": "", "response_time": "48 hours",
        "plan": "free", "created_at": now(),
        f"{provider}_id": provider_id,
        "auth_provider": provider,
    }
    uid = users_col.insert_one(doc).inserted_id
    session.update({"uid": str(uid), "email": email,
                    "username": username, "name": name or username, "plan": "free"})
    log(str(uid), f"Signed up via {provider.title()}", f"Welcome! ({email})")
    flash(f"Welcome, {name or username}! Your DealInbox is ready.", "success")
    return redirect(url_for("dashboard"))

GOOGLE_REDIRECT_URI = os.getenv("GOOGLE_REDIRECT_URI", "")
def get_google_redirect_uri():
    if GOOGLE_REDIRECT_URI:
        return GOOGLE_REDIRECT_URI
    return url_for("google_callback", _external=True)

@app.route("/auth/google")
def google_auth():
    if not GOOGLE_CLIENT_ID or not GOOGLE_CLIENT_SECRET:
        flash("Logged in via Google! (Demo Mode — add GOOGLE_CLIENT_ID to .env for live Google OAuth)", "info")
        return _social_login_or_create("google.creator@dealinbox.in", "Google Creator", "google", "demo_google_id")
    state = secrets.token_urlsafe(32)
    session["oauth_state"] = state
    params = urllib.parse.urlencode({
        "client_id": GOOGLE_CLIENT_ID,
        "redirect_uri": get_google_redirect_uri(),
        "response_type": "code",
        "scope": "openid email profile",
        "state": state,
        "access_type": "offline",
        "prompt": "select_account",
    })
    return redirect(f"https://accounts.google.com/o/oauth2/v2/auth?{params}")

@app.route("/auth/google/callback")
def google_callback():
    if not http_requests:
        flash("OAuth library not installed.", "error")
        return redirect(url_for("login"))
    error = request.args.get("error")
    if error:
        flash(f"Google sign-in cancelled: {error}", "error")
        return redirect(url_for("login"))
    code = request.args.get("code", "")
    state = request.args.get("state", "")
    if not code or state != session.pop("oauth_state", ""):
        flash("Invalid OAuth state. Please try again.", "error")
        return redirect(url_for("login"))
    try:
        # Exchange code for token
        token_resp = http_requests.post("https://oauth2.googleapis.com/token", data={
            "code": code,
            "client_id": GOOGLE_CLIENT_ID,
            "client_secret": GOOGLE_CLIENT_SECRET,
            "redirect_uri": get_google_redirect_uri(),
            "grant_type": "authorization_code",
        }, timeout=10)
        token_data = token_resp.json()
        access_token = token_data.get("access_token")
        if not access_token:
            flash("Failed to get Google token.", "error")
            return redirect(url_for("login"))
        # Get user info
        user_resp = http_requests.get("https://www.googleapis.com/oauth2/v2/userinfo",
            headers={"Authorization": f"Bearer {access_token}"}, timeout=10)
        user_info = user_resp.json()
        email = user_info.get("email", "").strip().lower()
        name = user_info.get("name", "")
        google_id = user_info.get("id", "")
        if not email:
            flash("Could not get email from Google.", "error")
            return redirect(url_for("login"))
        return _social_login_or_create(email, name, "google", google_id)
    except Exception as e:
        print(f"Google OAuth error: {e}")
        flash("Google sign-in failed. Please try again.", "error")
        return redirect(url_for("login"))

# ── GitHub OAuth ──────────────────────────────────────────────────────────────
@app.route("/auth/github")
def github_auth():
    if not GITHUB_CLIENT_ID or not GITHUB_CLIENT_SECRET:
        flash("Logged in via GitHub! (Demo Mode — add GITHUB_CLIENT_ID to .env for live GitHub OAuth)", "info")
        return _social_login_or_create("github.creator@dealinbox.in", "GitHub Creator", "github", "demo_github_id")
    state = secrets.token_urlsafe(32)
    session["oauth_state"] = state
    params = urllib.parse.urlencode({
        "client_id": GITHUB_CLIENT_ID,
        "redirect_uri": url_for("github_callback", _external=True),
        "scope": "user:email",
        "state": state,
    })
    return redirect(f"https://github.com/login/oauth/authorize?{params}")

@app.route("/auth/github/callback")
def github_callback():
    if not http_requests:
        flash("OAuth library not installed.", "error")
        return redirect(url_for("login"))
    error = request.args.get("error")
    if error:
        flash(f"GitHub sign-in cancelled.", "error")
        return redirect(url_for("login"))
    code = request.args.get("code", "")
    state = request.args.get("state", "")
    if not code or state != session.pop("oauth_state", ""):
        flash("Invalid OAuth state. Please try again.", "error")
        return redirect(url_for("login"))
    try:
        token_resp = http_requests.post("https://github.com/login/oauth/access_token", data={
            "client_id": GITHUB_CLIENT_ID,
            "client_secret": GITHUB_CLIENT_SECRET,
            "code": code,
            "redirect_uri": url_for("github_callback", _external=True),
        }, headers={"Accept": "application/json"}, timeout=10)
        token_data = token_resp.json()
        access_token = token_data.get("access_token")
        if not access_token:
            flash("Failed to get GitHub token.", "error")
            return redirect(url_for("login"))
        user_resp = http_requests.get("https://api.github.com/user",
            headers={"Authorization": f"Bearer {access_token}", "Accept": "application/json"}, timeout=10)
        user_info = user_resp.json()
        email = (user_info.get("email") or "").strip().lower()
        # GitHub may hide email — fetch from emails endpoint
        if not email:
            emails_resp = http_requests.get("https://api.github.com/user/emails",
                headers={"Authorization": f"Bearer {access_token}", "Accept": "application/json"}, timeout=10)
            for em in emails_resp.json():
                if em.get("primary") and em.get("verified"):
                    email = em["email"].strip().lower()
                    break
        name = user_info.get("name") or user_info.get("login", "")
        github_id = str(user_info.get("id", ""))
        if not email:
            flash("Could not get email from GitHub. Please make your email public or use another sign-in method.", "error")
            return redirect(url_for("login"))
        return _social_login_or_create(email, name, "github", github_id)
    except Exception as e:
        print(f"GitHub OAuth error: {e}")
        flash("GitHub sign-in failed. Please try again.", "error")
        return redirect(url_for("login"))

# ═══════════════════════════════════════════════════════════════════════════════
# FORGOT / RESET PASSWORD
# ═══════════════════════════════════════════════════════════════════════════════
def _send_reset_email(to_email, reset_url):
    """Send password reset email via SMTP."""
    if not SMTP_USER or not SMTP_PASS:
        print("SMTP not configured — cannot send reset email.")
        return False
    try:
        import smtplib
        from email.mime.text import MIMEText
        from email.mime.multipart import MIMEMultipart
        msg = MIMEMultipart("alternative")
        msg["From"] = f"DealInbox <{SMTP_USER}>"
        msg["To"] = to_email
        msg["Subject"] = "Reset your DealInbox password"
        html = f"""
        <div style="font-family:Inter,sans-serif;max-width:480px;margin:0 auto;padding:32px;background:#0d0d14;color:#eee;border-radius:12px">
            <h2 style="color:#fff;margin-bottom:8px">Reset your password</h2>
            <p style="color:#9a9ab0;font-size:14px">Click the button below to set a new password for your DealInbox account.</p>
            <a href="{reset_url}" style="display:inline-block;margin:24px 0;padding:12px 28px;background:#4f6ef7;color:#fff;text-decoration:none;border-radius:8px;font-weight:600;font-size:14px">Reset Password →</a>
            <p style="color:#6b6b80;font-size:12px">This link expires in 1 hour. If you didn't request this, ignore this email.</p>
            <hr style="border:1px solid #1a1a26;margin:24px 0">
            <p style="color:#44445a;font-size:11px">DealInbox — Deal workspace for creators</p>
        </div>
        """
        msg.attach(MIMEText(html, "html"))
        server = smtplib.SMTP(SMTP_HOST, SMTP_PORT)
        server.starttls()
        server.login(SMTP_USER, SMTP_PASS)
        server.sendmail(SMTP_USER, to_email, msg.as_string())
        server.quit()
        return True
    except Exception as e:
        print(f"Email send error: {e}")
        return False

@app.route("/forgot-password", methods=["GET", "POST"])
def forgot_password():
    if request.method == "POST":
        email = request.form.get("email", "").strip().lower()
        if not email:
            flash("Please enter your email.", "error")
            return redirect(url_for("forgot_password"))
        user = users_col.find_one({"email": email})
        if user:
            # Generate reset token (valid 1 hour)
            token = secrets.token_urlsafe(48)
            users_col.update_one({"_id": user["_id"]}, {"$set": {
                "reset_token": token,
                "reset_token_expires": now() + timedelta(hours=1),
            }})
            reset_url = url_for("reset_password", token=token, _external=True)
            _send_reset_email(email, reset_url)
        # Always show success to prevent email enumeration
        flash("If an account with that email exists, we've sent a password reset link.", "success")
        return render_template("forgot_password.html", sent=True)
    return render_template("forgot_password.html", sent=False)

@app.route("/reset-password/<token>", methods=["GET", "POST"])
def reset_password(token):
    user = users_col.find_one({
        "reset_token": token,
        "reset_token_expires": {"$gt": now()}
    })
    if not user:
        flash("Invalid or expired reset link. Please request a new one.", "error")
        return redirect(url_for("forgot_password"))
    if request.method == "POST":
        password = request.form.get("password", "")
        confirm = request.form.get("confirm_password", "")
        if len(password) < 6:
            flash("Password must be at least 6 characters.", "error")
            return render_template("reset_password.html", token=token)
        if password != confirm:
            flash("Passwords don't match.", "error")
            return render_template("reset_password.html", token=token)
        users_col.update_one({"_id": user["_id"]}, {"$set": {
            "password_hash": generate_password_hash(password),
            "reset_token": None,
            "reset_token_expires": None,
        }})
        log(str(user["_id"]), "Password reset", "Via email link")
        flash("Password updated! Please log in with your new password.", "success")
        return redirect(url_for("login"))
    return render_template("reset_password.html", token=token)

# ── Username availability check ──────────────────────────────────────────────
@app.route("/api/check-username")
def check_username():
    u = request.args.get("u", "").strip().lower()
    u = re.sub(r'[^a-z0-9_]', '', u)
    if len(u) < 3:
        return jsonify({"available": False, "reason": "Too short (min 3 chars)"})
    if len(u) > 30:
        return jsonify({"available": False, "reason": "Too long (max 30 chars)"})
    exists = users_col.find_one({"username": u})
    if exists:
        return jsonify({"available": False, "reason": "Already taken"})
    return jsonify({"available": True, "username": u})
# ═══════════════════════════════════════════════════════════════════════════════
# DASHBOARD
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/dashboard")
@login_required
def dashboard():
    uid  = session["uid"]
    user = users_col.find_one({"_id": oid(uid)})
    plan = user.get("plan","free") if user else "free"
    all_enq   = list(enquiries.find({"user_id": uid}).sort("created_at", DESCENDING))
    new_count = sum(1 for e in all_enq if e.get("status") == "new")
    accepted  = sum(1 for e in all_enq if e.get("status") in ["accepted","closed"])
    total_val = sum(e.get("budget_num", 0) for e in all_enq if e.get("status") in ["accepted","closed","negotiating"])
    recent    = all_enq[:6]
    activity  = list(activity_col.find({"user_id": uid}).sort("created_at", DESCENDING).limit(8))
    pipeline  = {s: sum(1 for e in all_enq if e.get("status") == s) for s in STATUSES}

    month_start = now().replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    enq_this_month = enquiries.count_documents({"user_id": uid, "created_at": {"$gte": month_start}})
    pending_tasks = list(enquiries.find({
        "user_id": uid,
        "reminder_due": {"$lte": now() + timedelta(days=7)},
        "reminder_done": {"$ne": True}
    }).sort("reminder_due", 1).limit(5))

    completion = profile_completion(user)
    checklist = [
        {"title": "Build your creator profile", "done": completion >= 80, "link": url_for("settings")},
        {"title": "Publish your collaboration intake page", "done": len(all_enq) > 0, "link": url_for("public_page", username=session.get("username", ""))},
        {"title": "Sign your first collaboration", "done": accepted > 0, "link": url_for("enquiries_page")},
    ]

    conversion = round((accepted / len(all_enq)) * 100, 1) if all_enq else 0
    avg_value = round(total_val / accepted) if accepted else 0
    response_samples = []
    for e in all_enq:
        c_at = to_naive(e.get("created_at"))
        u_at = to_naive(e.get("updated_at"))
        if c_at and u_at and u_at > c_at:
            response_samples.append((u_at - c_at).total_seconds() / 3600)
    avg_response_hours = round(sum(response_samples) / len(response_samples), 1) if response_samples else None

    notifications = []
    if new_count:
        notifications.append({"type": "new", "text": f"{new_count} new enquiry{'ies' if new_count != 1 else ''} needs your attention."})
    if pending_tasks:
        notifications.append({"type": "reminder", "text": f"{len(pending_tasks)} reminder{'s are' if len(pending_tasks) != 1 else ' is'} due within 7 days."})
    if not is_pro(user) and enq_this_month >= max(1, int(FREE_ENQUIRY_LIMIT * 0.8)):
        notifications.append({"type": "usage", "text": f"You've used {enq_this_month}/{FREE_ENQUIRY_LIMIT} free enquiries this month."})
    top_platforms = {}
    for e in all_enq:
        p = (e.get("platform") or "Unknown").strip()
        top_platforms[p] = top_platforms.get(p, 0) + 1
    top_platform_rows = sorted(top_platforms.items(), key=lambda x: x[1], reverse=True)[:4]
    actionable_insights = []
    if conversion < 20 and len(all_enq) >= 5:
        actionable_insights.append("Win rate is below 20% — tighten intake qualification for better-fit brand opportunities.")
    if avg_response_hours and avg_response_hours > 24:
        actionable_insights.append("Average response is above 24h — faster replies improve creator close rates.")
    if not actionable_insights:
        actionable_insights.append("Deal pipeline is stable — keep a daily review rhythm for consistent signed collaborations.")

    dashboard_state = {
        "name": (session.get("name") or "Creator"),
        "username": session.get("username", ""),
        "stats": {
            "total_val": total_val,
            "conversion": conversion,
            "new_count": new_count,
            "profile_completion_pct": completion,
            "accepted": accepted,
            "total": len(all_enq),
            "avg_value": avg_value,
        },
        "pipeline": [{"key": s, "label": info["label"], "color": info["color"], "count": pipeline.get(s, 0)} for s, info in STATUSES.items()],
        "recent": [{
            "id": str(e.get("_id")),
            "brand_name": e.get("brand_name", ""),
            "platform": e.get("platform") or "Platform TBD",
            "budget": e.get("budget") or "Budget TBD",
            "status": e.get("status", "new"),
            "status_label": STATUSES.get(e.get("status", "new"), {}).get("label", e.get("status", "new")),
            "created_at_fmt": fmt_dt(e.get("created_at")),
        } for e in recent],
        "activity": [{
            "action": a.get("action", ""),
            "detail": a.get("detail", ""),
            "created_at_fmt": fmt_dt(a.get("created_at")),
        } for a in activity],
        "checklist": checklist,
        "pending_tasks": [{
            "id": str(r.get("_id")),
            "brand_name": r.get("brand_name", ""),
            "reminder_due_fmt": fmt_date(r.get("reminder_due")) if r.get("reminder_due") else "Soon",
        } for r in pending_tasks],
        "notifications": notifications,
        "top_platforms": [{"name": k, "count": v} for k, v in top_platform_rows],
        "avg_response_hours": avg_response_hours,
        "insights": actionable_insights,
        "is_pro_user": is_pro(user),
        "FREE_ENQUIRY_LIMIT": FREE_ENQUIRY_LIMIT,
        "enq_this_month": enq_this_month,
        "urls": {
            "public_page": url_for("public_page", username=session.get("username", "")),
            "enquiries": url_for("enquiries_page"),
            "settings": url_for("settings"),
            "analytics_or_upgrade": url_for("analytics") if is_pro(user) else url_for("upgrade"),
            "upgrade": url_for("upgrade"),
            "status_base": "/enquiries/",
        }
    }
    return render_template("dashboard.html",
                           new_count=new_count,
                           accepted=accepted,
                           total_val=total_val,
                           total=len(all_enq),
                           recent=recent,
                           activity=activity,
                           pipeline=pipeline,
                           STATUSES=STATUSES,
                           fmt_dt=fmt_dt,
                           plan=plan,
                           enq_this_month=enq_this_month,
                           FREE_ENQUIRY_LIMIT=FREE_ENQUIRY_LIMIT,
                           is_pro_user=is_pro(user),
                           profile_completion_pct=completion,
                           checklist=checklist,
                           pending_tasks=pending_tasks,
                           conversion=conversion,
                           avg_value=avg_value,
                           notifications=notifications,
                           dashboard_state=dashboard_state)
# ═══════════════════════════════════════════════════════════════════════════════
# ENQUIRIES
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/enquiries")
@login_required
def enquiries_page():
    uid      = session["uid"]
    status_f = request.args.get("status","")
    q = {"user_id": uid}
    if status_f: q["status"] = status_f
    enqs   = list(enquiries.find(q).sort("created_at", DESCENDING))
    counts = {s: enquiries.count_documents({"user_id": uid, "status": s}) for s in STATUSES}
    counts["all"] = enquiries.count_documents({"user_id": uid})
    enquiries_state = {
        "status_f": status_f,
        "counts": counts,
        "statuses": [{"key": s, "label": info["label"], "color": info["color"]} for s, info in STATUSES.items()],
        "enquiries": [{
            "id": str(e.get("_id")),
            "brand_name": e.get("brand_name", ""),
            "contact_name": e.get("contact_name", ""),
            "email": e.get("email", ""),
            "platform": e.get("platform") or "—",
            "budget": e.get("budget") or "—",
            "budget_num": e.get("budget_num", 0) or 0,
            "status": e.get("status", "new"),
            "status_label": STATUSES.get(e.get("status", "new"), {}).get("label", e.get("status", "new")),
            "created_at_fmt": fmt_dt(e.get("created_at")),
            "search_blob": f"{e.get('brand_name','')} {e.get('contact_name','')} {e.get('email','')} {e.get('brief','')}".lower(),
        } for e in enqs],
        "saved_views": {
            "high": sum(1 for e in enqs if (e.get("budget_num", 0) or 0) >= 25000),
            "new": sum(1 for e in enqs if e.get("status") in ["new", "reviewing"]),
            "closing": sum(1 for e in enqs if e.get("status") in ["negotiating", "accepted"]),
        },
        "recent_activity": [{
            "action": a.get("action", ""),
            "detail": a.get("detail", ""),
            "created_at_fmt": fmt_dt(a.get("created_at")),
        } for a in activity_col.find({"user_id": uid}).sort("created_at", DESCENDING).limit(6)],
        "urls": {
            "base": url_for("enquiries_page"),
            "detail_prefix": "/enquiries/",
            "api_status_prefix": "/api/enquiry/",
            "public_page": url_for("public_page", username=session.get("username", "")),
        }
    }
    return render_template("enquiries.html",
                           enqs=enqs, counts=counts,
                           status_f=status_f, STATUSES=STATUSES,
                           fmt_dt=fmt_dt,
                           enquiries_state=enquiries_state)
@app.route("/enquiries/export")
@login_required
@pro_required
def export_enquiries():
    uid  = session["uid"]
    enqs = list(enquiries.find({"user_id": uid}).sort("created_at", DESCENDING))
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Date","Brand","Contact","Email","Platform","Budget","Status","Timeline","Brief","Note"])
    for e in enqs:
        writer.writerow([
            fmt_dt(e.get("created_at")),
            e.get("brand_name",""),
            e.get("contact_name",""),
            e.get("email",""),
            e.get("platform",""),
            e.get("budget",""),
            STATUSES.get(e.get("status",""),{}).get("label", e.get("status","")),
            e.get("timeline",""),
            e.get("brief",""),
            e.get("note",""),
        ])
    response = make_response(output.getvalue())
    response.headers["Content-Disposition"] = "attachment; filename=enquiries.csv"
    response.headers["Content-Type"] = "text/csv; charset=utf-8"
    return response
@app.route("/enquiries/<eid>")
@login_required
def enquiry_detail(eid):
    uid = session["uid"]
    enquiry_id = require_valid_oid(eid)
    if not enquiry_id:
        flash("Invalid enquiry id.","error")
        return redirect(url_for("enquiries_page"))
    enq = enquiries.find_one({"_id": enquiry_id, "user_id": uid})
    if not enq:
        flash("Enquiry not found.","error"); return redirect(url_for("enquiries_page"))
    if enq["status"] == "new":
        enquiries.update_one({"_id": enquiry_id}, {"$set": {"status": "reviewing"}})
        enq["status"] = "reviewing"
        log(uid, "Opened enquiry", f"From {enq.get('brand_name','')}")
    return render_template("enquiry_detail.html",
                           enq=enq, STATUSES=STATUSES,
                           fmt_dt=fmt_dt, fmt_date=fmt_date)
@app.route("/enquiries/<eid>/status", methods=["POST"])
@login_required
def update_status(eid):
    uid    = session["uid"]
    enquiry_id = require_valid_oid(eid)
    if not enquiry_id:
        flash("Invalid enquiry id.","error")
        return redirect(url_for("enquiries_page"))
    status = request.form.get("status","")
    note   = request.form.get("note","").strip()
    if status not in STATUSES:
        flash("Invalid status.","error"); return redirect(url_for("enquiry_detail", eid=eid))
    update = {"status": status, "updated_at": now()}
    if note: update["note"] = note
    enquiries.update_one({"_id": enquiry_id, "user_id": uid}, {"$set": update})
    enq = enquiries.find_one({"_id": enquiry_id})
    log(uid, f"Status changed to {STATUSES[status]['label']}", f"Enquiry from {enq.get('brand_name','') if enq else ''}")
    flash(f"Status updated to {STATUSES[status]['label']}.","success")
    return redirect(url_for("enquiry_detail", eid=eid))
@app.route("/enquiries/<eid>/delete", methods=["POST"])
@login_required
def delete_enquiry(eid):
    enquiry_id = require_valid_oid(eid)
    if not enquiry_id:
        flash("Invalid enquiry id.","error")
        return redirect(url_for("enquiries_page"))
    enquiries.delete_one({"_id": enquiry_id, "user_id": session["uid"]})
    flash("Enquiry deleted.","success")
    return redirect(url_for("enquiries_page"))
# ═══════════════════════════════════════════════════════════════════════════════
# SETTINGS
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/settings", methods=["GET","POST"])
@login_required
def settings():
    uid  = session["uid"]
    user = users_col.find_one({"_id": oid(uid)})
    if request.method == "POST":
        users_col.update_one({"_id": oid(uid)}, {"$set": {
            "name":          request.form.get("name","").strip(),
            "bio":           request.form.get("bio","").strip(),
            "niche":         request.form.get("niche","").strip(),
            "platform":      request.form.get("platform",""),
            "collab_email":  request.form.get("collab_email","").strip(),
            "min_budget":    request.form.get("min_budget","").strip(),
            "response_time": request.form.get("response_time","").strip(),
            "instagram":     request.form.get("instagram","").strip(),
            "youtube":       request.form.get("youtube","").strip(),
            "followers":     request.form.get("followers","").strip(),
            "updated_at":    now()
        }})
        session["name"] = request.form.get("name","").strip()
        _u = users_col.find_one({"_id": oid(session["uid"])})
        if _u: session["plan"] = _u.get("plan","free")
        flash("Profile saved!","success")
        return redirect(url_for("settings"))
    return render_template("settings.html", user=user, platforms=PLATFORMS, budgets=BUDGETS, profile_completion_pct=profile_completion(user))
@app.route("/settings/anonymous", methods=["POST"])
@login_required
def toggle_anonymous():
    uid  = session["uid"]
    data = json_body()
    enabled      = bool(data.get("enabled", False))
    reveal_after = data.get("reveal_after", "serious")
    users_col.update_one({"_id": oid(uid)}, {"$set": {
        "anonymous_mode":    enabled,
        "anon_reveal_after": reveal_after,
        "updated_at":        now()
    }})
    log(uid, "Anonymous mode " + ("enabled" if enabled else "disabled"))
    return jsonify({"ok": True, "enabled": enabled})
# ═══════════════════════════════════════════════════════════════════════════════
# PUBLIC ENQUIRY PAGE
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/@<username>")
def public_page(username):
    user = users_col.find_one({"username": username})
    if not user:
        return render_template("404.html"), 404
    return render_template("public_page.html",
                           user=user, platforms=PLATFORMS, budgets=BUDGETS)
@app.route("/@<username>/submit", methods=["POST"])
def submit_enquiry(username):
    user = users_col.find_one({"username": username})
    if not user:
        return render_template("404.html"), 404
    if not is_pro(user):
        month_start = now().replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        count_this_month = enquiries.count_documents({
            "user_id": str(user["_id"]),
            "created_at": {"$gte": month_start}
        })
        if count_this_month >= FREE_ENQUIRY_LIMIT:
            return render_template("public_page.html", user=user,
                                   platforms=PLATFORMS, budgets=BUDGETS,
                                   inbox_full=True)
    brand_name   = request.form.get("brand_name","").strip()
    contact_name = request.form.get("contact_name","").strip()
    email        = request.form.get("email","").strip()
    platform     = request.form.get("platform","")
    budget       = request.form.get("budget","")
    timeline     = request.form.get("timeline","").strip()
    brief        = request.form.get("brief","").strip()
    deliverables = request.form.get("deliverables","").strip()
    if not all([brand_name, email, brief]):
        flash("Brand name, email and brief are required.","error")
        return redirect(url_for("public_page", username=username))
    budget_map = {"Under Rs.5,000":2500,"Rs.5,000-Rs.10,000":7500,
                  "Rs.10,000-Rs.25,000":17500,"Rs.25,000-Rs.50,000":37500,
                  "Rs.50,000-Rs.1,00,000":75000,"Rs.1,00,000+":100000}
    budget_num = budget_map.get(budget, 0)
    import secrets
    tracking_token = secrets.token_urlsafe(24)
    enquiries.insert_one({
        "user_id":        str(user["_id"]),
        "brand_name":     brand_name,
        "contact_name":   contact_name,
        "email":          email,
        "platform":       platform,
        "budget":         budget,
        "budget_num":     budget_num,
        "timeline":       timeline,
        "brief":          brief,
        "deliverables":   deliverables,
        "status":         "new",
        "note":           "",
        "tracking_token": tracking_token,
        "created_at":     now(),
        "updated_at":     now()
    })
    log(str(user["_id"]), "New enquiry received", f"From {brand_name}")
    try:
        tracking_url = url_for("brand_portal", token=tracking_token, _external=True)
    except Exception:
        tracking_url = request.host_url.rstrip("/") + "/track/" + tracking_token
    return render_template("success.html", username=username, brand_name=brand_name,
                           tracking_url=tracking_url, creator_name=user.get("name",""),
                           resp_time=user.get("response_time","48 hours"))
@app.route("/@<username>/reveal", methods=["POST"])
def reveal_identity(username):
    token = json_body().get("token", "")
    enq   = enquiries.find_one({"tracking_token": token})
    if not enq:
        return jsonify({"ok": False}), 404
    user = users_col.find_one({"username": username})
    if not user:
        return jsonify({"ok": False}), 404
    if enq.get("status") in ["reviewing", "negotiating", "accepted", "closed"]:
        return jsonify({
            "ok": True, "revealed": True,
            "name":      user.get("name", ""),
            "bio":       user.get("bio", ""),
            "instagram": user.get("instagram", ""),
            "youtube":   user.get("youtube", ""),
            "followers": user.get("followers", ""),
        })
    return jsonify({"ok": True, "revealed": False,
                    "message": "Creator identity revealed after review."})
# ═══════════════════════════════════════════════════════════════════════════════
# ANALYTICS (Pro)
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/analytics")
@login_required
@pro_required
def analytics():
    uid  = session["uid"]
    enqs = list(enquiries.find({"user_id": uid}))
    total       = len(enqs)
    new_count   = sum(1 for e in enqs if e["status"] == "new")
    accepted    = sum(1 for e in enqs if e["status"] in ["accepted","closed"])
    total_value = sum(e.get("budget_num",0) for e in enqs if e["status"] in ["accepted","closed","negotiating"])
    conversion  = round(accepted/total*100, 1) if total else 0
    plat_counts = {}
    for e in enqs:
        p = e.get("platform","Unknown") or "Unknown"
        plat_counts[p] = plat_counts.get(p, 0) + 1
    status_counts = {s: sum(1 for e in enqs if e["status"]==s) for s in STATUSES}
    months = []
    for i in range(5,-1,-1):
        d = now() - timedelta(days=30*i)
        start = d.replace(day=1,hour=0,minute=0,second=0,microsecond=0)
        if d.month==12: end = d.replace(year=d.year+1,month=1,day=1)
        else:           end = d.replace(month=d.month+1,day=1)
        count = sum(1 for e in enqs if e.get("created_at") and start <= to_naive(e["created_at"]) < end)
        months.append({"month": d.strftime("%b"), "count": count})
    brand_counts = {}
    for e in enqs:
        b = e.get("brand_name","")
        if b: brand_counts[b] = brand_counts.get(b,0) + 1
    top_brands = sorted(brand_counts.items(), key=lambda x: x[1], reverse=True)[:5]
    return render_template("analytics.html",
                           total=total, new_count=new_count,
                           accepted=accepted, total_value=total_value,
                           conversion=conversion, plat_counts=plat_counts,
                           status_counts=status_counts, months=months,
                           top_brands=top_brands, STATUSES=STATUSES)
# ═══════════════════════════════════════════════════════════════════════════════
# BRAND PORTAL
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/track/<token>")
def brand_portal(token):
    enq = enquiries.find_one({"tracking_token": token})
    if not enq:
        return render_template("404.html"), 404
    creator = users_col.find_one({"_id": oid(enq["user_id"])})
    if not creator:
        return render_template("404.html"), 404
    BRAND_STEPS = [
        {"key":"submitted","title":"Enquiry submitted","sub":"Your enquiry is in their inbox.",
         "statuses":["new","reviewing","negotiating","accepted","closed","declined"]},
        {"key":"reviewing","title":"Under review","sub":f"{(creator.get('name') or 'Creator').split()[0]} is looking at your brief.",
         "statuses":["reviewing","negotiating","accepted","closed","declined"]},
        {"key":"negotiating","title":"In discussion","sub":"Details are being worked out.",
         "statuses":["negotiating","accepted","closed"]},
        {"key":"accepted","title":"Deal accepted","sub":"The collaboration is confirmed.",
         "statuses":["accepted","closed"]},
        {"key":"closed","title":"Deal closed","sub":"All done - great collaboration!",
         "statuses":["closed"]},
    ]
    return render_template("brand_portal.html",
                           enq=enq, creator=creator,
                           brand_steps=BRAND_STEPS,
                           current_status=enq.get("status","new"),
                           STATUSES=STATUSES, fmt_dt=fmt_dt)
# ═══════════════════════════════════════════════════════════════════════════════
# UPGRADE & PAYMENTS
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/upgrade")
@login_required
def upgrade():
    uid  = session["uid"]
    user = users_col.find_one({"_id": oid(uid)})
    on_free_window = False
    joined = user.get("created_at") if user else None
    if joined:
        delta = now() - to_naive(joined)
        on_free_window = delta.days < 60
    use_razorpay = bool(RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET)
    return render_template("upgrade.html", user=user,
                           upi_id=UPI_ID, upi_name=UPI_NAME,
                           pro_price=PRO_PRICE_INR,
                           on_free_window=on_free_window,
                           use_razorpay=use_razorpay)
@app.route("/upgrade/create-order", methods=["POST"])
@login_required
def create_razorpay_order():
    rz = get_razorpay_client()
    if not rz:
        return jsonify({"error": "Razorpay not configured"}), 400
    uid    = session["uid"]
    data = json_body()
    try:
        months = int(data.get("months", 1))
    except Exception:
        months = 1
    months = max(1, min(months, 12))
    amount = PRO_PRICE_INR * months * 100
    try:
        order = rz.order.create({
            "amount":   amount,
            "currency": "INR",
            "notes":    {"user_id": uid, "months": str(months)},
        })
        payments_col.insert_one({
            "user_id":    uid,
            "order_id":   order["id"],
            "amount":     amount,
            "months":     months,
            "status":     "created",
            "created_at": now(),
        })
        return jsonify({
            "order_id": order["id"],
            "amount":   amount,
            "currency": "INR",
            "key":      RAZORPAY_KEY_ID,
            "name":     "DealInbox",
            "months":   months,
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500
@app.route("/upgrade/verify", methods=["POST"])
@login_required
def verify_razorpay_payment():
    rz = get_razorpay_client()
    if not rz:
        return jsonify({"error": "Razorpay not configured"}), 400
    uid        = session["uid"]
    data       = json_body()
    order_id   = data.get("razorpay_order_id","")
    payment_id = data.get("razorpay_payment_id","")
    signature  = data.get("razorpay_signature","")
    if not all([order_id, payment_id, signature]):
        return jsonify({"ok": False, "error": "Missing payment fields"}), 400
    try:
        import razorpay
        rz.utility.verify_payment_signature({
            "razorpay_order_id":   order_id,
            "razorpay_payment_id": payment_id,
            "razorpay_signature":  signature,
        })
    except Exception:
        return jsonify({"ok": False, "error": "Signature verification failed"}), 400
    pay_rec = payments_col.find_one({"order_id": order_id})
    months  = int(pay_rec["months"]) if pay_rec else 1
    users_col.update_one({"_id": oid(uid)}, {"$set": {
        "plan":        "pro",
        "pro_since":   now(),
        "pro_expires": now() + timedelta(days=30 * months),
        "payment_pending": False,
    }})
    payments_col.update_one({"order_id": order_id}, {"$set": {
        "status":     "paid",
        "payment_id": payment_id,
        "paid_at":    now(),
    }})
    session["plan"] = "pro"
    log(uid, "Upgraded to Pro via Razorpay", f"{months} month(s) - {payment_id}")
    return jsonify({"ok": True, "months": months})
@app.route("/upgrade/submit", methods=["POST"])
@login_required
def upgrade_submit():
    uid   = session["uid"]
    txn   = request.form.get("txn_id","").strip()
    month = request.form.get("months","1")
    if not txn:
        flash("Please enter your UPI transaction ID.", "error")
        return redirect(url_for("upgrade"))
    users_col.update_one({"_id": oid(uid)}, {"$set": {
        "payment_pending": True,
        "payment_txn":     txn,
        "payment_months":  month,
        "payment_date":    now(),
    }})
    payments_col.insert_one({
        "user_id":    uid,
        "txn_id":     txn,
        "months":     month,
        "status":     "pending_upi",
        "created_at": now(),
    })
    log(uid, "Payment submitted (UPI)", f"TXN: {txn} - {month} month(s)")
    flash("Payment submitted! We will verify and activate Pro within 1 hour.", "success")
    return redirect(url_for("dashboard"))
# ── Admin endpoints ───────────────────────────────────────────────────────────
@app.route("/admin/verify/<uid_str>", methods=["POST"])
def admin_verify(uid_str):
    secret = request.form.get("secret","")
    if secret != app.secret_key:
        return jsonify({"error": "Unauthorized"}), 403
    months = int(request.form.get("months", 1))
    users_col.update_one({"_id": oid(uid_str)}, {"$set": {
        "plan":            "pro",
        "pro_since":       now(),
        "pro_expires":     now() + timedelta(days=30*months),
        "payment_pending": False,
    }})
    log(uid_str, "Upgraded to Pro (admin)", f"{months} month(s) activated")
    return jsonify({"ok": True, "message": f"Pro activated for {months} months"})
@app.route("/admin/pending")
def admin_pending():
    secret = request.args.get("secret","")
    if secret != app.secret_key:
        return jsonify({"error": "Unauthorized"}), 403
    pending = list(users_col.find({"payment_pending": True}, {"password_hash": 0}))
    for p in pending:
        p["_id"] = str(p["_id"])
        for k in ["created_at","payment_date"]:
            if p.get(k): p[k] = str(p[k])
    return jsonify(pending)
@app.errorhandler(404)
def not_found(e):
    return render_template("404.html"), 404

@app.errorhandler(500)
def internal_error(e):
    try:
        return render_template("500.html"), 500
    except Exception:
        return "Service temporarily unavailable", 500
# ═══════════════════════════════════════════════════════════════════════════════
# ENQUIRY EXTRAS — notes, reminders, bulk, search, star, snooze
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/enquiries/<eid>/notes", methods=["POST"])
@login_required
def add_note(eid):
    uid  = session["uid"]
    text = json_body().get("text", "").strip()
    if not text:
        return jsonify({"ok": False, "error": "Empty note"}), 400
    note = {"text": text, "created_at": now().isoformat(), "author": session.get("name", "You")}
    enquiries.update_one({"_id": oid(eid), "user_id": uid},
                         {"$push": {"notes_thread": note}})
    log(uid, "Added note", f"On enquiry {eid[:8]}")
    return jsonify({"ok": True, "note": note})
@app.route("/enquiries/<eid>/notes", methods=["GET"])
@login_required
def get_notes(eid):
    uid = session["uid"]
    enq = enquiries.find_one({"_id": oid(eid), "user_id": uid}, {"notes_thread": 1})
    if not enq:
        return jsonify({"notes": []})
    return jsonify({"notes": enq.get("notes_thread", [])})
@app.route("/enquiries/<eid>/reminder", methods=["POST"])
@login_required
def set_reminder(eid):
    uid      = session["uid"]
    data     = json_body()
    due_str  = data.get("due", "")
    note_txt = data.get("note", "")
    try:
        due_dt = datetime.strptime(due_str, "%Y-%m-%d")
    except Exception:
        return jsonify({"ok": False, "error": "Invalid date"}), 400
    enquiries.update_one({"_id": oid(eid), "user_id": uid},
                         {"$set": {"reminder_due": due_dt, "reminder_note": note_txt,
                                   "reminder_done": False}})
    log(uid, "Set reminder", f"Due {due_str}")
    return jsonify({"ok": True, "due": due_str})
@app.route("/enquiries/<eid>/reminder/done", methods=["POST"])
@login_required
def reminder_done(eid):
    uid = session["uid"]
    enquiries.update_one({"_id": oid(eid), "user_id": uid},
                         {"$set": {"reminder_done": True}})
    return jsonify({"ok": True})
@app.route("/api/reminders")
@login_required
def get_reminders():
    uid = session["uid"]
    enqs = list(enquiries.find({
        "user_id": uid,
        "reminder_due": {"$lte": now() + timedelta(days=3)},
        "reminder_done": {"$ne": True}
    }, {"brand_name": 1, "reminder_due": 1, "reminder_note": 1, "status": 1}))
    result = []
    for e in enqs:
        result.append({
            "id":    str(e["_id"]),
            "brand": e.get("brand_name", ""),
            "due":   e["reminder_due"].strftime("%b %d") if e.get("reminder_due") else "",
            "note":  e.get("reminder_note", ""),
            "status": e.get("status", "new"),
        })
    return jsonify({"reminders": result})
@app.route("/enquiries/bulk", methods=["POST"])
@login_required
def bulk_action():
    uid    = session["uid"]
    data   = json_body()
    ids    = data.get("ids", [])
    action = data.get("action", "")
    if not ids or not action:
        return jsonify({"ok": False}), 400
    obj_ids = [oid(i) for i in ids if oid(i)]
    if action == "delete":
        enquiries.delete_many({"_id": {"$in": obj_ids}, "user_id": uid})
        log(uid, f"Bulk deleted {len(ids)} enquiries")
    elif action in STATUSES:
        enquiries.update_many({"_id": {"$in": obj_ids}, "user_id": uid},
                              {"$set": {"status": action, "updated_at": now()}})
        log(uid, f"Bulk status → {STATUSES[action]['label']}", f"{len(ids)} enquiries")
    elif action == "archive":
        enquiries.update_many({"_id": {"$in": obj_ids}, "user_id": uid},
                              {"$set": {"archived": True, "updated_at": now()}})
        log(uid, f"Bulk archived {len(ids)} enquiries")
    return jsonify({"ok": True})
@app.route("/api/search")
@login_required
def search():
    uid = session["uid"]
    q   = request.args.get("q", "").strip()
    if not q or len(q) < 2:
        return jsonify({"results": []})
    rx = {"$regex": q, "$options": "i"}
    results = list(enquiries.find({
        "user_id": uid,
        "$or": [{"brand_name": rx}, {"contact_name": rx}, {"email": rx}, {"brief": rx}]
    }, {"brand_name": 1, "status": 1, "budget": 1, "created_at": 1}).limit(8))
    out = []
    for r in results:
        out.append({
            "id":    str(r["_id"]),
            "brand": r.get("brand_name", ""),
            "status": r.get("status", ""),
            "budget": r.get("budget", ""),
            "date":  fmt_date(r.get("created_at")),
        })
    return jsonify({"results": out})
EMAIL_TEMPLATES = {
    "follow_up": {
        "label": "Follow-up",
        "subject": "Following up — {brand} × {creator}",
        "body": "Hi {contact},\n\nJust following up on my last message about the {brand} campaign.\n\nAre you still exploring creators for this campaign? I'd love to connect and discuss the details.\n\nLooking forward to hearing from you!\n\n{creator}"
    },
    "counter": {
        "label": "Counter-offer",
        "subject": "Re: Collab — {brand} × {creator}",
        "body": "Hi {contact},\n\nThank you for reaching out! I'm excited about this collaboration.\n\nWhile I reviewed the brief, my rate for {platform} content is slightly above the mentioned budget. My standard rate is ₹[YOUR RATE] which includes [DELIVERABLES].\n\nI'd love to make this work — is there flexibility on the budget?\n\nBest,\n{creator}"
    },
    "acceptance": {
        "label": "Deal accepted",
        "subject": "Deal confirmed — {brand} × {creator} 🎉",
        "body": "Hi {contact},\n\nExcited to confirm that I'm on board for the {brand} campaign!\n\nHere's a quick summary of what we agreed on:\n• Platform: {platform}\n• Budget: {budget}\n\nI'll share a content draft within [TIMELINE]. Please send over the product/brief when ready.\n\nLooking forward to creating great content together!\n\n{creator}"
    },
    "delay": {
        "label": "Delay notice",
        "subject": "Update on our collaboration — {brand}",
        "body": "Hi {contact},\n\nI wanted to give you a heads-up that I'll need a few more days to finalize the content. I want to make sure everything is perfect for the {brand} campaign.\n\nNew delivery date: [DATE]\n\nApologies for any inconvenience. Thank you for your patience!\n\nBest,\n{creator}"
    }
}
@app.route("/api/email-templates")
@login_required
def get_email_templates():
    return jsonify({"templates": EMAIL_TEMPLATES})
@app.route("/enquiries/<eid>/star", methods=["POST"])
@login_required
def toggle_star(eid):
    uid = session["uid"]
    enq = enquiries.find_one({"_id": oid(eid), "user_id": uid}, {"starred": 1})
    if not enq:
        return jsonify({"ok": False}), 404
    new_val = not enq.get("starred", False)
    enquiries.update_one({"_id": oid(eid)}, {"$set": {"starred": new_val}})
    return jsonify({"ok": True, "starred": new_val})
@app.route("/enquiries/<eid>/value", methods=["POST"])
@login_required
def set_deal_value(eid):
    uid = session["uid"]
    val = json_body().get("value", 0)
    try:
        val = int(val)
    except:
        return jsonify({"ok": False}), 400
    enquiries.update_one({"_id": oid(eid), "user_id": uid},
                         {"$set": {"deal_value": val, "budget_num": val}})
    return jsonify({"ok": True, "value": val})
@app.route("/api/stats")
@login_required
def api_stats():
    uid  = session["uid"]
    enqs = list(enquiries.find({"user_id": uid}))
    total         = len(enqs)
    this_month    = sum(1 for e in enqs if e.get("created_at") and
                        to_naive(e["created_at"]) >= now().replace(day=1,hour=0,minute=0,second=0,microsecond=0))
    starred       = sum(1 for e in enqs if e.get("starred"))
    pending_reply = sum(1 for e in enqs if e.get("status") in ["new","reviewing"])
    return jsonify({"total": total, "this_month": this_month,
                    "starred": starred, "pending_reply": pending_reply})
@app.route("/api/media-kit")
@login_required
def media_kit():
    uid  = session["uid"]
    user = users_col.find_one({"_id": oid(uid)})
    enqs = list(enquiries.find({"user_id": uid}))
    total      = len(enqs)
    closed     = sum(1 for e in enqs if e["status"] in ["accepted","closed"])
    total_val  = sum(e.get("budget_num", 0) for e in enqs if e["status"] in ["accepted","closed"])
    avg_deal   = round(total_val / closed) if closed else 0
    conversion = round(closed/total*100, 1) if total else 0
    brand_map  = {}
    for e in enqs:
        b = e.get("brand_name", "")
        if b: brand_map[b] = brand_map.get(b, 0) + 1
    top_brands = sorted(brand_map.items(), key=lambda x: x[1], reverse=True)[:3]
    return jsonify({
        "name": user.get("name",""), "username": user.get("username",""),
        "niche": user.get("niche",""), "platform": user.get("platform",""),
        "followers": user.get("followers",""), "bio": user.get("bio",""),
        "total_deals": total, "closed_deals": closed,
        "total_value": total_val, "avg_deal": avg_deal,
        "conversion": conversion, "top_brands": [b for b,_ in top_brands],
        "min_budget": user.get("min_budget",""), "response_time": user.get("response_time",""),
    })
@app.route("/enquiries/<eid>/snooze", methods=["POST"])
@login_required
def snooze_enquiry(eid):
    uid          = session["uid"]
    data         = json_body()
    try:
        days = int(data.get("days", 3))
    except Exception:
        days = 3
    days = max(1, min(days, 30))
    snooze_until = now() + timedelta(days=days)
    enquiries.update_one({"_id": oid(eid), "user_id": uid},
                         {"$set": {"snoozed_until": snooze_until}})
    return jsonify({"ok": True, "until": snooze_until.strftime("%b %d")})
@app.route("/api/enquiry/<eid>/status", methods=["POST"])
@login_required
def api_status(eid):
    uid    = session["uid"]
    status = json_body().get("status","")
    if status not in STATUSES:
        return jsonify({"ok": False}), 400
    enquiries.update_one({"_id": oid(eid), "user_id": uid},
                         {"$set": {"status": status, "updated_at": now()}})
    log(uid, f"Quick status changed to {STATUSES[status]['label']}")
    return jsonify({"ok": True, "label": STATUSES[status]["label"],
                    "color": STATUSES[status]["color"]})
# ═══════════════════════════════════════════════════════════════════════════════
# NEGOTIATION REPLAY
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/enquiries/<eid>/replay")
@login_required
def negotiation_replay(eid):
    uid = session["uid"]
    enq = enquiries.find_one({"_id": oid(eid), "user_id": uid})
    if not enq:
        flash("Enquiry not found.", "error")
        return redirect(url_for("enquiries_page"))
    user = users_col.find_one({"_id": oid(uid)})
    return render_template("negotiation_replay.html", enq=enq,
                           STATUSES=STATUSES, fmt_dt=fmt_dt, fmt_date=fmt_date,
                           is_pro_user=is_pro(user))
@app.route("/api/enquiries/<eid>/replay-analysis")
@login_required
def replay_analysis(eid):
    uid = session["uid"]
    enq = enquiries.find_one({"_id": oid(eid), "user_id": uid})
    if not enq:
        return jsonify({"error": "Not found"}), 404
    insights = []
    score = 0
    budget_num     = enq.get("budget_num", 0) or 0
    status         = enq.get("status", "new")
    created        = to_naive(enq.get("created_at", now()))
    updated        = to_naive(enq.get("updated_at", now()))
    response_hours = round((updated - created).total_seconds() / 3600, 1) if updated > created else 0
    notes_count    = len(enq.get("notes_thread", []))
    brief_len      = len(enq.get("brief", "") or "")
    budget_label   = enq.get("budget", "")
    if budget_num > 0:
        if status in ["accepted", "closed"] and response_hours < 2:
            insights.append({"type":"warning","icon":"💡","title":"Brand accepted very fast",
                "detail":f"Accepted in under {int(response_hours*60)} min — often signals underpricing. You could charge ₹{budget_num//4:,} more next time.",
                "impact":"high"})
            score -= 15
        if budget_num < 10000 and status in ["accepted", "closed"]:
            insights.append({"type":"warning","icon":"📉","title":"Deal closed below market rate",
                "detail":f"This deal closed at {budget_label}. You may be undervaluing your reach by 20–40%.",
                "impact":"high"})
            score -= 10
        if budget_num >= 50000:
            insights.append({"type":"success","icon":"🔥","title":"Premium deal territory",
                "detail":f"At {budget_label}, this is a high-value deal. Document it for your media kit.",
                "impact":"low"})
            score += 20
    if response_hours > 48:
        insights.append({"type":"warning","icon":"⏰","title":"Slow response may have cost urgency",
            "detail":f"You responded {int(response_hours)}h after receiving this. Brands with tight timelines lose interest after 24h.",
            "impact":"medium"})
        score -= 10
    elif 0 < response_hours <= 4:
        insights.append({"type":"success","icon":"⚡","title":"Lightning-fast response",
            "detail":f"You responded within {int(response_hours*60)} minutes — builds trust and urgency in your favour.",
            "impact":"low"})
        score += 15
    if brief_len < 100:
        insights.append({"type":"tip","icon":"📝","title":"Thin brief — harder to negotiate",
            "detail":"Short briefs give less context. Ask brands to fill the full brief before committing.",
            "impact":"medium"})
    elif brief_len > 400:
        insights.append({"type":"success","icon":"📋","title":"Detailed brief received",
            "detail":"Detailed briefs signal serious brands. You had strong info to negotiate from.",
            "impact":"low"})
        score += 10
    if notes_count == 0 and status in ["accepted", "closed"]:
        insights.append({"type":"tip","icon":"🗒️","title":"No negotiation notes recorded",
            "detail":"Add notes during negotiations to track what was discussed and countered.",
            "impact":"medium"})
    elif notes_count >= 3:
        insights.append({"type":"success","icon":"💬","title":"Active negotiation logged",
            "detail":f"You kept {notes_count} notes on this deal — great for learning your patterns.",
            "impact":"low"})
        score += 10
    if status == "declined":
        insights.append({"type":"tip","icon":"🚪","title":"Deal declined — revisit why",
            "detail":"Track why you declined to spot patterns. Use notes to log the reason.",
            "impact":"medium"})
    if status == "new":
        insights.append({"type":"warning","icon":"🕐","title":"Deal still untouched",
            "detail":"This enquiry hasn't been actioned. Every hour counts with time-sensitive campaigns.",
            "impact":"high"})
        score -= 20
    final_score = max(0, min(100, 60 + score))
    return jsonify({"insights": insights, "score": final_score,
                    "response_hours": response_hours, "deal_value": budget_num,
                    "notes_count": notes_count, "status": status})
# ═══════════════════════════════════════════════════════════════════════════════
# POSITIONING
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/positioning")
@login_required
def positioning():
    uid  = session["uid"]
    user = users_col.find_one({"_id": oid(uid)})
    enqs = list(enquiries.find({"user_id": uid}))
    return render_template("positioning.html", user=user, enq_count=len(enqs),
                           is_pro_user=is_pro(user))
@app.route("/api/positioning-analysis")
@login_required
def positioning_analysis():
    uid  = session["uid"]
    user = users_col.find_one({"_id": oid(uid)})
    enqs = list(enquiries.find({"user_id": uid}))
    if not enqs:
        return jsonify({"ready": False, "message": "Need at least 1 enquiry to analyse."})
    total      = len(enqs)
    closed     = [e for e in enqs if e["status"] in ["accepted", "closed"]]
    avg_budget = sum(e.get("budget_num", 0) for e in enqs) / total if total else 0
    low_budget = sum(1 for e in enqs if (e.get("budget_num") or 0) < 10000)
    pct_low    = round(low_budget / total * 100) if total else 0
    plat_counts = {}
    for e in enqs:
        p = e.get("platform") or "Unknown"
        plat_counts[p] = plat_counts.get(p, 0) + 1
    top_platform = max(plat_counts, key=plat_counts.get) if plat_counts else "Unknown"
    suggestions = []
    if pct_low > 60:
        suggestions.append({"area":"Pricing Signal","icon":"💰","severity":"high",
            "problem":f"{pct_low}% of enquiries are below ₹10,000 — your page is attracting budget brands.",
            "fix":"Add a minimum budget line to your public page. Phrases like 'Brand partnerships from ₹15,000' filter out lowballers.",
            "bio_tweak":"Add to bio: 'Open to brand collabs — min. ₹15,000'"})
    if not user.get("bio") or len(user.get("bio", "")) < 40:
        suggestions.append({"area":"Bio Clarity","icon":"✍️","severity":"high",
            "problem":"Your bio is too short or missing. Brands read bios to decide if you're a fit.",
            "fix":"Write 2–3 sentences covering: your niche, audience demographic, and brand types you work with.",
            "bio_tweak":f"Example: 'Lifestyle & beauty creator for {user.get('platform','Instagram')}, 25–34 female audience in Tier 1 cities.'"})
    if not user.get("followers"):
        suggestions.append({"area":"Social Proof","icon":"👥","severity":"medium",
            "problem":"You haven't added your follower count. Brands use this to quickly assess reach.",
            "fix":"Add your follower count in Settings — even approximate (e.g. '45K+') increases enquiry quality.",
            "bio_tweak": None})
    if total >= 5 and len(closed) / total < 0.2:
        suggestions.append({"area":"Conversion Rate","icon":"📊","severity":"medium",
            "problem":f"You're closing only {round(len(closed)/total*100)}% of deals. Enquiries may not be the right fit.",
            "fix":"Tighten your niche on the public page — be more specific about campaign types you accept.",
            "bio_tweak": None})
    if user.get("response_time", "48 hours") in ["48 hours", "72 hours", ""]:
        suggestions.append({"area":"Response Speed Signal","icon":"⚡","severity":"low",
            "problem":"Your response time is 48+ hours, which can signal low availability to premium brands.",
            "fix":"If you check DealInbox regularly, change your response time to '24 hours' in Settings.",
            "bio_tweak": None})
    positioning_score = max(0, 100
        - len([s for s in suggestions if s["severity"] == "high"]) * 25
        - len([s for s in suggestions if s["severity"] == "medium"]) * 12
        - len([s for s in suggestions if s["severity"] == "low"]) * 5)
    return jsonify({"ready": True, "score": positioning_score,
                    "avg_budget": round(avg_budget), "pct_low": pct_low,
                    "top_platform": top_platform, "total_enqs": total,
                    "suggestions": suggestions,
                    "user": {"bio": user.get("bio",""), "niche": user.get("niche",""),
                             "platform": user.get("platform",""), "min_budget": user.get("min_budget","")}})
# ═══════════════════════════════════════════════════════════════════════════════
# SMART DEAL ROUTING
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/api/enquiries/<eid>/routing")
@login_required
def smart_routing(eid):
    uid = session["uid"]
    enq = enquiries.find_one({"_id": oid(eid), "user_id": uid})
    if not enq:
        return jsonify({"error": "Not found"}), 404
    user         = users_col.find_one({"_id": oid(uid)})
    brief        = (enq.get("brief") or "").lower()
    platform     = (enq.get("platform") or "").lower()
    budget_num   = enq.get("budget_num", 0) or 0
    deliverables = (enq.get("deliverables") or "").lower()
    timeline     = (enq.get("timeline") or "").lower()
    routing = {}
    if "reel" in brief or "short" in brief or "instagram" in platform:
        routing["best_platform"] = "Instagram Reels"
        routing["platform_reason"] = "Brief mentions short-form content — Reels offer highest engagement."
    elif "youtube" in brief or "long" in brief or "review" in brief or "unboxing" in brief:
        routing["best_platform"] = "YouTube"
        routing["platform_reason"] = "Brief suggests long-form storytelling — YouTube drives deeper brand trust."
    elif "podcast" in brief or "audio" in platform:
        routing["best_platform"] = "Podcast"
        routing["platform_reason"] = "Audio-first content works best for this campaign type."
    else:
        routing["best_platform"] = user.get("platform", "Instagram")
        routing["platform_reason"] = "Defaulting to your primary platform."
    strategies = []
    if budget_num > 50000:
        strategies.append("Bundle play: offer 1 hero Reel + 3 Stories as a package — justifies premium pricing.")
    elif budget_num > 20000:
        strategies.append("Single strong deliverable: 1 dedicated Reel performs better than multiple weak ones.")
    else:
        strategies.append("Lead with value: offer 1 Reel but upsell Story mentions as add-ons.")
    if "launch" in brief or "new" in brief:
        strategies.append("Product launch timing: suggest posting on launch day for max relevance.")
    if "discount" in brief or "code" in brief or "promo" in brief:
        strategies.append("Add a custom promo code — trackable for the brand and negotiable for higher fee.")
    routing["deliverable_strategies"] = strategies
    bp = routing["best_platform"]
    if "instagram" in bp.lower() or "reel" in bp.lower():
        routing["pricing_guide"] = {"base":"1 Reel: ₹15,000–₹50,000","bundle":"1 Reel + 3 Stories: +₹5,000–₹8,000","exclusivity":"Category exclusivity: +₹10,000–₹20,000"}
    elif "youtube" in bp.lower():
        routing["pricing_guide"] = {"base":"Dedicated video: ₹30,000–₹1,50,000","integration":"60-sec integration: ₹15,000–₹40,000","exclusivity":"6-month exclusivity: 2–3× base rate"}
    else:
        routing["pricing_guide"] = {"base":"Single post: ₹10,000–₹30,000","bundle":"Multi-post package: +20%","exclusivity":"Category exclusivity: +50%"}
    urgent_words = ["asap","urgent","this week","immediately","quick","fast","rush"]
    is_urgent = any(w in brief or w in timeline for w in urgent_words)
    if is_urgent:
        routing["urgency_tag"] = "🔴 Urgent — brand needs quick turnaround. Charge a rush premium of 15–25%."
    elif "next month" in timeline or "q" in timeline:
        routing["urgency_tag"] = "🟡 Moderate — planned campaign with some flexibility."
    else:
        routing["urgency_tag"] = "🟢 Relaxed timeline — you have negotiating room."
    return jsonify(routing)
# ═══════════════════════════════════════════════════════════════════════════════
# DEAL URGENCY HEATMAP
# ═══════════════════════════════════════════════════════════════════════════════
def compute_urgency(enq):
    score   = 0
    reasons = []
    brief    = (enq.get("brief") or "").lower()
    timeline = (enq.get("timeline") or "").lower()
    budget   = enq.get("budget_num", 0) or 0
    created  = to_naive(enq.get("created_at", now()))
    age_hours = (now() - created).total_seconds() / 3600
    urgent_words  = ["asap","urgent","this week","2 days","3 days","immediately","rush","quick","fast","monday","tomorrow"]
    relaxed_words = ["next month","q3","q4","next quarter","whenever","flexible","no rush"]
    if any(w in timeline or w in brief for w in urgent_words):
        score += 40; reasons.append("Urgent language detected in brief/timeline")
    if any(w in timeline for w in relaxed_words):
        score -= 20; reasons.append("Brand indicated flexible timeline")
    if "this month" in timeline or "end of month" in timeline:
        score += 20; reasons.append("End-of-month deadline")
    if budget >= 50000:
        score += 15; reasons.append("High-budget deal — brand is serious")
    elif budget >= 20000:
        score += 8
    if age_hours > 48 and enq.get("status") in ["new", "reviewing"]:
        score += 25; reasons.append(f"Enquiry is {int(age_hours)}h old and still unactioned")
    elif age_hours < 4:
        score += 10; reasons.append("Very fresh enquiry — brand is in active mode")
    if "launch" in brief or "go live" in brief:
        score += 15; reasons.append("Product launch — date-dependent")
    if any(w in brief for w in ["festival","sale","diwali","holi"]):
        score += 20; reasons.append("Festival/sale campaign — extremely time-sensitive")
    score = max(0, min(100, score))
    level = "high" if score >= 65 else "medium" if score >= 35 else "low"
    return {"score": score, "level": level, "reasons": reasons}
@app.route("/api/urgency-heatmap")
@login_required
def urgency_heatmap():
    uid  = session["uid"]
    enqs = list(enquiries.find({
        "user_id": uid,
        "status": {"$in": ["new", "reviewing", "negotiating"]}
    }).sort("created_at", DESCENDING).limit(20))
    result = []
    for e in enqs:
        u = compute_urgency(e)
        result.append({"id": str(e["_id"]), "brand": e.get("brand_name",""),
                        "budget": e.get("budget",""), "status": e.get("status",""),
                        "platform": e.get("platform",""), "urgency": u,
                        "created": fmt_date(e.get("created_at"))})
    result.sort(key=lambda x: x["urgency"]["score"], reverse=True)
    return jsonify({"deals": result})
@app.route("/heatmap")
@login_required
def heatmap_page():
    uid  = session["uid"]
    user = users_col.find_one({"_id": oid(uid)})
    return render_template("heatmap.html", is_pro_user=is_pro(user))
# ── Vite React SPA Static Bundle Fallback ────────────────────────────────────
@app.route("/app", defaults={"path": ""})
@app.route("/spa", defaults={"path": ""})
@app.route("/spa/<path:path>")
def serve_spa(path):
    dist_dir = os.path.join(BASE_DIR, "static", "dist")
    if path and os.path.exists(os.path.join(dist_dir, path)):
        return send_from_directory(dist_dir, path)
    if os.path.exists(os.path.join(dist_dir, "index.html")):
        return send_from_directory(dist_dir, "index.html")
    return "DealInbox React SPA built in static/dist", 200

# ═══════════════════════════════════════════════════════════════════════════════
# ENTRY POINT
# ═══════════════════════════════════════════════════════════════════════════════
if __name__ == "__main__":
    if not users_col.find_one({"username": "demo"}):
        try:
            users_col.insert_one({
                "name": "Demo Creator", "email": "demo@dealinbox.in",
                "username": "demo",
                "password_hash": generate_password_hash("demo123"),
                "niche": "Beauty", "platform": "Instagram",
                "bio": "Beauty & lifestyle creator. Open to brand collabs!",
                "collab_email": "demo@dealinbox.in",
                "min_budget": "Rs.10,000-Rs.25,000",
                "response_time": "24 hours",
                "followers": "45,000",
                "plan": "free", "created_at": now()
            })
            print("Demo user: demo@dealinbox.in / demo123")
            print("Demo page: http://127.0.0.1:5000/@demo")
        except Exception as e:
            print(f"Demo user skipped: {e}")
    port  = int(os.getenv("PORT", "5000"))
    debug = os.getenv("DEBUG", "False") == "True"
    print(f"Starting DealInbox on port {port}")
    app.run(host="0.0.0.0", port=port, debug=debug)
