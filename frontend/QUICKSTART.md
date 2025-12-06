# Quick Start Guide

Get the trial simulation frontend running in 3 minutes.

## Prerequisites

- Node.js 18+ installed
- Backend running on `http://localhost:8000`

## Steps

### 1. Install Dependencies

```bash
cd frontend
npm install
```

### 2. Start Development Server

```bash
npm run dev
```

### 3. Open Browser

Navigate to [http://localhost:3000](http://localhost:3000)

## Testing Without Backend

The frontend expects the backend to be running. If you see connection errors:

1. Make sure the backend is running on port 8000
2. Check that CORS is properly configured in the backend
3. Verify WebSocket connections are allowed

## Expected Behavior

1. **Landing Page**: Configure trial parameters
2. **Trial Page**: Real-time cross-examination with WebSocket
3. **Results Page**: Jury verdict and coaching feedback

## Troubleshooting

### Connection Failed

```
Failed to connect to the trial session.
```

**Solution**: Start the backend server first.

### WebSocket Error

```
WebSocket closed
```

**Solution**: Check backend logs and ensure WebSocket endpoint is available at `ws://localhost:8000/ws/{sessionId}`

### Build Errors

```bash
npm run build
```

If build fails, check:
- TypeScript errors with `npm run lint`
- Missing dependencies with `npm install`

## Production Deployment

```bash
npm run build
npm start
```

The app will be available on port 3000.

## Next Steps

- Customize trial parameters in `app/page.tsx`
- Add more speaker types in `app/trial/[sessionId]/page.tsx`
- Enhance coaching display in `app/results/[sessionId]/page.tsx`

---

Built with Next.js 16 and optimized for trial attorneys.
