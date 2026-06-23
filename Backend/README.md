# OwnGPT Backend

A privacy-focused, local-first AI backend that runs entirely on your machine. No data ever leaves your computer.

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           OwnGPT Backend                                │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────────────────┐  │
│  │   FastAPI    │    │    Ollama    │    │     SQLite Database      │  │
│  │   Server     │───▶│   (Local)    │    │   ┌──────────────────┐   │  │
│  │  Port 8000   │    │  Port 11434  │    │   │   user_memory    │   │  │
│  └──────────────┘    └──────────────┘    │   │   chat_history   │   │  │
│         │                                │   │   file_uploads   │   │  │
│         │                                │   └──────────────────┘   │  │
│         ▼                                └──────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │                        API Endpoints                             │  │
│  │  POST /chat         - AI conversations with memory context       │  │
│  │  POST /upload/pdf   - PDF text extraction                        │  │
│  │  POST /upload/image - Image processing (multimodal optional)     │  │
│  │  GET  /history/{id} - Retrieve conversation history              │  │
│  │  POST /memory       - Store user preferences/rules               │  │
│  │  GET  /memory/{id}  - Retrieve user memory                       │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

## Memory System Design

### Why SQLite?

1. **ACID Compliance**: Ensures data integrity even during crashes
2. **Zero Configuration**: No external database server required
3. **Single File Storage**: Easy backup (just copy `owngpt.db`)
4. **Concurrent Access**: Handles multiple requests safely
5. **Efficient Queries**: Indexed columns for fast lookups
6. **Local-Only**: Data never leaves your machine

### Memory Categories

| Category | Purpose | Example |
|----------|---------|---------|
| `preferences` | User preferences | `tone: formal`, `language: English` |
| `writing_style` | Output formatting | `format: bullet points`, `length: concise` |
| `rules` | Strict requirements | `compliance: strict govt docs`, `no-emojis: true` |
| `general` | Other context | `project: OwnGPT`, `role: developer` |

### Memory in Prompts

Memory is automatically injected into the system prompt:

```
[System Prompt from User]

--- USER CONTEXT ---
USER PREFERENCES:
- tone: formal
- language: English

WRITING STYLE:
- format: bullet points

RULES TO FOLLOW:
- compliance: strict govt docs

[User Messages...]
```

## Quick Start

### Prerequisites

1. **Python 3.10+**
2. **Ollama** running locally with models:
   ```bash
   ollama pull qwen2.5:14b
   ollama pull llama3.1:8b
   # Optional for image analysis:
   ollama pull llava
   ```

### Installation

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate (Windows)
.\venv\Scripts\activate

# Activate (Linux/Mac)
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

### Run the Server

```bash
python app.py
```

Server starts at `http://localhost:8000`

## API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

### Example Requests

#### Chat with Memory

```bash
curl -X POST http://localhost:8000/chat \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": "user123",
    "messages": [
      {"role": "system", "content": "You are a helpful assistant."},
      {"role": "user", "content": "Write a brief summary of AI."}
    ],
    "model": "qwen2.5:14b",
    "include_memory": true
  }'
```

#### Store Memory

```bash
curl -X POST http://localhost:8000/memory \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": "user123",
    "key": "tone",
    "value": "formal and professional",
    "category": "preferences"
  }'
```

#### Upload PDF

```bash
curl -X POST http://localhost:8000/upload/pdf \
  -F "file=@document.pdf" \
  -F "user_id=user123"
```

#### Upload Image

```bash
curl -X POST http://localhost:8000/upload/image \
  -F "file=@photo.jpg" \
  -F "user_id=user123" \
  -F "prompt=Describe this image"
```

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `OLLAMA_BASE_URL` | `http://localhost:11434` | Ollama server URL |
| `DEFAULT_MODEL` | `qwen2.5:14b` | Primary LLM model |
| `FALLBACK_MODEL` | `llama3.1:8b` | Fallback if primary unavailable |
| `DATABASE_PATH` | `./data/owngpt.db` | SQLite database location |
| `UPLOAD_DIR` | `./data/uploads` | File upload directory |
| `MAX_FILE_SIZE_MB` | `50` | Maximum upload size |
| `LOG_LEVEL` | `INFO` | Logging verbosity |

## Connecting Frontend via ngrok

### Setup ngrok

1. Install ngrok: https://ngrok.com/download
2. Authenticate: `ngrok config add-authtoken YOUR_TOKEN`

### Expose Backend

```bash
# In a separate terminal
ngrok http 8000
```

You'll get a URL like: `https://abc123.ngrok-free.app`

### Configure Frontend

Update your frontend API configuration:

```typescript
// frontend/lib/api.ts
const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

// For ngrok, set in .env.local:
// NEXT_PUBLIC_API_URL=https://abc123.ngrok-free.app
```

### Security Notes for ngrok

1. **Use ngrok authentication** for production
2. **Never expose** sensitive endpoints without auth
3. **Monitor** ngrok dashboard for suspicious activity
4. **Rotate URLs** regularly

## File Structure

```
backend/
├── app.py              # Main application
├── requirements.txt    # Python dependencies
├── .env.example        # Environment template
├── README.md           # This file
└── data/               # Created at runtime
    ├── owngpt.db       # SQLite database
    ├── owngpt.log      # Application logs
    └── uploads/        # Uploaded files
        └── {user_id}/  # Per-user directories
```

## Security Features

- ✅ Input validation on all endpoints
- ✅ File size limits (configurable)
- ✅ Path traversal prevention
- ✅ User ID sanitization
- ✅ No arbitrary URL fetching
- ✅ Local-only logging
- ✅ CORS configured for known origins

## Troubleshooting

### Ollama not connecting

```bash
# Check if Ollama is running
curl http://localhost:11434/api/tags

# Start Ollama if needed
ollama serve
```

### PDF extraction fails

```bash
# Ensure pymupdf is installed
pip install pymupdf
```

### Image processing fails

```bash
# Ensure pillow is installed
pip install pillow
```

## License

Private - All rights reserved.
