# AI-Driven Multi-Agent Social Media SaaS

## 🚀 Quick Start

### 1. Start the Database
```bash
docker-compose up -d
```
> Starts PostgreSQL on port 5432 and pgAdmin on http://localhost:5050

### 2. Start the Backend
```bash
cd backend

# First time: copy env and configure your keys
copy .env.example .env
# Edit .env and set DATABASE_URL, SECRET_KEY, FERNET_KEY

# Run
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

**Backend runs at:** http://localhost:8000  
**API Docs:** http://localhost:8000/docs

### 3. Start the Frontend
```bash
cd frontend
npm run dev
```
**Frontend runs at:** http://localhost:3000

---

## 🔑 First-time Setup

1. Go to **http://localhost:3000/signup** and create your account
2. Navigate to **Settings → API Vault**
3. Add your API keys:
   - **OpenAI** — For image generation and captions
   - **Buffer** — For social media publishing
   - **Tavily / NewsAPI / SerpAPI** — For news fetching

---

## 📦 Architecture

```
final social media/
├── docker-compose.yml      # PostgreSQL + pgAdmin
├── backend/                # FastAPI Python backend
│   ├── app/
│   │   ├── main.py         # Entry point + APScheduler
│   │   ├── core/           # Config, auth, JWT, encryption
│   │   ├── db/             # SQLAlchemy async session
│   │   ├── models/         # User, Draft, NewsResult, APIKey, PublishLog
│   │   ├── schemas/        # Pydantic request/response models
│   │   ├── routers/        # auth, news, content, caption, studio, drafts, settings
│   │   └── services/       # news_service, openai_service, buffer_service, scheduler_service
│   └── requirements.txt
└── frontend/               # Next.js 14 + TypeScript + Tailwind
    ├── app/
    │   ├── (dashboard)/    # All protected module pages
    │   │   ├── dashboard/  # Overview
    │   │   ├── news/       # Module 1: News Radar
    │   │   ├── content/    # Module 2: AI Content Factory
    │   │   ├── caption/    # Module 3: Caption Master
    │   │   ├── studio/     # Module 4: Design Studio
    │   │   ├── drafts/     # Module 5: Drafts & Scheduling
    │   │   └── settings/   # Module 6: API Vault
    │   ├── login/
    │   └── signup/
    ├── components/
    └── lib/                # API client, auth context
```

## 🎨 Design
- **Theme:** Earthy Clay palette with Glassmorphism
- **Colors:** Deep clay dark (`#1a1714`), warm gold (`#c8a97e`), terracotta (`#c47a5a`)
- **Typography:** Inter (Google Fonts)
- **Effects:** Backdrop blur, glass cards, gold glow shadows, smooth micro-animations

## ⚙️ Technical Features
- **JWT Auth** with 7-day tokens, auto-refresh
- **Fernet encryption** for all API keys stored in DB
- **APScheduler** polls every 60s for due scheduled posts
- **UTC scheduling** — frontend sends local time converted to UTC
- **Multi-API news** — Tavily + NewsAPI + SerpAPI with deduplication
- **GPT-4o Vision** — analyzes uploaded images for captions
- **DALL-E 3 HD** — image generation for posts

