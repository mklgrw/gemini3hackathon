# Trial Simulation Frontend

AI-powered cross-examination training interface built with Next.js 16.

## Features

- Real-time WebSocket communication with backend
- Live courtroom transcript with multiple speakers
- Dynamic witness responses with objections and judge rulings
- Post-trial verdict and coaching analysis
- Optimized for performance and scalability

## Tech Stack

- **Next.js 16** - React framework with App Router
- **React 19** - Latest React features
- **TypeScript** - Type safety
- **Tailwind CSS** - Utility-first styling
- **WebSocket** - Real-time communication

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- Backend server running on `http://localhost:8000`

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build

```bash
npm run build
npm start
```

## Project Structure

```
frontend/
├── app/
│   ├── page.tsx              # Landing page - case configuration
│   ├── trial/
│   │   └── [sessionId]/
│   │       └── page.tsx      # Trial interface with WebSocket
│   ├── results/
│   │   └── [sessionId]/
│   │       └── page.tsx      # Verdict and coaching
│   ├── layout.tsx            # Root layout
│   └── globals.css           # Global styles
├── lib/
│   ├── api.ts                # Backend API client
│   └── utils.ts              # Utility functions
├── types/
│   └── index.ts              # TypeScript types
└── components/               # Reusable components (future)
```

## Environment Variables

No environment variables needed. Backend URL is configured in `lib/api.ts`.

## Key Features

### 1. Real-time Trial Simulation

WebSocket connection provides live updates from:
- Witness responses
- Opposing counsel objections
- Judge rulings

### 2. Intelligent UI

- Color-coded speakers for clarity
- Auto-scrolling transcript
- Loading states during AI processing
- Connection status indicators

### 3. Performance Optimized

- Minimal re-renders with proper state management
- Efficient WebSocket handling
- Optimized for production deployment

## API Integration

The frontend communicates with the FastAPI backend via:

- **REST**: Session creation and verdict retrieval
- **WebSocket**: Real-time trial interaction

See `lib/api.ts` for implementation details.

## Built for Trial Attorneys

Designed with performance and simplicity in mind. Clean code, type-safe, and easy to maintain.
