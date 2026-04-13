from typing import Optional, List
import base64, os
from pathlib import Path
from PIL import Image
from openai import AsyncOpenAI
from app.core.config import settings


async def get_client(api_key: Optional[str] = None) -> AsyncOpenAI:
    key = api_key or settings.OPENAI_API_KEY or ""
    return AsyncOpenAI(api_key=key)


HASHTAG_PLATFORMS = {
    "instagram": 10,
    "twitter": 5,
    "linkedin": 5,
    "facebook": 5,
    "tiktok": 10,
}


async def generate_image(
    prompt: str,
    api_key: Optional[str] = None,
    style: str = "vivid",
    size: str = "1024x1024",
) -> str:
    """Generate an image using DALL-E 3, download it to avoid 1-hour expiry, and return internal URL."""
    client = await get_client(api_key)
    response = await client.images.generate(
        model="dall-e-3",
        prompt=prompt,
        n=1,
        size=size,
        style=style,
        quality="hd",
    )
    raw_url = response.data[0].url
    
    # DALL-E Azure URLs expire after 1 hour. We must download it locally.
    try:
        import os
        import uuid
        import httpx
        from app.core.config import settings
        
        upload_dir = os.path.join(settings.UPLOAD_DIR, "dalle")
        os.makedirs(upload_dir, exist_ok=True)
        filename = f"{uuid.uuid4().hex}.png"
        filepath = os.path.join(upload_dir, filename)
        
        async with httpx.AsyncClient() as http_client:
            img_resp = await http_client.get(raw_url)
            img_resp.raise_for_status()
            with open(filepath, "wb") as f:
                f.write(img_resp.content)
                
        return f"/uploads/dalle/{filename}"
    except Exception as e:
        print(f"Warning: Failed to download DALL-E image locally: {e}")
        return raw_url  # Fallback to the temporary URL


async def generate_caption(
    topic: str,
    snippet: Optional[str] = None,
    platform: str = "instagram",
    api_key: Optional[str] = None,
) -> str:
    """Generate a social media caption with trending hashtags."""
    client = await get_client(api_key)
    num_hashtags = HASHTAG_PLATFORMS.get(platform, 8)
    context = f"News: {snippet}" if snippet else ""
    prompt = (
        f"You are a viral social media copywriter. Write an engaging {platform} caption "
        f"about: '{topic}'. {context}\n\n"
        f"Requirements:\n"
        f"- Minimum 5 lines of engaging content\n"
        f"- Include {num_hashtags}+ trending, relevant hashtags on the last line\n"
        f"- Tone: dynamic, conversational, and inspiring\n"
        f"- Include a call to action\n"
        f"- Emojis are welcome\n\n"
        f"Write only the caption, no extra commentary."
    )
    response = await client.chat.completions.create(
        model="gpt-4o",
        messages=[{"role": "user", "content": prompt}],
        max_tokens=500,
    )
    return response.choices[0].message.content.strip()


async def analyze_media_for_caption(
    media_urls: List[str],
    platform: str = "instagram",
    api_key: Optional[str] = None,
) -> List[dict]:
    """Use GPT-4o Vision to analyze media and generate captions for each requested platform."""
    client = await get_client(api_key)
    captions = []
    
    platforms = [p.strip().lower() for p in platform.split(",") if p.strip()]
    if not platforms:
        platforms = ["instagram"]

    for url in media_urls[:10]:
        for plat in platforms:
            num_hashtags = HASHTAG_PLATFORMS.get(plat, 10)
            prompt_text = (
                f"Analyze this image/media and write an engaging {plat} caption.\n"
                f"Requirements:\n"
                f"- 5 lines of captivating content describing and building on the visual\n"
                f"- {num_hashtags}+ trending, relevant hashtags\n"
                f"- Call to action included\n"
                f"- Use emojis naturally\n"
                f"Write only the caption."
            )
            try:
                response = await client.chat.completions.create(
                    model="gpt-4o",
                    messages=[
                        {
                            "role": "user",
                            "content": [
                                {"type": "image_url", "image_url": {"url": url}},
                                {"type": "text", "text": prompt_text},
                            ],
                        }
                    ],
                    max_tokens=500,
                )
                captions.append({
                    "url": url,
                    "platform": plat,
                    "caption": response.choices[0].message.content.strip()
                })
            except Exception as e:
                captions.append({
                    "url": url,
                    "platform": plat,
                    "caption": f"Error generating caption: {str(e)}"
                })

    return captions


async def composite_logo_onto_image(image_relative_path: str, logo_relative_path: str):
    """
    Physically overlay a logo onto a generated DALL-E image for pixel-perfect branding.
    """
    try:
        # Full paths on disk
        img_path = os.path.join(settings.UPLOAD_DIR, image_relative_path.replace("/uploads/", "", 1).lstrip("/"))
        logo_path = os.path.join(settings.UPLOAD_DIR, logo_relative_path.replace("/uploads/", "", 1).lstrip("/"))
        
        if not os.path.exists(img_path) or not os.path.exists(logo_path):
            return

        with Image.open(img_path) as main_img:
            with Image.open(logo_path) as logo_img:
                # 1. Prepare logo: resize to ~15% of width, maintain aspect ratio
                main_w, main_h = main_img.size
                logo_w, logo_h = logo_img.size
                
                scale = (main_w * 0.15) / logo_w
                new_logo_w = int(logo_w * scale)
                new_logo_h = int(logo_h * scale)
                
                logo_img = logo_img.convert("RGBA").resize((new_logo_w, new_logo_h), Image.Resampling.LANCZOS)
                
                # 2. Paste in bottom-right corner with margin
                margin = int(main_w * 0.04)
                pos = (main_w - new_logo_w - margin, main_h - new_logo_h - margin)
                
                # Use alpha channel if present
                main_img.paste(logo_img, pos, logo_img)
                main_img.save(img_path, "PNG")
    except Exception as e:
        print(f"Warning: Logo composition failed: {e}")


async def studio_agent_generate(
    prompt: str,
    logo_urls: Optional[List[str]] = None,
    style: str = "modern",
    api_key: Optional[str] = None,
) -> dict:
    """
    Agentic design: first GPT-4o Vision analyzes uploaded logos, 
    then GPT-4o crafts an optimized DALL-E prompt,
    then DALL-E generates the final image,
    and finally Pillar overlays the logo for precision.
    """
    client = await get_client(api_key)

    logo_analysis = ""
    valid_logo_paths = []
    
    if logo_urls:
        analyzed_logos = []
        for url in logo_urls:
            # Resolve URL to local path
            clean_url = url
            if "://" in url:
                clean_url = "/" + url.split("/", 3)[-1]
            
            if clean_url.startswith("/uploads/"):
                rel_path = clean_url.replace("/uploads/", "", 1).lstrip("/")
                file_path = os.path.join(settings.UPLOAD_DIR, rel_path)
                
                if os.path.exists(file_path):
                    valid_logo_paths.append(clean_url)
                    with open(file_path, "rb") as image_file:
                        b64_data = base64.b64encode(image_file.read()).decode("utf-8")
                        analyzed_logos.append(f"data:image/png;base64,{b64_data}")

        if analyzed_logos:
            vision_prompt = (
                "Identify and describe the logos and branding elements in these images. "
                "Specify key colors, symbols, text, and overall style. "
                "Keep it concise. Format: 'Logo 1: [desc], Logo 2: [desc]'"
            )
            try:
                vision_resp = await client.chat.completions.create(
                    model="gpt-4o",
                    messages=[{
                        "role": "user",
                        "content": [
                            {"type": "text", "text": vision_prompt},
                            *[{"type": "image_url", "image_url": {"url": l}} for l in analyzed_logos]
                        ]
                    }],
                    max_tokens=300
                )
                logo_analysis = f"\n\nAnalyzed Brand Visuals:\n{vision_resp.choices[0].message.content.strip()}"
            except Exception as e:
                print(f"Warning: Vision analysis failed: {e}")
                logo_analysis = f"\n\nProceeding without deep visual analysis (User logo count: {len(logo_urls)})"

    agent_prompt = (
        f"You are a professional Creative Director. Your goal is to design a high-converting social media visual.\n"
        f"User Request: '{prompt}'\n"
        f"Style: {style}\n"
        f"{logo_analysis}\n\n"
        f"Instructions:\n"
        f"1. Create a detailed DALL-E generation prompt.\n"
        f"2. Explicitly include instructions to integrate the branding elements described above into the scene.\n"
        f"3. Ensure the prompt describes the visual style accurately.\n\n"
        f"Output ONLY the optimized DALL-E prompt (3-5 sentences, vivid imagery, professional quality)."
    )

    agent_response = await client.chat.completions.create(
        model="gpt-4o",
        messages=[{"role": "user", "content": agent_prompt}],
        max_tokens=400,
    )
    dalle_prompt = agent_response.choices[0].message.content.strip()

    # Generate and save locally
    image_url = await generate_image(dalle_prompt, api_key=api_key)

    # Final Polish: Composition (if a logo was found)
    if valid_logo_paths and image_url.startswith("/uploads/"):
        await composite_logo_onto_image(image_url, valid_logo_paths[0])

    return {
        "dalle_prompt": dalle_prompt,
        "image_url": image_url,
    }


async def ai_optimal_schedule(caption: Optional[str], platform: str = "instagram", api_key: Optional[str] = None) -> str:
    """Ask GPT for the best UTC posting time based on content and platform."""
    from datetime import datetime, timezone, timedelta
    client = await get_client(api_key)
    now_utc = datetime.now(timezone.utc)
    tomorrow = now_utc + timedelta(days=1)
    tomorrow_str = tomorrow.strftime("%Y-%m-%d")
    prompt = (
        f"Today's UTC date is {now_utc.strftime('%Y-%m-%d %H:%M')}. "
        f"Based on social media analytics best practices, what is the single best UTC time "
        f"to post this content on {platform} TOMORROW ({tomorrow_str})?\n"
        f"Content preview: {(caption or 'general engaging post')[:200]}\n\n"
        f"Reply with ONLY a UTC datetime in ISO 8601 format (e.g. {tomorrow_str}T14:00:00Z). "
        f"The date MUST be {tomorrow_str}. No explanation, just the datetime string."
    )
    response = await client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[{"role": "user", "content": prompt}],
        max_tokens=50,
    )
    return response.choices[0].message.content.strip()
