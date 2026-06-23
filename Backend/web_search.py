"""
OwnGPT Web Search Module - Privacy-Focused Web Scraping

Safety Design Principles:
1. User must explicitly approve each URL before scraping
2. Respects robots.txt (checked before scraping)
3. No background crawling - only on-demand
4. Clean text extraction (no scripts, ads, tracking)
5. All requests are user-initiated
6. Rate-limited to prevent abuse
"""

import re
import asyncio
import logging
from typing import List, Optional, Dict, Any
from urllib.parse import urlparse, urljoin
from dataclasses import dataclass
from datetime import datetime, timedelta

import httpx
from bs4 import BeautifulSoup

logger = logging.getLogger("OwnGPT.WebSearch")

# =============================================================================
# CONFIGURATION
# =============================================================================

USER_AGENT = "OwnGPT/1.0 (Local AI Assistant; Privacy-Focused)"
REQUEST_TIMEOUT = 15.0
MAX_CONTENT_LENGTH = 500_000  # 500KB max per page
MAX_URLS_PER_REQUEST = 5
RATE_LIMIT_SECONDS = 2  # Minimum seconds between requests to same domain

# Cache for robots.txt (domain -> (allowed_paths, disallowed_paths, timestamp))
_robots_cache: Dict[str, tuple] = {}
_last_request_time: Dict[str, datetime] = {}

# =============================================================================
# DATA MODELS
# =============================================================================

@dataclass
class SearchResult:
    """Represents a DuckDuckGo search result."""
    title: str
    url: str
    snippet: str

@dataclass
class ScrapedContent:
    """Represents scraped and cleaned web content."""
    url: str
    title: str
    content: str
    word_count: int
    scraped_at: datetime
    robots_allowed: bool
    error: Optional[str] = None

# =============================================================================
# ROBOTS.TXT HANDLING
# =============================================================================

async def check_robots_txt(url: str, client: httpx.AsyncClient) -> bool:
    """
    Check if scraping is allowed by robots.txt.
    Returns True if allowed, False if disallowed.
    """
    parsed = urlparse(url)
    domain = f"{parsed.scheme}://{parsed.netloc}"
    path = parsed.path or "/"
    
    # Check cache (valid for 1 hour)
    if domain in _robots_cache:
        allowed, disallowed, timestamp = _robots_cache[domain]
        if datetime.now() - timestamp < timedelta(hours=1):
            # Check disallowed paths
            for pattern in disallowed:
                if path.startswith(pattern):
                    logger.info(f"robots.txt disallows: {url}")
                    return False
            return True
    
    # Fetch robots.txt
    try:
        robots_url = f"{domain}/robots.txt"
        response = await client.get(robots_url, timeout=5.0)
        
        if response.status_code == 200:
            allowed_paths = []
            disallowed_paths = []
            
            # Parse robots.txt (simplified parser)
            current_ua = None
            for line in response.text.split('\n'):
                line = line.strip().lower()
                
                if line.startswith('user-agent:'):
                    ua = line.split(':', 1)[1].strip()
                    current_ua = ua
                elif current_ua in ('*', 'owngpt') and line.startswith('disallow:'):
                    path_pattern = line.split(':', 1)[1].strip()
                    if path_pattern:
                        disallowed_paths.append(path_pattern)
                elif current_ua in ('*', 'owngpt') and line.startswith('allow:'):
                    path_pattern = line.split(':', 1)[1].strip()
                    if path_pattern:
                        allowed_paths.append(path_pattern)
            
            _robots_cache[domain] = (allowed_paths, disallowed_paths, datetime.now())
            
            # Check if path is disallowed
            for pattern in disallowed_paths:
                if path.startswith(pattern):
                    logger.info(f"robots.txt disallows: {url}")
                    return False
        else:
            # No robots.txt = everything allowed
            _robots_cache[domain] = ([], [], datetime.now())
            
    except Exception as e:
        logger.warning(f"Could not fetch robots.txt for {domain}: {e}")
        # If we can't fetch robots.txt, assume allowed but log warning
        _robots_cache[domain] = ([], [], datetime.now())
    
    return True

# =============================================================================
# RATE LIMITING
# =============================================================================

async def rate_limit_domain(url: str):
    """Ensure we don't hit the same domain too frequently."""
    domain = urlparse(url).netloc
    
    if domain in _last_request_time:
        elapsed = (datetime.now() - _last_request_time[domain]).total_seconds()
        if elapsed < RATE_LIMIT_SECONDS:
            await asyncio.sleep(RATE_LIMIT_SECONDS - elapsed)
    
    _last_request_time[domain] = datetime.now()

# =============================================================================
# DUCKDUCKGO SEARCH
# =============================================================================

async def search_duckduckgo(
    query: str,
    max_results: int = 5
) -> List[SearchResult]:
    """
    Search DuckDuckGo using HTML scraping (no API required).
    
    This uses DuckDuckGo's HTML version which doesn't require an API key
    and respects user privacy.
    """
    results = []
    
    async with httpx.AsyncClient(
        headers={"User-Agent": USER_AGENT},
        follow_redirects=True
    ) as client:
        try:
            # Use DuckDuckGo HTML search
            search_url = "https://html.duckduckgo.com/html/"
            response = await client.post(
                search_url,
                data={"q": query, "b": ""},
                timeout=REQUEST_TIMEOUT
            )
            
            if response.status_code != 200:
                logger.error(f"DuckDuckGo search failed: {response.status_code}")
                return results
            
            soup = BeautifulSoup(response.text, 'html.parser')
            
            # Parse search results
            for result_div in soup.select('.result'):
                # Get title and URL
                title_elem = result_div.select_one('.result__title a')
                snippet_elem = result_div.select_one('.result__snippet')
                
                if not title_elem:
                    continue
                
                # Extract URL from DuckDuckGo redirect
                href = title_elem.get('href', '')
                
                # DuckDuckGo wraps URLs, extract actual URL
                if 'uddg=' in href:
                    import urllib.parse
                    parsed = urllib.parse.parse_qs(urllib.parse.urlparse(href).query)
                    if 'uddg' in parsed:
                        href = parsed['uddg'][0]
                
                # Skip non-http URLs
                if not href.startswith('http'):
                    continue
                
                results.append(SearchResult(
                    title=title_elem.get_text(strip=True),
                    url=href,
                    snippet=snippet_elem.get_text(strip=True) if snippet_elem else ""
                ))
                
                if len(results) >= max_results:
                    break
                    
        except Exception as e:
            logger.error(f"DuckDuckGo search error: {e}")
    
    return results

# =============================================================================
# WEB SCRAPING
# =============================================================================

def clean_html_content(html: str) -> tuple[str, str]:
    """
    Extract clean text content from HTML.
    Returns (title, clean_content).
    """
    soup = BeautifulSoup(html, 'html.parser')
    
    # Extract title
    title = ""
    title_tag = soup.find('title')
    if title_tag:
        title = title_tag.get_text(strip=True)
    
    # Remove unwanted elements
    for tag in soup.select(
        'script, style, nav, header, footer, aside, '
        'iframe, noscript, .ad, .ads, .advertisement, '
        '.sidebar, .menu, .navigation, .cookie, .popup, '
        '[role="banner"], [role="navigation"], [role="complementary"]'
    ):
        tag.decompose()
    
    # Get main content (prefer article/main tags)
    main_content = soup.find('article') or soup.find('main') or soup.find('body')
    
    if not main_content:
        return title, ""
    
    # Extract text with proper spacing
    text_parts = []
    for element in main_content.find_all(['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'li']):
        text = element.get_text(strip=True)
        if text and len(text) > 20:  # Skip very short fragments
            if element.name.startswith('h'):
                text_parts.append(f"\n## {text}\n")
            elif element.name == 'li':
                text_parts.append(f"• {text}")
            else:
                text_parts.append(text)
    
    content = '\n\n'.join(text_parts)
    
    # Clean up excessive whitespace
    content = re.sub(r'\n{3,}', '\n\n', content)
    content = re.sub(r' {2,}', ' ', content)
    
    return title, content.strip()

async def scrape_url(
    url: str,
    check_robots: bool = True
) -> ScrapedContent:
    """
    Scrape a single URL and return cleaned content.
    
    Safety features:
    - Checks robots.txt before scraping
    - Rate limits requests
    - Limits content size
    - Only extracts text (no tracking/scripts)
    """
    async with httpx.AsyncClient(
        headers={"User-Agent": USER_AGENT},
        follow_redirects=True
    ) as client:
        try:
            # Check robots.txt
            if check_robots:
                robots_allowed = await check_robots_txt(url, client)
                if not robots_allowed:
                    return ScrapedContent(
                        url=url,
                        title="",
                        content="",
                        word_count=0,
                        scraped_at=datetime.now(),
                        robots_allowed=False,
                        error="Scraping disallowed by robots.txt"
                    )
            
            # Rate limit
            await rate_limit_domain(url)
            
            # Fetch page
            response = await client.get(url, timeout=REQUEST_TIMEOUT)
            
            if response.status_code != 200:
                return ScrapedContent(
                    url=url,
                    title="",
                    content="",
                    word_count=0,
                    scraped_at=datetime.now(),
                    robots_allowed=True,
                    error=f"HTTP {response.status_code}"
                )
            
            # Check content type
            content_type = response.headers.get('content-type', '')
            if 'text/html' not in content_type.lower():
                return ScrapedContent(
                    url=url,
                    title="",
                    content="",
                    word_count=0,
                    scraped_at=datetime.now(),
                    robots_allowed=True,
                    error=f"Not HTML content: {content_type}"
                )
            
            # Check content length
            if len(response.content) > MAX_CONTENT_LENGTH:
                return ScrapedContent(
                    url=url,
                    title="",
                    content="",
                    word_count=0,
                    scraped_at=datetime.now(),
                    robots_allowed=True,
                    error="Content too large"
                )
            
            # Extract clean content
            title, content = clean_html_content(response.text)
            word_count = len(content.split())
            
            logger.info(f"Scraped {url}: {word_count} words")
            
            return ScrapedContent(
                url=url,
                title=title,
                content=content,
                word_count=word_count,
                scraped_at=datetime.now(),
                robots_allowed=True
            )
            
        except httpx.TimeoutException:
            return ScrapedContent(
                url=url,
                title="",
                content="",
                word_count=0,
                scraped_at=datetime.now(),
                robots_allowed=True,
                error="Request timeout"
            )
        except Exception as e:
            logger.error(f"Scraping error for {url}: {e}")
            return ScrapedContent(
                url=url,
                title="",
                content="",
                word_count=0,
                scraped_at=datetime.now(),
                robots_allowed=True,
                error=str(e)
            )

async def scrape_multiple_urls(
    urls: List[str],
    check_robots: bool = True
) -> List[ScrapedContent]:
    """
    Scrape multiple URLs with rate limiting.
    Processes sequentially to respect rate limits.
    """
    # Limit number of URLs
    urls = urls[:MAX_URLS_PER_REQUEST]
    
    results = []
    for url in urls:
        result = await scrape_url(url, check_robots)
        results.append(result)
    
    return results

# =============================================================================
# RAG CONTEXT BUILDING
# =============================================================================

def build_rag_context(
    scraped_contents: List[ScrapedContent],
    max_tokens: int = 4000
) -> tuple[str, List[dict]]:
    """
    Build RAG context from scraped content.
    
    Returns:
        - context: Formatted context string for LLM
        - sources: List of source metadata
    """
    context_parts = []
    sources = []
    total_chars = 0
    char_limit = max_tokens * 4  # Rough token to char estimate
    
    for content in scraped_contents:
        if content.error or not content.content:
            continue
        
        # Calculate how much space we have left
        remaining_chars = char_limit - total_chars
        if remaining_chars <= 0:
            break
        
        # Truncate content if needed
        text = content.content
        if len(text) > remaining_chars:
            text = text[:remaining_chars] + "... [truncated]"
        
        # Add to context
        context_parts.append(
            f"[SOURCE: {content.title or content.url}]\n"
            f"URL: {content.url}\n"
            f"{text}\n"
            f"[END SOURCE]"
        )
        
        sources.append({
            "url": content.url,
            "title": content.title,
            "word_count": content.word_count,
            "scraped_at": content.scraped_at.isoformat()
        })
        
        total_chars += len(text)
    
    context = "\n\n".join(context_parts)
    return context, sources

def build_web_search_prompt(
    user_query: str,
    web_context: str
) -> str:
    """
    Build a prompt that clearly labels web content.
    
    This prevents hallucination by:
    1. Clearly marking web sources
    2. Instructing model to cite sources
    3. Asking model to distinguish own knowledge from web data
    """
    return f"""You have been provided with web search results to help answer the user's question.

WEB SEARCH RESULTS:
{web_context}

IMPORTANT INSTRUCTIONS:
1. Use the web search results above to answer the question
2. ALWAYS cite your sources using [Source: URL] format
3. If information comes from the web, prefix it with "According to web search:"
4. If the web results don't contain relevant information, say so
5. Do NOT make up or hallucinate information not in the sources
6. Distinguish between information from web sources and your general knowledge

USER QUESTION: {user_query}

Please provide a helpful response using the web search results above:"""
