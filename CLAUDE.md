# Claude Code Instructions - RGS Platform

## Project Overview

This is a complete Remote Gaming Server (RGS) platform consisting of three independent services:

1. **Operator (Casino Backend)** - Player wallet management and authentication
2. **RGS Platform** - Integration layer between games and operators
3. **Game Provider** - Game logic (Dice and Coin Flip games)

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        GAME FLOW                                 │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐       │
│  │   Operator   │───▶│     RGS      │───▶│    Game      │       │
│  │   Frontend   │    │   Platform   │    │   Backend    │       │
│  │  (Port 5556) │    │  (Port 3000) │    │  (Port 4000) │       │
│  └──────────────┘    └──────────────┘    └──────────────┘       │
│         │                   │                   │                │
│         ▼                   ▼                   ▼                │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐       │
│  │   Operator   │    │   MongoDB    │    │    Game      │       │
│  │   Backend    │    │    Redis     │    │   Frontend   │       │
│  │  (Port 5555) │    │              │    │  (Port 4001) │       │
│  └──────────────┘    └──────────────┘    └──────────────┘       │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

## Technology Stack

- **Backend**: NestJS, TypeScript
- **Frontend**: React, Vite, TypeScript
- **Database**: MongoDB
- **Cache**: Redis
- **Containerization**: Docker, Docker Compose

## Project Structure

```
project/
├── operator/
│   ├── backend/          # NestJS - Wallet API
│   │   └── src/
│   │       ├── wallet/   # Wallet endpoints
│   │       ├── player/   # Player management
│   │       ├── transaction/ # Transaction history
│   │       └── common/   # HMAC guard
│   └── frontend/         # React - Casino UI
├── rgs/                  # NestJS - RGS Platform
│   └── src/
│       ├── session/      # Session management
│       ├── transaction/  # RGS transactions
│       ├── adapter/      # Operator adapters
│       └── common/       # Redis service
├── game/
│   ├── backend/          # NestJS - Game Logic
│   │   └── src/
│   │       ├── game/     # Game controllers
│   │       └── common/   # RGS client
│   └── frontend/         # React - Game UI
├── docker-compose.yml
├── CLAUDE.md
└── README.md
```

## API Contracts

### Operator Wallet API (Port 5555)

```typescript
// POST /api/wallet/authenticate
// Headers: X-Signature (HMAC-SHA256)
Request:  { token: string }
Response: { userId: string, balance: number, currency: string }

// POST /api/wallet/bet
// Headers: X-Signature (HMAC-SHA256)
Request:  { sessionId: string, amount: number, transactionId: string, roundId: string }
Response: { balance: number, transactionId: string }

// POST /api/wallet/win
// Headers: X-Signature (HMAC-SHA256)
Request:  { sessionId: string, amount: number, transactionId: string, roundId: string }
Response: { balance: number, transactionId: string }

// POST /api/wallet/rollback
// Headers: X-Signature (HMAC-SHA256)
Request:  { sessionId: string, transactionId: string, originalTransactionId: string }
Response: { balance: number }
```

### RGS Platform API (Port 3000)

```typescript
// POST /rgs/session/create
Request:  { token: string, gameCode: string, operatorCode: string }
Response: { sessionId: string, balance: number, currency: string }

// POST /rgs/transaction/bet
Request:  { sessionId: string, amount: number, roundId: string }
Response: { success: boolean, balance: number, transactionId: string }

// POST /rgs/transaction/win
Request:  { sessionId: string, amount: number, roundId: string }
Response: { success: boolean, balance: number, transactionId: string }

// POST /rgs/transaction/rollback
Request:  { sessionId: string, originalTransactionId: string }
Response: { success: boolean, balance: number }
```

### Game Provider API (Port 4000)

```typescript
// POST /game/dice/init
Request:  { token: string, operator?: string }
Response: { sessionId: string, balance: number, currency: string, availableBets: number[], gameInfo: { name: string, rtp: number } }

// POST /game/dice/play
Request:  { sessionId: string, betAmount: number, choice: "high" | "low" }
Response: { result: number, win: boolean, winAmount: number, balance: number, roundId: string }

// POST /game/coinflip/init
Request:  { token: string, operator?: string }
Response: { sessionId: string, balance: number, currency: string, availableBets: number[], gameInfo: { name: string, rtp: number } }

// POST /game/coinflip/play
Request:  { sessionId: string, betAmount: number, choice: "heads" | "tails" }
Response: { result: string, win: boolean, winAmount: number, balance: number, roundId: string }
```

## Commands

### Development

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down

# Rebuild specific service
docker-compose build <service-name>
docker-compose up -d <service-name>
```

### Local Development (without Docker)

```bash
# Install dependencies for each service
cd operator/backend && npm install
cd operator/frontend && npm install
cd rgs && npm install
cd game/backend && npm install
cd game/frontend && npm install

# Start MongoDB and Redis locally, then:
# Terminal 1
cd operator/backend && npm run start:dev

# Terminal 2
cd operator/frontend && npm run dev

# Terminal 3
cd rgs && npm run start:dev

# Terminal 4
cd game/backend && npm run start:dev

# Terminal 5
cd game/frontend && npm run dev
```

## Key Features

### Security

- **HMAC Signature**: All Operator API requests require X-Signature header
- **Token-based Auth**: Player authentication via tokens
- **Session Management**: Sessions stored in Redis with TTL

### Idempotency

- Transactions use unique IDs to prevent duplicates
- Repeated requests return cached responses
- Redis-based idempotency key storage

### Reliability

- Retry mechanism for critical operations (win transactions)
- Automatic rollback on game errors
- MongoDB transactions for atomic operations

## Environment Variables

### Operator Backend
- `PORT` - Server port (default: 5555)
- `MONGODB_URI` - MongoDB connection string
- `HMAC_SECRET` - Secret key for HMAC validation

### RGS Platform
- `PORT` - Server port (default: 3000)
- `MONGODB_URI` - MongoDB connection string
- `REDIS_HOST` - Redis host
- `REDIS_PORT` - Redis port
- `OPERATOR_URL` - Operator backend URL
- `OPERATOR_SECRET` - HMAC secret for operator

### Game Backend
- `PORT` - Server port (default: 4000)
- `RGS_URL` - RGS platform URL

## Testing Checklist

1. **End-to-End Flow**
   - Open Casino UI → login/register
   - Click on game → game opens with balance
   - Place bet → balance decreases
   - Win/lose → balance updates correctly
   - Close game → balance synced in casino

2. **HMAC Validation**
   - Request without signature → 401
   - Wrong signature → 401
   - Correct signature → 200

3. **Idempotency**
   - Same bet twice → balance unchanged
   - Same win twice → balance unchanged

4. **Rollback**
   - Bet → balance decreases
   - Error → rollback → balance restored

5. **Session Expiry**
   - Create session → wait > TTL → operation fails
