# OwnGPT - Private AI Assistant

A privacy-first, locally-run AI web application similar to ChatGPT. The AI runs locally via Ollama, ensuring your data never leaves your computer.

![OwnGPT](https://img.shields.io/badge/AI-Local-green) ![Next.js](https://img.shields.io/badge/Next.js-16-black) ![Tailwind](https://img.shields.io/badge/Tailwind-4-blue)

## Features

- 🔒 **Privacy First** - All AI processing happens locally on your machine
- 💬 **ChatGPT-style Interface** - Familiar, intuitive chat experience
- 🌙 **Dark Theme** - Beautiful glassmorphism design with Swiss design principles
- 📁 **File Uploads** - Support for images, PDFs, and documents
- 🧠 **Memory System** - AI remembers context across conversations
- ⚙️ **Customizable Personas** - Define custom system prompts and behaviors
- 📱 **Fully Responsive** - Works on desktop, tablet, and mobile
- ♿ **Accessible** - High contrast, focus states, keyboard navigation

## Prerequisites

1. **Node.js 18+** - [Download](https://nodejs.org/)
2. **Ollama** - [Download](https://ollama.ai/)
   - After installing, pull a model: `ollama pull llama2` (or any other model)

## Getting Started

### 1. Clone and Install

```bash
cd frontend
npm install
```

### 2. Configure Environment

Create a `.env.local` file (or copy from `.env.example`):

```env
# Backend API URL (via ngrok or local)
NEXT_PUBLIC_API_URL=http://localhost:3001

# Ollama API URL (local)
NEXT_PUBLIC_OLLAMA_URL=http://localhost:11434
```

### 3. Start Ollama

Make sure Ollama is running:

```bash
ollama serve
```

### 4. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Production Deployment

### Deploy to Vercel

1. Push your code to GitHub
2. Import the project in [Vercel](https://vercel.com)
3. Set environment variables in Vercel dashboard
4. Deploy!

```bash
npm run build  # Test production build locally
npm run start  # Start production server
```

### Using with ngrok (for remote backend access)

1. Install ngrok: `npm install -g ngrok`
2. Expose your local backend: `ngrok http 3001`
3. Update `NEXT_PUBLIC_API_URL` with the ngrok URL

## Project Structure

```
frontend/
├── app/
│   ├── globals.css      # Global styles & Tailwind theme
│   ├── layout.tsx       # Root layout with fonts
│   └── page.tsx         # Main page component
├── components/
│   ├── ChatInput.tsx    # Message input with attachments
│   ├── ChatMessages.tsx # Message list & empty state
│   ├── Header.tsx       # Top navigation bar
│   ├── Icons.tsx        # SVG icon components
│   ├── PersonaEditor.tsx# System prompt editor modal
│   ├── SettingsPanel.tsx# Settings slide-over panel
│   ├── SettingsToggle.tsx# Toggle switch components
│   ├── Sidebar.tsx      # Chat history sidebar
│   └── StatusBar.tsx    # Connection status indicators
├── context/
│   └── AppContext.tsx   # Global state management
├── lib/
│   ├── api.ts           # API client abstraction
│   ├── types.ts         # TypeScript interfaces
│   └── utils.ts         # Utility functions
└── public/              # Static assets
```

## Design System

- **Theme**: Dark mode with glassmorphism effects
- **Typography**: Inter font family
- **Colors**: 
  - Background: `#0a0a0a`
  - Foreground: `#fafafa`
  - Accent: `#3b82f6` (blue)
  - Glass: Semi-transparent white with blur
- **Effects**: Liquid glass buttons, smooth micro-interactions
- **Layout**: Responsive sidebar + main content area

## API Integration

The frontend is designed to work with:

1. **Ollama API** (localhost:11434) - For local AI inference
2. **Custom Backend** (configurable) - For user auth, chat persistence, etc.

All API calls are abstracted in `lib/api.ts` for easy modification.

## Contributing

1. Fork the repository
2. Create your feature branch: `git checkout -b feature/amazing-feature`
3. Commit your changes: `git commit -m 'Add amazing feature'`
4. Push to the branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

## License

MIT License - feel free to use this for your own projects!
