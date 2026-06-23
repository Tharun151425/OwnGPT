"""
OwnGPT Backend - Local-First AI System
A privacy-focused backend that runs entirely on your machine.
"""

import os
import uuid
import json
import logging
from datetime import datetime
from typing import Optional, List, AsyncGenerator
from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI, HTTPException, UploadFile, File, Form, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field, validator
import aiosqlite

# PDF processing
try:
    import pymupdf as fitz  # PyMuPDF
    PDF_SUPPORT = True
except ImportError:
    try:
        import fitz
        PDF_SUPPORT = True
    except ImportError:
        PDF_SUPPORT = False

# Image processing
try:
    from PIL import Image
    import base64
    import io
    IMAGE_SUPPORT = True
except ImportError:
    IMAGE_SUPPORT = False

# Web search module
try:
    from web_search import (
        search_duckduckgo,
        scrape_url,
        scrape_multiple_urls,
        build_rag_context,
        build_web_search_prompt,
        SearchResult,
        ScrapedContent
    )
    WEB_SEARCH_SUPPORT = True
except ImportError:
    WEB_SEARCH_SUPPORT = False

# =============================================================================
# CONFIGURATION
# =============================================================================

# Environment variables with defaults
OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
DEFAULT_MODEL = os.getenv("DEFAULT_MODEL", "qwen2.5:14b")
FALLBACK_MODEL = os.getenv("FALLBACK_MODEL", "llama3.1:8b")
DATABASE_PATH = os.getenv("DATABASE_PATH", "./data/owngpt.db")
UPLOAD_DIR = os.getenv("UPLOAD_DIR", "./data/uploads")
MAX_FILE_SIZE_MB = int(os.getenv("MAX_FILE_SIZE_MB", "50"))
LOG_LEVEL = os.getenv("LOG_LEVEL", "INFO")

# Derived constants
MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024

# Logging configuration
logging.basicConfig(
    level=getattr(logging, LOG_LEVEL),
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
    handlers=[
        logging.FileHandler("./data/owngpt.log"),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger("OwnGPT")

# =============================================================================
# PYDANTIC MODELS
# =============================================================================

class ChatMessage(BaseModel):
    role: str = Field(..., pattern="^(user|assistant|system)$")
    content: str = Field(..., min_length=1, max_length=100000)

class ChatRequest(BaseModel):
    user_id: str = Field(..., min_length=1, max_length=100)
    messages: List[ChatMessage]
    model: Optional[str] = None
    stream: bool = False
    include_memory: bool = True
    web_context: Optional[str] = None  # RAG context from web search
    web_sources: Optional[List[dict]] = None  # Sources for citation
    
    @validator('user_id')
    def validate_user_id(cls, v):
        # Prevent path traversal and injection
        if any(c in v for c in ['/', '\\', '..', '<', '>', '|', '"', "'"]):
            raise ValueError('Invalid user_id characters')
        return v


class WebSearchRequest(BaseModel):
    """Request for web search."""
    query: str = Field(..., min_length=1, max_length=500)
    max_results: int = Field(default=5, ge=1, le=10)


class WebScrapeRequest(BaseModel):
    """Request to scrape approved URLs."""
    urls: List[str] = Field(..., min_items=1, max_items=5)
    user_approved: bool = Field(..., description="User must explicitly approve URLs")
    
    @validator('urls')
    def validate_urls(cls, v):
        import re
        url_pattern = re.compile(
            r'^https?://'  # http:// or https://
            r'(?:(?:[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?\.)+[A-Z]{2,6}\.?|'  # domain
            r'localhost|'  # localhost
            r'\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})'  # IP
            r'(?::\d+)?'  # optional port
            r'(?:/?|[/?]\S+)$', re.IGNORECASE)
        for url in v:
            if not url_pattern.match(url):
                raise ValueError(f'Invalid URL: {url}')
        return v


class DocumentContextRequest(BaseModel):
    """Request to set active documents for context."""
    user_id: str = Field(..., min_length=1, max_length=100)
    document_ids: List[str] = Field(default_factory=list)

class MemoryEntry(BaseModel):
    user_id: str = Field(..., min_length=1, max_length=100)
    key: str = Field(..., min_length=1, max_length=100)
    value: str = Field(..., min_length=1, max_length=10000)
    category: str = Field(default="general", pattern="^(preferences|writing_style|rules|general)$")
    
    @validator('user_id', 'key')
    def validate_no_injection(cls, v):
        if any(c in v for c in ['/', '\\', '..', '<', '>', '|', '"', "'"]):
            raise ValueError('Invalid characters detected')
        return v

class MemoryResponse(BaseModel):
    id: int
    user_id: str
    key: str
    value: str
    category: str
    created_at: str
    updated_at: str

class ChatHistoryEntry(BaseModel):
    id: int
    user_id: str
    role: str
    content: str
    model: str
    created_at: str
    file_context: Optional[str] = None

class UploadResponse(BaseModel):
    file_id: str
    filename: str
    extracted_text: Optional[str] = None
    message: str

# =============================================================================
# DATABASE MANAGEMENT
# =============================================================================

class Database:
    """SQLite database manager for persistent storage."""
    
    def __init__(self, db_path: str):
        self.db_path = db_path
        self._connection: Optional[aiosqlite.Connection] = None
    
    async def connect(self):
        """Initialize database connection and create tables."""
        os.makedirs(os.path.dirname(self.db_path), exist_ok=True)
        self._connection = await aiosqlite.connect(self.db_path)
        self._connection.row_factory = aiosqlite.Row
        await self._create_tables()
        logger.info(f"Database connected: {self.db_path}")
    
    async def disconnect(self):
        """Close database connection."""
        if self._connection:
            await self._connection.close()
            logger.info("Database disconnected")
    
    async def _create_tables(self):
        """Create required tables if they don't exist."""
        await self._connection.executescript("""
            -- User memory table for persistent preferences
            CREATE TABLE IF NOT EXISTS user_memory (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id TEXT NOT NULL,
                key TEXT NOT NULL,
                value TEXT NOT NULL,
                category TEXT DEFAULT 'general',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(user_id, key)
            );
            
            -- Chat history table
            CREATE TABLE IF NOT EXISTS chat_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id TEXT NOT NULL,
                role TEXT NOT NULL,
                content TEXT NOT NULL,
                model TEXT,
                file_context TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            
            -- File uploads tracking
            CREATE TABLE IF NOT EXISTS file_uploads (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                file_id TEXT UNIQUE NOT NULL,
                user_id TEXT NOT NULL,
                filename TEXT NOT NULL,
                file_type TEXT NOT NULL,
                file_path TEXT NOT NULL,
                extracted_text TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            
            -- Create indexes for faster queries
            CREATE INDEX IF NOT EXISTS idx_memory_user ON user_memory(user_id);
            CREATE INDEX IF NOT EXISTS idx_history_user ON chat_history(user_id);
            CREATE INDEX IF NOT EXISTS idx_files_user ON file_uploads(user_id);
        """)
        await self._connection.commit()
    
    @property
    def conn(self) -> aiosqlite.Connection:
        if not self._connection:
            raise RuntimeError("Database not connected")
        return self._connection

# Global database instance
db = Database(DATABASE_PATH)

# =============================================================================
# OLLAMA CLIENT
# =============================================================================

class OllamaClient:
    """Client for interacting with local Ollama instance."""
    
    def __init__(self, base_url: str):
        self.base_url = base_url.rstrip('/')
        self.client = httpx.AsyncClient(timeout=300.0)  # 5 min timeout for LLM
    
    async def check_health(self) -> bool:
        """Check if Ollama is running."""
        try:
            response = await self.client.get(f"{self.base_url}/api/tags")
            return response.status_code == 200
        except Exception as e:
            logger.error(f"Ollama health check failed: {e}")
            return False
    
    async def list_models(self) -> List[str]:
        """Get list of available models."""
        try:
            response = await self.client.get(f"{self.base_url}/api/tags")
            if response.status_code == 200:
                data = response.json()
                return [model["name"] for model in data.get("models", [])]
        except Exception as e:
            logger.error(f"Failed to list models: {e}")
        return []
    
    async def chat(
        self,
        messages: List[dict],
        model: str = DEFAULT_MODEL,
        stream: bool = False
    ) -> AsyncGenerator[str, None] | dict:
        """Send chat request to Ollama."""
        payload = {
            "model": model,
            "messages": messages,
            "stream": stream
        }
        
        if stream:
            return self._stream_chat(payload)
        else:
            response = await self.client.post(
                f"{self.base_url}/api/chat",
                json=payload
            )
            if response.status_code != 200:
                raise HTTPException(
                    status_code=502,
                    detail=f"Ollama error: {response.text}"
                )
            return response.json()
    
    async def _stream_chat(self, payload: dict) -> AsyncGenerator[str, None]:
        """Stream chat responses from Ollama."""
        async with self.client.stream(
            "POST",
            f"{self.base_url}/api/chat",
            json=payload
        ) as response:
            async for line in response.aiter_lines():
                if line:
                    try:
                        data = json.loads(line)
                        if "message" in data and "content" in data["message"]:
                            yield data["message"]["content"]
                    except json.JSONDecodeError:
                        continue
    
    async def generate_with_image(
        self,
        prompt: str,
        image_base64: str,
        model: str = "llava:latest"
    ) -> dict:
        """Generate response with image input (for multimodal models)."""
        payload = {
            "model": model,
            "prompt": prompt,
            "images": [image_base64],
            "stream": False
        }
        
        response = await self.client.post(
            f"{self.base_url}/api/generate",
            json=payload
        )
        
        if response.status_code != 200:
            raise HTTPException(
                status_code=502,
                detail=f"Ollama multimodal error: {response.text}"
            )
        return response.json()

# Global Ollama client
ollama = OllamaClient(OLLAMA_BASE_URL)

# =============================================================================
# MEMORY SYSTEM
# =============================================================================

class MemorySystem:
    """
    Per-user memory system for storing preferences, writing styles, and rules.
    
    Design Rationale:
    - SQLite chosen over flat files because:
      1. ACID compliance ensures data integrity
      2. Efficient querying with indexes
      3. Concurrent access handling
      4. Single file = easy backup
      5. No external service dependencies
    """
    
    @staticmethod
    async def store_memory(entry: MemoryEntry) -> MemoryResponse:
        """Store or update a memory entry."""
        async with db.conn.execute("""
            INSERT INTO user_memory (user_id, key, value, category, updated_at)
            VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
            ON CONFLICT(user_id, key) DO UPDATE SET
                value = excluded.value,
                category = excluded.category,
                updated_at = CURRENT_TIMESTAMP
            RETURNING *
        """, (entry.user_id, entry.key, entry.value, entry.category)) as cursor:
            row = await cursor.fetchone()
            await db.conn.commit()
            
            return MemoryResponse(
                id=row["id"],
                user_id=row["user_id"],
                key=row["key"],
                value=row["value"],
                category=row["category"],
                created_at=str(row["created_at"]),
                updated_at=str(row["updated_at"])
            )
    
    @staticmethod
    async def get_user_memory(user_id: str) -> List[MemoryResponse]:
        """Retrieve all memory entries for a user."""
        async with db.conn.execute(
            "SELECT * FROM user_memory WHERE user_id = ? ORDER BY category, key",
            (user_id,)
        ) as cursor:
            rows = await cursor.fetchall()
            return [
                MemoryResponse(
                    id=row["id"],
                    user_id=row["user_id"],
                    key=row["key"],
                    value=row["value"],
                    category=row["category"],
                    created_at=str(row["created_at"]),
                    updated_at=str(row["updated_at"])
                )
                for row in rows
            ]
    
    @staticmethod
    async def get_memory_for_prompt(user_id: str) -> str:
        """Format user memory for inclusion in LLM prompt."""
        memories = await MemorySystem.get_user_memory(user_id)
        
        if not memories:
            return ""
        
        sections = {
            "preferences": [],
            "writing_style": [],
            "rules": [],
            "general": []
        }
        
        for mem in memories:
            sections[mem.category].append(f"- {mem.key}: {mem.value}")
        
        prompt_parts = []
        
        if sections["preferences"]:
            prompt_parts.append("USER PREFERENCES:\n" + "\n".join(sections["preferences"]))
        
        if sections["writing_style"]:
            prompt_parts.append("WRITING STYLE:\n" + "\n".join(sections["writing_style"]))
        
        if sections["rules"]:
            prompt_parts.append("RULES TO FOLLOW:\n" + "\n".join(sections["rules"]))
        
        if sections["general"]:
            prompt_parts.append("OTHER CONTEXT:\n" + "\n".join(sections["general"]))
        
        return "\n\n".join(prompt_parts)
    
    @staticmethod
    async def delete_memory(user_id: str, key: str) -> bool:
        """Delete a specific memory entry."""
        async with db.conn.execute(
            "DELETE FROM user_memory WHERE user_id = ? AND key = ?",
            (user_id, key)
        ) as cursor:
            await db.conn.commit()
            return cursor.rowcount > 0

# =============================================================================
# CHAT HISTORY
# =============================================================================

class ChatHistory:
    """Manages persistent chat history."""
    
    @staticmethod
    async def save_message(
        user_id: str,
        role: str,
        content: str,
        model: str = None,
        file_context: str = None
    ):
        """Save a chat message to history."""
        await db.conn.execute("""
            INSERT INTO chat_history (user_id, role, content, model, file_context)
            VALUES (?, ?, ?, ?, ?)
        """, (user_id, role, content, model, file_context))
        await db.conn.commit()
    
    @staticmethod
    async def get_history(
        user_id: str,
        limit: int = 50,
        offset: int = 0
    ) -> List[ChatHistoryEntry]:
        """Retrieve chat history for a user."""
        async with db.conn.execute("""
            SELECT * FROM chat_history 
            WHERE user_id = ? 
            ORDER BY created_at DESC 
            LIMIT ? OFFSET ?
        """, (user_id, limit, offset)) as cursor:
            rows = await cursor.fetchall()
            return [
                ChatHistoryEntry(
                    id=row["id"],
                    user_id=row["user_id"],
                    role=row["role"],
                    content=row["content"],
                    model=row["model"] or "",
                    created_at=str(row["created_at"]),
                    file_context=row["file_context"]
                )
                for row in rows
            ]

# =============================================================================
# FILE HANDLERS
# =============================================================================

class FileHandler:
    """Handles file uploads and processing."""
    
    @staticmethod
    def validate_file_size(file: UploadFile):
        """Validate file size before processing."""
        # Note: This is a preliminary check; actual size verified during read
        pass
    
    @staticmethod
    async def save_upload(
        user_id: str,
        file: UploadFile,
        file_type: str
    ) -> tuple[str, str]:
        """Save uploaded file and return (file_id, file_path)."""
        file_id = str(uuid.uuid4())
        
        # Create user-specific upload directory
        user_dir = os.path.join(UPLOAD_DIR, user_id)
        os.makedirs(user_dir, exist_ok=True)
        
        # Sanitize filename
        safe_filename = "".join(
            c for c in file.filename 
            if c.isalnum() or c in ('_', '-', '.')
        )
        file_path = os.path.join(user_dir, f"{file_id}_{safe_filename}")
        
        # Read and validate file size
        content = await file.read()
        if len(content) > MAX_FILE_SIZE_BYTES:
            raise HTTPException(
                status_code=413,
                detail=f"File too large. Maximum size: {MAX_FILE_SIZE_MB}MB"
            )
        
        # Save file
        with open(file_path, "wb") as f:
            f.write(content)
        
        logger.info(f"File saved: {file_path} for user {user_id}")
        return file_id, file_path
    
    @staticmethod
    async def extract_pdf_text(file_path: str) -> str:
        """Extract text from PDF file."""
        if not PDF_SUPPORT:
            raise HTTPException(
                status_code=501,
                detail="PDF support not available. Install pymupdf: pip install pymupdf"
            )
        
        try:
            doc = fitz.open(file_path)
            text_parts = []
            
            for page_num, page in enumerate(doc):
                text = page.get_text()
                if text.strip():
                    text_parts.append(f"[Page {page_num + 1}]\n{text}")
            
            doc.close()
            return "\n\n".join(text_parts)
        
        except Exception as e:
            logger.error(f"PDF extraction failed: {e}")
            raise HTTPException(
                status_code=500,
                detail=f"Failed to extract PDF text: {str(e)}"
            )
    
    @staticmethod
    async def process_image(file_path: str) -> tuple[str, str]:
        """
        Process image for LLM consumption.
        Returns (base64_data, description).
        """
        if not IMAGE_SUPPORT:
            raise HTTPException(
                status_code=501,
                detail="Image support not available. Install pillow: pip install pillow"
            )
        
        try:
            with Image.open(file_path) as img:
                # Resize if too large (for memory efficiency)
                max_size = 1024
                if max(img.size) > max_size:
                    img.thumbnail((max_size, max_size), Image.Resampling.LANCZOS)
                
                # Convert to base64
                buffer = io.BytesIO()
                img_format = img.format or "PNG"
                img.save(buffer, format=img_format)
                base64_data = base64.b64encode(buffer.getvalue()).decode()
                
                description = f"Image: {img.size[0]}x{img.size[1]}, format: {img_format}"
                return base64_data, description
        
        except Exception as e:
            logger.error(f"Image processing failed: {e}")
            raise HTTPException(
                status_code=500,
                detail=f"Failed to process image: {str(e)}"
            )
    
    @staticmethod
    async def record_upload(
        file_id: str,
        user_id: str,
        filename: str,
        file_type: str,
        file_path: str,
        extracted_text: str = None
    ):
        """Record file upload in database."""
        await db.conn.execute("""
            INSERT INTO file_uploads (file_id, user_id, filename, file_type, file_path, extracted_text)
            VALUES (?, ?, ?, ?, ?, ?)
        """, (file_id, user_id, filename, file_type, file_path, extracted_text))
        await db.conn.commit()

# =============================================================================
# FASTAPI APPLICATION
# =============================================================================

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager."""
    # Startup
    logger.info("Starting OwnGPT Backend...")
    os.makedirs("./data", exist_ok=True)
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    await db.connect()
    
    # Check Ollama
    if await ollama.check_health():
        models = await ollama.list_models()
        logger.info(f"Ollama connected. Available models: {models}")
    else:
        logger.warning("Ollama not available. LLM features will not work.")
    
    yield
    
    # Shutdown
    await db.disconnect()
    await ollama.client.aclose()
    logger.info("OwnGPT Backend stopped.")

app = FastAPI(
    title="OwnGPT Backend",
    description="Local-first AI assistant with persistent memory",
    version="1.0.0",
    lifespan=lifespan
)

# CORS configuration for frontend connection
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",      # Local Next.js dev
        "http://127.0.0.1:3000",
        "https://*.ngrok.io",         # ngrok tunnels
        "https://*.ngrok-free.app",   # ngrok free tier
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# =============================================================================
# API ENDPOINTS
# =============================================================================

@app.get("/health")
async def health_check():
    """Health check endpoint."""
    ollama_status = await ollama.check_health()
    return {
        "status": "healthy",
        "ollama": "connected" if ollama_status else "disconnected",
        "pdf_support": PDF_SUPPORT,
        "image_support": IMAGE_SUPPORT,
        "web_search_support": WEB_SEARCH_SUPPORT
    }

@app.get("/models")
async def list_models():
    """List available Ollama models."""
    models = await ollama.list_models()
    return {
        "models": models,
        "default": DEFAULT_MODEL,
        "fallback": FALLBACK_MODEL
    }

# -----------------------------------------------------------------------------
# CHAT ENDPOINT
# -----------------------------------------------------------------------------

@app.post("/chat")
async def chat(request: ChatRequest):
    """
    Send messages to Ollama with optional memory context.
    
    The prompt is structured as:
    1. System prompt (if provided)
    2. User memory (preferences, rules, writing style)
    3. User messages
    """
    model = request.model or DEFAULT_MODEL
    
    # Build message list
    messages = []
    
    # Extract system message if present
    system_content = None
    user_messages = []
    
    for msg in request.messages:
        if msg.role == "system":
            system_content = msg.content
        else:
            user_messages.append({"role": msg.role, "content": msg.content})
    
    # Build system prompt with memory
    if request.include_memory:
        memory_context = await MemorySystem.get_memory_for_prompt(request.user_id)
    else:
        memory_context = ""
    
    # Construct final system message
    system_parts = []
    if system_content:
        system_parts.append(system_content)
    if memory_context:
        system_parts.append(f"\n\n--- USER CONTEXT ---\n{memory_context}")
    
    if system_parts:
        messages.append({
            "role": "system",
            "content": "".join(system_parts)
        })
    
    # Add user messages
    messages.extend(user_messages)
    
    # Save user's last message to history
    if user_messages:
        last_user_msg = next(
            (m for m in reversed(user_messages) if m["role"] == "user"),
            None
        )
        if last_user_msg:
            await ChatHistory.save_message(
                request.user_id,
                "user",
                last_user_msg["content"],
                model
            )
    
    # Handle streaming vs non-streaming
    if request.stream:
        async def stream_response():
            full_response = []
            async for chunk in await ollama.chat(messages, model, stream=True):
                full_response.append(chunk)
                yield f"data: {json.dumps({'content': chunk})}\n\n"
            
            # Save complete response to history
            complete_response = "".join(full_response)
            await ChatHistory.save_message(
                request.user_id,
                "assistant",
                complete_response,
                model
            )
            yield "data: [DONE]\n\n"
        
        return StreamingResponse(
            stream_response(),
            media_type="text/event-stream"
        )
    else:
        response = await ollama.chat(messages, model, stream=False)
        assistant_content = response.get("message", {}).get("content", "")
        
        # Save to history
        await ChatHistory.save_message(
            request.user_id,
            "assistant",
            assistant_content,
            model
        )
        
        return {
            "response": assistant_content,
            "model": model,
            "user_id": request.user_id
        }

# -----------------------------------------------------------------------------
# FILE UPLOAD ENDPOINTS
# -----------------------------------------------------------------------------

@app.post("/upload/pdf", response_model=UploadResponse)
async def upload_pdf(
    file: UploadFile = File(...),
    user_id: str = Form(...)
):
    """
    Upload and parse a PDF file.
    Extracts text and stores it for context in future conversations.
    """
    # Validate file type
    if not file.filename.lower().endswith('.pdf'):
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are accepted"
        )
    
    # Validate user_id
    if any(c in user_id for c in ['/', '\\', '..', '<', '>', '|']):
        raise HTTPException(status_code=400, detail="Invalid user_id")
    
    # Save file
    file_id, file_path = await FileHandler.save_upload(user_id, file, "pdf")
    
    # Extract text
    extracted_text = await FileHandler.extract_pdf_text(file_path)
    
    # Record in database
    await FileHandler.record_upload(
        file_id, user_id, file.filename, "pdf", file_path, extracted_text
    )
    
    logger.info(f"PDF uploaded: {file.filename} for user {user_id}")
    
    return UploadResponse(
        file_id=file_id,
        filename=file.filename,
        extracted_text=extracted_text[:1000] + "..." if len(extracted_text) > 1000 else extracted_text,
        message=f"PDF processed successfully. Extracted {len(extracted_text)} characters."
    )

@app.post("/upload/image", response_model=UploadResponse)
async def upload_image(
    file: UploadFile = File(...),
    user_id: str = Form(...),
    prompt: str = Form(default="Describe this image in detail.")
):
    """
    Upload and process an image.
    
    If a multimodal model (like LLaVA) is available, the image will be
    analyzed. Otherwise, the image is stored and metadata is returned.
    """
    # Validate file type
    allowed_extensions = {'.png', '.jpg', '.jpeg', '.gif', '.webp'}
    ext = os.path.splitext(file.filename.lower())[1]
    if ext not in allowed_extensions:
        raise HTTPException(
            status_code=400,
            detail=f"Allowed image types: {', '.join(allowed_extensions)}"
        )
    
    # Validate user_id
    if any(c in user_id for c in ['/', '\\', '..', '<', '>', '|']):
        raise HTTPException(status_code=400, detail="Invalid user_id")
    
    # Save file
    file_id, file_path = await FileHandler.save_upload(user_id, file, "image")
    
    # Process image
    base64_data, description = await FileHandler.process_image(file_path)
    
    # Try multimodal analysis if available
    analysis_result = None
    models = await ollama.list_models()
    multimodal_models = [m for m in models if any(x in m.lower() for x in ['llava', 'bakllava', 'moondream'])]
    
    if multimodal_models:
        try:
            result = await ollama.generate_with_image(
                prompt,
                base64_data,
                multimodal_models[0]
            )
            analysis_result = result.get("response", "")
        except Exception as e:
            logger.warning(f"Multimodal analysis failed: {e}")
            analysis_result = f"[Multimodal analysis unavailable: {description}]"
    else:
        analysis_result = (
            f"No multimodal model available. Image stored successfully.\n"
            f"{description}\n"
            f"To enable image analysis, install a model like: ollama pull llava"
        )
    
    # Record in database
    await FileHandler.record_upload(
        file_id, user_id, file.filename, "image", file_path, analysis_result
    )
    
    logger.info(f"Image uploaded: {file.filename} for user {user_id}")
    
    return UploadResponse(
        file_id=file_id,
        filename=file.filename,
        extracted_text=analysis_result,
        message="Image processed successfully."
    )

# -----------------------------------------------------------------------------
# HISTORY ENDPOINTS
# -----------------------------------------------------------------------------

@app.get("/history/{user_id}")
async def get_history(
    user_id: str,
    limit: int = 50,
    offset: int = 0
):
    """Retrieve chat history for a user."""
    # Validate user_id
    if any(c in user_id for c in ['/', '\\', '..', '<', '>', '|']):
        raise HTTPException(status_code=400, detail="Invalid user_id")
    
    # Clamp limits
    limit = min(max(1, limit), 200)
    offset = max(0, offset)
    
    history = await ChatHistory.get_history(user_id, limit, offset)
    
    return {
        "user_id": user_id,
        "history": [h.model_dump() for h in history],
        "count": len(history)
    }

# -----------------------------------------------------------------------------
# MEMORY ENDPOINTS
# -----------------------------------------------------------------------------

@app.post("/memory")
async def store_memory(entry: MemoryEntry):
    """
    Store or update a memory entry for a user.
    
    Categories:
    - preferences: User preferences (e.g., "tone": "formal")
    - writing_style: Writing style guidelines (e.g., "format": "bullet points")
    - rules: Strict rules to follow (e.g., "compliance": "strict govt docs")
    - general: Other context
    """
    result = await MemorySystem.store_memory(entry)
    logger.info(f"Memory stored: {entry.key} for user {entry.user_id}")
    return result.model_dump()

@app.get("/memory/{user_id}")
async def get_memory(user_id: str):
    """Retrieve all memory entries for a user."""
    # Validate user_id
    if any(c in user_id for c in ['/', '\\', '..', '<', '>', '|']):
        raise HTTPException(status_code=400, detail="Invalid user_id")
    
    memories = await MemorySystem.get_user_memory(user_id)
    
    return {
        "user_id": user_id,
        "memories": [m.model_dump() for m in memories],
        "count": len(memories)
    }

@app.delete("/memory/{user_id}/{key}")
async def delete_memory(user_id: str, key: str):
    """Delete a specific memory entry."""
    # Validate inputs
    for val in [user_id, key]:
        if any(c in val for c in ['/', '\\', '..', '<', '>', '|']):
            raise HTTPException(status_code=400, detail="Invalid input")
    
    deleted = await MemorySystem.delete_memory(user_id, key)
    
    if not deleted:
        raise HTTPException(status_code=404, detail="Memory entry not found")
    
    return {"message": f"Memory '{key}' deleted for user {user_id}"}

# -----------------------------------------------------------------------------
# WEB SEARCH ENDPOINTS (OPT-IN)
# -----------------------------------------------------------------------------

@app.post("/web/search")
async def web_search(request: WebSearchRequest):
    """
    Search the web using DuckDuckGo.
    
    Returns search results that user can approve before scraping.
    This is step 1 of the user-approved web flow.
    """
    if not WEB_SEARCH_SUPPORT:
        raise HTTPException(
            status_code=501,
            detail="Web search not available. Install: pip install beautifulsoup4"
        )
    
    logger.info(f"Web search: {request.query}")
    
    results = await search_duckduckgo(request.query, request.max_results)
    
    return {
        "query": request.query,
        "results": [
            {
                "title": r.title,
                "url": r.url,
                "snippet": r.snippet
            }
            for r in results
        ],
        "count": len(results),
        "message": "Review these results and approve URLs you want to use for context."
    }


@app.post("/web/scrape")
async def web_scrape(request: WebScrapeRequest):
    """
    Scrape user-approved URLs.
    
    Safety features:
    - User must explicitly approve each URL (user_approved must be True)
    - Respects robots.txt
    - Rate-limited
    - Max 5 URLs per request
    """
    if not WEB_SEARCH_SUPPORT:
        raise HTTPException(
            status_code=501,
            detail="Web scraping not available. Install: pip install beautifulsoup4"
        )
    
    if not request.user_approved:
        raise HTTPException(
            status_code=400,
            detail="User must approve URLs before scraping. Set user_approved=true."
        )
    
    logger.info(f"Scraping approved URLs: {request.urls}")
    
    # Scrape all approved URLs
    scraped = await scrape_multiple_urls(request.urls, check_robots=True)
    
    # Build RAG context
    context, sources = build_rag_context(scraped)
    
    return {
        "scraped": [
            {
                "url": s.url,
                "title": s.title,
                "word_count": s.word_count,
                "robots_allowed": s.robots_allowed,
                "error": s.error
            }
            for s in scraped
        ],
        "context": context,
        "sources": sources,
        "message": "Content scraped. Use 'context' in your chat request."
    }


@app.post("/web/chat")
async def web_enhanced_chat(request: ChatRequest):
    """
    Chat with web context (RAG).
    
    This endpoint takes pre-scraped web context and injects it
    into the conversation with clear source labeling.
    """
    if not request.web_context:
        raise HTTPException(
            status_code=400,
            detail="web_context is required. First use /web/scrape to get context."
        )
    
    model = request.model or DEFAULT_MODEL
    
    # Get the last user message
    user_query = ""
    for msg in reversed(request.messages):
        if msg.role == "user":
            user_query = msg.content
            break
    
    if not user_query:
        raise HTTPException(status_code=400, detail="No user message found")
    
    # Build RAG-enhanced prompt
    rag_prompt = build_web_search_prompt(user_query, request.web_context)
    
    # Build message list with RAG context
    messages = []
    
    # System message with memory
    system_parts = ["You are a helpful AI assistant with access to web search results."]
    
    if request.include_memory:
        memory_context = await MemorySystem.get_memory_for_prompt(request.user_id)
        if memory_context:
            system_parts.append(f"\n\n--- USER CONTEXT ---\n{memory_context}")
    
    messages.append({"role": "system", "content": "".join(system_parts)})
    
    # Add conversation history (except last user message)
    for msg in request.messages[:-1]:
        if msg.role != "system":
            messages.append({"role": msg.role, "content": msg.content})
    
    # Add RAG-enhanced user message
    messages.append({"role": "user", "content": rag_prompt})
    
    # Save original user message to history
    await ChatHistory.save_message(
        request.user_id,
        "user",
        user_query,
        model,
        file_context="[Web Search Used]"
    )
    
    # Get response from Ollama
    if request.stream:
        async def stream_response():
            full_response = []
            async for chunk in await ollama.chat(messages, model, stream=True):
                full_response.append(chunk)
                yield f"data: {json.dumps({'content': chunk})}\n\n"
            
            complete_response = "".join(full_response)
            await ChatHistory.save_message(
                request.user_id,
                "assistant",
                complete_response,
                model,
                file_context="[Web Search Response]"
            )
            yield f"data: {json.dumps({'sources': request.web_sources or []})}\n\n"
            yield "data: [DONE]\n\n"
        
        return StreamingResponse(
            stream_response(),
            media_type="text/event-stream"
        )
    else:
        response = await ollama.chat(messages, model, stream=False)
        assistant_content = response.get("message", {}).get("content", "")
        
        await ChatHistory.save_message(
            request.user_id,
            "assistant",
            assistant_content,
            model,
            file_context="[Web Search Response]"
        )
        
        return {
            "response": assistant_content,
            "model": model,
            "user_id": request.user_id,
            "sources": request.web_sources or [],
            "web_enhanced": True
        }


# -----------------------------------------------------------------------------
# DOCUMENT CONTEXT ENDPOINTS
# -----------------------------------------------------------------------------

@app.get("/documents/{user_id}")
async def get_user_documents(user_id: str):
    """Get all uploaded documents for a user."""
    if any(c in user_id for c in ['/', '\\', '..', '<', '>', '|']):
        raise HTTPException(status_code=400, detail="Invalid user_id")
    
    async with db.conn.execute(
        """SELECT file_id, filename, file_type, extracted_text, created_at 
           FROM file_uploads WHERE user_id = ? ORDER BY created_at DESC""",
        (user_id,)
    ) as cursor:
        rows = await cursor.fetchall()
        
    return {
        "user_id": user_id,
        "documents": [
            {
                "id": row["file_id"],
                "filename": row["filename"],
                "type": row["file_type"],
                "has_text": bool(row["extracted_text"]),
                "text_preview": (row["extracted_text"] or "")[:200] + "..." if row["extracted_text"] and len(row["extracted_text"]) > 200 else row["extracted_text"],
                "created_at": str(row["created_at"])
            }
            for row in rows
        ],
        "count": len(rows)
    }


@app.get("/documents/{user_id}/{file_id}")
async def get_document_content(user_id: str, file_id: str):
    """Get full content of a specific document."""
    if any(c in user_id for c in ['/', '\\', '..', '<', '>', '|']):
        raise HTTPException(status_code=400, detail="Invalid user_id")
    
    async with db.conn.execute(
        """SELECT filename, file_type, extracted_text, created_at 
           FROM file_uploads WHERE user_id = ? AND file_id = ?""",
        (user_id, file_id)
    ) as cursor:
        row = await cursor.fetchone()
    
    if not row:
        raise HTTPException(status_code=404, detail="Document not found")
    
    return {
        "id": file_id,
        "filename": row["filename"],
        "type": row["file_type"],
        "content": row["extracted_text"],
        "created_at": str(row["created_at"])
    }


@app.delete("/documents/{user_id}/{file_id}")
async def delete_document(user_id: str, file_id: str):
    """Delete a document."""
    if any(c in user_id for c in ['/', '\\', '..', '<', '>', '|']):
        raise HTTPException(status_code=400, detail="Invalid user_id")
    
    # Get file path first
    async with db.conn.execute(
        "SELECT file_path FROM file_uploads WHERE user_id = ? AND file_id = ?",
        (user_id, file_id)
    ) as cursor:
        row = await cursor.fetchone()
    
    if not row:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Delete file from disk
    try:
        if os.path.exists(row["file_path"]):
            os.remove(row["file_path"])
    except Exception as e:
        logger.warning(f"Could not delete file: {e}")
    
    # Delete from database
    await db.conn.execute(
        "DELETE FROM file_uploads WHERE user_id = ? AND file_id = ?",
        (user_id, file_id)
    )
    await db.conn.commit()
    
    return {"message": f"Document {file_id} deleted"}


@app.post("/chat/with-docs")
async def chat_with_documents(
    request: ChatRequest,
    document_ids: List[str] = []
):
    """
    Chat with specific documents as context.
    
    This allows users to select which uploaded documents
    should be used as context for the conversation.
    """
    model = request.model or DEFAULT_MODEL
    
    # Fetch document contents
    doc_context_parts = []
    if document_ids:
        placeholders = ",".join("?" * len(document_ids))
        async with db.conn.execute(
            f"""SELECT filename, extracted_text FROM file_uploads 
                WHERE user_id = ? AND file_id IN ({placeholders})""",
            (request.user_id, *document_ids)
        ) as cursor:
            rows = await cursor.fetchall()
            
        for row in rows:
            if row["extracted_text"]:
                doc_context_parts.append(
                    f"[DOCUMENT: {row['filename']}]\n{row['extracted_text']}\n[END DOCUMENT]"
                )
    
    # Build messages
    messages = []
    system_content = None
    user_messages = []
    
    for msg in request.messages:
        if msg.role == "system":
            system_content = msg.content
        else:
            user_messages.append({"role": msg.role, "content": msg.content})
    
    # Build system prompt
    system_parts = []
    if system_content:
        system_parts.append(system_content)
    
    if request.include_memory:
        memory_context = await MemorySystem.get_memory_for_prompt(request.user_id)
        if memory_context:
            system_parts.append(f"\n\n--- USER CONTEXT ---\n{memory_context}")
    
    if doc_context_parts:
        system_parts.append(
            f"\n\n--- DOCUMENT CONTEXT ---\n"
            f"The user has provided the following documents for reference:\n\n"
            + "\n\n".join(doc_context_parts)
        )
    
    if system_parts:
        messages.append({"role": "system", "content": "".join(system_parts)})
    
    messages.extend(user_messages)
    
    # Get response
    response = await ollama.chat(messages, model, stream=False)
    assistant_content = response.get("message", {}).get("content", "")
    
    # Save to history
    if user_messages:
        last_user = next((m for m in reversed(user_messages) if m["role"] == "user"), None)
        if last_user:
            await ChatHistory.save_message(
                request.user_id,
                "user",
                last_user["content"],
                model,
                file_context=f"[Docs: {','.join(document_ids)}]" if document_ids else None
            )
    
    await ChatHistory.save_message(
        request.user_id,
        "assistant",
        assistant_content,
        model
    )
    
    return {
        "response": assistant_content,
        "model": model,
        "user_id": request.user_id,
        "documents_used": document_ids
    }


# -----------------------------------------------------------------------------
# IMAGE ANALYSIS INFO ENDPOINT
# -----------------------------------------------------------------------------

@app.get("/image/info")
async def image_analysis_info():
    """
    Get information about image analysis capabilities.
    
    Explains what models are available and how to set up
    local image analysis with an RTX 3060.
    """
    models = await ollama.list_models()
    multimodal_models = [m for m in models if any(
        x in m.lower() for x in ['llava', 'bakllava', 'moondream', 'obsidian']
    )]
    
    return {
        "image_support": IMAGE_SUPPORT,
        "available_multimodal_models": multimodal_models,
        "recommended_models": {
            "llava:7b": {
                "vram": "~5GB",
                "description": "Best quality for RTX 3060 (12GB). Good general image understanding.",
                "install": "ollama pull llava:7b"
            },
            "llava:13b": {
                "vram": "~8GB", 
                "description": "Higher quality, fits in 12GB VRAM. Better detail recognition.",
                "install": "ollama pull llava:13b"
            },
            "moondream": {
                "vram": "~2GB",
                "description": "Lightweight option. Fast but less capable.",
                "install": "ollama pull moondream"
            },
            "bakllava": {
                "vram": "~5GB",
                "description": "Alternative to LLaVA with good performance.",
                "install": "ollama pull bakllava"
            }
        },
        "rtx_3060_notes": {
            "vram": "12GB",
            "recommendation": "LLaVA 7B or 13B recommended for best quality/performance balance",
            "tip": "Close other GPU-intensive apps for best performance"
        },
        "fallback_behavior": "If no multimodal model is available, images are stored and metadata is returned. Install a multimodal model for analysis."
    }

# =============================================================================
# MAIN ENTRY POINT
# =============================================================================

if __name__ == "__main__":
    import uvicorn
    
    print("""
    ╔═══════════════════════════════════════════════════════════╗
    ║                    OwnGPT Backend                         ║
    ║              Local-First AI Assistant                     ║
    ╠═══════════════════════════════════════════════════════════╣
    ║  Core Endpoints:                                          ║
    ║    POST /chat          - Chat with AI                     ║
    ║    POST /upload/pdf    - Upload PDF documents             ║
    ║    POST /upload/image  - Upload images                    ║
    ║    GET  /history/{id}  - Get chat history                 ║
    ║    POST /memory        - Store user preferences           ║
    ║    GET  /memory/{id}   - Get user memories                ║
    ╠═══════════════════════════════════════════════════════════╣
    ║  Web Search (Opt-In):                                     ║
    ║    POST /web/search    - Search via DuckDuckGo            ║
    ║    POST /web/scrape    - Scrape approved URLs             ║
    ║    POST /web/chat      - Chat with web context (RAG)      ║
    ╠═══════════════════════════════════════════════════════════╣
    ║  Document Management:                                     ║
    ║    GET  /documents/{id}     - List user documents         ║
    ║    POST /chat/with-docs     - Chat with doc context       ║
    ║    GET  /image/info         - Image model info            ║
    ╚═══════════════════════════════════════════════════════════╝
    """)
    
    uvicorn.run(
        "app:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info"
    )
