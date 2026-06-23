# OwnGPT Web Search & RAG Integration

## How Web Scraping is Safely Integrated

### Security Model: User-Approved Only

```
┌─────────────────────────────────────────────────────────────────┐
│                    WEB SEARCH USER FLOW                         │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  1. USER INITIATES                                              │
│     └─ Clicks "Search Web" button in chat                       │
│     └─ Enters search query                                      │
│                                                                 │
│  2. SEARCH (No scraping yet)                                    │
│     └─ DuckDuckGo HTML search                                   │
│     └─ Returns titles, URLs, snippets                           │
│     └─ No content fetched                                       │
│                                                                 │
│  3. USER REVIEWS & APPROVES                                     │
│     └─ See all search results                                   │
│     └─ Select specific URLs (max 5)                             │
│     └─ Explicit "Approve & Fetch" action                        │
│                                                                 │
│  4. SCRAPE (Only approved URLs)                                 │
│     └─ Check robots.txt first                                   │
│     └─ Rate-limited (2s between same domain)                    │
│     └─ Extract clean text only                                  │
│     └─ Max 500KB per page                                       │
│                                                                 │
│  5. RAG INJECTION                                               │
│     └─ Content labeled as [SOURCE: ...]                         │
│     └─ Model instructed to cite sources                         │
│     └─ Clear distinction: web vs. own knowledge                 │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Why This is Safe

| Concern | Mitigation |
|---------|------------|
| **Unwanted scraping** | User must explicitly approve each URL |
| **Privacy** | DuckDuckGo (no tracking), no Google APIs |
| **robots.txt** | Checked before every scrape |
| **Rate abuse** | 2-second delay between same-domain requests |
| **Large files** | 500KB max per page |
| **Malicious content** | Only text extracted, no scripts/iframes |
| **Background crawling** | Impossible - only on-demand, user-initiated |

### Code Safety Features

```python
# 1. User approval required
class WebScrapeRequest(BaseModel):
    urls: List[str]
    user_approved: bool = Field(...)  # MUST be True
    
# 2. robots.txt check
async def check_robots_txt(url: str, client: httpx.AsyncClient) -> bool:
    # Returns False if disallowed

# 3. Rate limiting
async def rate_limit_domain(url: str):
    # Ensures 2s between same-domain requests

# 4. Content cleaning
def clean_html_content(html: str) -> tuple[str, str]:
    # Removes scripts, ads, tracking, navigation
```

---

## RAG Pipeline Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                     RAG PIPELINE                             │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  SCRAPED CONTENT                                             │
│  ┌────────────────────────────────────────────────────────┐  │
│  │ [SOURCE: Example Article]                              │  │
│  │ URL: https://example.com/article                       │  │
│  │ <extracted clean text...>                              │  │
│  │ [END SOURCE]                                           │  │
│  │                                                        │  │
│  │ [SOURCE: Another Source]                               │  │
│  │ URL: https://another.com/page                          │  │
│  │ <extracted clean text...>                              │  │
│  │ [END SOURCE]                                           │  │
│  └────────────────────────────────────────────────────────┘  │
│                          │                                   │
│                          ▼                                   │
│  LLM PROMPT STRUCTURE                                        │
│  ┌────────────────────────────────────────────────────────┐  │
│  │ You have been provided with web search results...      │  │
│  │                                                        │  │
│  │ WEB SEARCH RESULTS:                                    │  │
│  │ [Scraped content from above]                           │  │
│  │                                                        │  │
│  │ IMPORTANT INSTRUCTIONS:                                │  │
│  │ 1. Use the web search results above                    │  │
│  │ 2. ALWAYS cite sources using [Source: URL]             │  │
│  │ 3. Prefix web info with "According to web search:"     │  │
│  │ 4. Say if info isn't in sources                        │  │
│  │ 5. Do NOT hallucinate                                  │  │
│  │ 6. Distinguish web sources from own knowledge          │  │
│  │                                                        │  │
│  │ USER QUESTION: <user's original question>              │  │
│  └────────────────────────────────────────────────────────┘  │
│                          │                                   │
│                          ▼                                   │
│  MODEL OUTPUT                                                │
│  ┌────────────────────────────────────────────────────────┐  │
│  │ According to web search:                               │  │
│  │ <information from sources>                             │  │
│  │ [Source: https://example.com/article]                  │  │
│  │                                                        │  │
│  │ This information indicates that...                     │  │
│  └────────────────────────────────────────────────────────┘  │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

### Anti-Hallucination Measures

1. **Clear source labeling**: Content wrapped in `[SOURCE: ...]` tags
2. **Explicit instructions**: Model told to cite and distinguish
3. **Prefix convention**: "According to web search:" for web data
4. **Admission guidance**: Model instructed to admit when info not available

---

## Image Support (RTX 3060)

### Recommended Models for 12GB VRAM

| Model | VRAM | Quality | Speed | Install Command |
|-------|------|---------|-------|-----------------|
| **LLaVA 7B** | ~5GB | Good | Fast | `ollama pull llava:7b` |
| **LLaVA 13B** | ~8GB | Better | Medium | `ollama pull llava:13b` |
| **Moondream** | ~2GB | Basic | Very Fast | `ollama pull moondream` |
| **BakLLaVA** | ~5GB | Good | Fast | `ollama pull bakllava` |

### How It Works

```
┌─────────────────────────────────────────────────────────────┐
│                  IMAGE ANALYSIS FLOW                        │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  1. User uploads image                                      │
│     └─ Supported: PNG, JPG, JPEG, GIF, WebP                 │
│     └─ Max size: 50MB                                       │
│                                                             │
│  2. Image preprocessing                                     │
│     └─ Resize if > 1024px (preserve aspect)                 │
│     └─ Convert to base64                                    │
│                                                             │
│  3. Model detection                                         │
│     └─ Check for: llava, bakllava, moondream                │
│     └─ If found → analyze image                             │
│     └─ If not → graceful fallback                           │
│                                                             │
│  4a. WITH multimodal model:                                 │
│      └─ Send image + prompt to model                        │
│      └─ Return detailed analysis                            │
│                                                             │
│  4b. WITHOUT multimodal model (fallback):                   │
│      └─ Store image locally                                 │
│      └─ Return metadata (size, format)                      │
│      └─ Suggest: "ollama pull llava"                        │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Fallback Behavior

```python
if multimodal_models:
    # Use LLaVA/BakLLaVA for analysis
    result = await ollama.generate_with_image(prompt, base64_data, model)
else:
    # Graceful fallback
    return {
        "message": "No multimodal model available. Image stored.",
        "suggestion": "Install: ollama pull llava:7b"
    }
```

---

## Document Context System

### How Documents Work

```
┌─────────────────────────────────────────────────────────────┐
│                 DOCUMENT CONTEXT FLOW                       │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  DOCUMENT PANEL (Right Sidebar)                             │
│  ┌─────────────────────────────────────────────────────┐    │
│  │ ☑ report.pdf                    [Delete]            │    │
│  │   "Q4 financial results show..."                    │    │
│  │                                                     │    │
│  │ ☐ notes.pdf                     [Delete]            │    │
│  │   "Meeting notes from Jan 15..."                    │    │
│  │                                                     │    │
│  │ ☑ requirements.pdf              [Delete]            │    │
│  │   "System requirements include..."                  │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                             │
│  Selected documents (checked) are automatically             │
│  included as context in conversations.                      │
│                                                             │
│  CONTEXT INJECTION                                          │
│  ┌─────────────────────────────────────────────────────┐    │
│  │ --- DOCUMENT CONTEXT ---                            │    │
│  │ [DOCUMENT: report.pdf]                              │    │
│  │ Q4 financial results show revenue increased by...   │    │
│  │ [END DOCUMENT]                                      │    │
│  │                                                     │    │
│  │ [DOCUMENT: requirements.pdf]                        │    │
│  │ System requirements include Python 3.10+...         │    │
│  │ [END DOCUMENT]                                      │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/documents/{user_id}` | GET | List all user documents |
| `/documents/{user_id}/{file_id}` | GET | Get document content |
| `/documents/{user_id}/{file_id}` | DELETE | Delete document |
| `/chat/with-docs` | POST | Chat with selected documents |

---

## User Flow Summary

### Complete Interaction Flow

```
┌──────────────────────────────────────────────────────────────┐
│                    COMPLETE USER FLOW                        │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  OFFLINE MODE (Default)                                      │
│  ├─ Chat uses local Ollama only                              │
│  ├─ Documents can be uploaded and used                       │
│  ├─ Memory system works                                      │
│  └─ Web search button disabled (grayed out)                  │
│                                                              │
│  WEB-ENABLED MODE                                            │
│  ├─ User disables offline mode in settings                   │
│  ├─ Web search button becomes active                         │
│  ├─ User clicks "Search Web" 🌐                              │
│  │   └─ Modal opens                                          │
│  │   └─ User enters query                                    │
│  │   └─ Results shown (no scraping yet!)                     │
│  │   └─ User selects URLs to approve                         │
│  │   └─ User clicks "Approve & Fetch"                        │
│  │   └─ Content scraped (robots.txt checked)                 │
│  │   └─ User clicks "Use in Chat"                            │
│  │   └─ Sources shown above chat input                       │
│  │   └─ Next message includes web context                    │
│  └─ Response clearly cites sources                           │
│                                                              │
│  DOCUMENT MODE                                               │
│  ├─ User clicks "Documents" 📄                               │
│  ├─ Panel shows all uploaded docs                            │
│  ├─ User selects which docs to include                       │
│  └─ Selected docs included in chat context                   │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

### UI Elements

| Element | Location | Function |
|---------|----------|----------|
| 🌐 Web Search | Chat input toolbar | Opens search modal |
| 📄 Documents | Chat input toolbar | Opens document panel |
| Sources Display | Above chat input | Shows active web sources |
| Offline Warning | Settings/Modal | Warns when offline mode blocks web |

---

## Testing the Integration

### 1. Test Web Search

```bash
# Search
curl -X POST http://localhost:8000/web/search \
  -H "Content-Type: application/json" \
  -d '{"query": "Python FastAPI tutorial", "max_results": 3}'

# Approve and scrape
curl -X POST http://localhost:8000/web/scrape \
  -H "Content-Type: application/json" \
  -d '{"urls": ["https://fastapi.tiangolo.com/"], "user_approved": true}'
```

### 2. Test Document Management

```bash
# List documents
curl http://localhost:8000/documents/local-user

# Chat with documents
curl -X POST "http://localhost:8000/chat/with-docs?document_ids=doc-123" \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": "local-user",
    "messages": [{"role": "user", "content": "Summarize the document"}]
  }'
```

### 3. Test Image Info

```bash
curl http://localhost:8000/image/info
```

---

## Troubleshooting

### Web Search Not Working

1. **Check web_search.py is imported**: Look for `WEB_SEARCH_SUPPORT = True` in health check
2. **Install beautifulsoup4**: `pip install beautifulsoup4`
3. **Check internet connection**: DuckDuckGo requires network access

### Image Analysis Not Working

1. **Check available models**: `curl http://localhost:8000/image/info`
2. **Install multimodal model**: `ollama pull llava:7b`
3. **Check VRAM**: LLaVA 7B needs ~5GB free VRAM

### Documents Not Extracting Text

1. **Check pymupdf**: `pip install pymupdf`
2. **Check file format**: Only PDF text extraction is supported
3. **Check file isn't scanned image**: OCR not included (text PDFs only)
