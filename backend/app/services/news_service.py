import httpx
from typing import Optional, List, Dict
from openai import AsyncOpenAI
from app.core.config import settings


async def get_openai_client(api_key: Optional[str] = None) -> AsyncOpenAI:
    key = api_key or settings.OPENAI_API_KEY or ""
    return AsyncOpenAI(api_key=key)


async def fetch_tavily(topic: str, num_results: int, api_key: str) -> List[Dict]:
    """Fetch news via Tavily Search API."""
    url = "https://api.tavily.com/search"
    payload = {
        "api_key": api_key,
        "query": topic,
        "search_depth": "advanced",
        "include_answer": False,
        "include_images": False,
        "max_results": num_results,
        "topic": "news",
    }
    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.post(url, json=payload)
        resp.raise_for_status()
        data = resp.json()
        articles = []
        for r in data.get("results", []):
            articles.append({
                "title": r.get("title", ""),
                "url": r.get("url", ""),
                "source": r.get("source", ""),
                "published_at": r.get("published_date", ""),
                "snippet": r.get("content", "")[:300],
            })
        return articles


async def fetch_newsapi(topic: str, num_results: int, api_key: str) -> List[Dict]:
    """Fetch news via NewsAPI."""
    url = "https://newsapi.org/v2/everything"
    params = {
        "q": topic,
        "apiKey": api_key,
        "pageSize": num_results,
        "sortBy": "publishedAt",
        "language": "en",
    }
    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.get(url, params=params)
        resp.raise_for_status()
        data = resp.json()
        articles = []
        for a in data.get("articles", []):
            articles.append({
                "title": a.get("title", ""),
                "url": a.get("url", ""),
                "source": a.get("source", {}).get("name", ""),
                "published_at": a.get("publishedAt", ""),
                "snippet": (a.get("description", "") or "")[:300],
            })
        return articles


async def fetch_serp(topic: str, num_results: int, api_key: str) -> List[Dict]:
    """Fetch news via SerpAPI Google News."""
    url = "https://serpapi.com/search"
    params = {
        "engine": "google_news",
        "q": topic,
        "api_key": api_key,
        "num": num_results,
    }
    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.get(url, params=params)
        resp.raise_for_status()
        data = resp.json()
        articles = []
        for r in data.get("news_results", []):
            articles.append({
                "title": r.get("title", ""),
                "url": r.get("link", ""),
                "source": r.get("source", {}).get("name", "") if isinstance(r.get("source"), dict) else r.get("source", ""),
                "published_at": r.get("date", ""),
                "snippet": r.get("snippet", "")[:300],
            })
        return articles


async def summarize_articles(articles: List[Dict], topic: str, openai_key: Optional[str] = None) -> str:
    """Use GPT to summarize a list of news articles."""
    client = await get_openai_client(openai_key)
    snippets = "\n".join(
        [f"- {a['title']}: {a['snippet']}" for a in articles[:5]]
    )
    prompt = (
        f"You are a concise news analyst. Summarize the following news articles about '{topic}' "
        f"in 3-5 sentences, highlighting key trends and insights:\n\n{snippets}"
    )
    response = await client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[{"role": "user", "content": prompt}],
        max_tokens=300,
    )
    return response.choices[0].message.content.strip()


async def fetch_news(
    topic: str,
    num_results: int,
    tavily_key: Optional[str] = None,
    newsapi_key: Optional[str] = None,
    serp_key: Optional[str] = None,
    openai_key: Optional[str] = None,
) -> Dict:
    """Aggregate news from available APIs, deduplicate, and summarize."""
    articles = []
    errors = []

    if tavily_key:
        try:
            results = await fetch_tavily(topic, num_results, tavily_key)
            articles.extend(results)
        except Exception as e:
            errors.append(f"Tavily: {str(e)}")

    if newsapi_key and len(articles) < num_results:
        try:
            results = await fetch_newsapi(topic, num_results, newsapi_key)
            articles.extend(results)
        except Exception as e:
            errors.append(f"NewsAPI: {str(e)}")

    if serp_key and len(articles) < num_results:
        try:
            results = await fetch_serp(topic, num_results, serp_key)
            articles.extend(results)
        except Exception as e:
            errors.append(f"SERP: {str(e)}")

    # Deduplicate by URL
    seen = set()
    unique_articles = []
    for a in articles:
        if a["url"] not in seen:
            seen.add(a["url"])
            unique_articles.append(a)

    unique_articles = unique_articles[:num_results]

    summary = ""
    if unique_articles and openai_key:
        try:
            summary = await summarize_articles(unique_articles, topic, openai_key)
        except Exception as e:
            errors.append(f"Summary: {str(e)}")

    return {"articles": unique_articles, "summary": summary, "errors": errors}
