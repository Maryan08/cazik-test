# RGS Platform - Remote Gaming Server

A complete Remote Gaming Server platform with Casino Backend, RGS Integration Layer, and Game Provider.

## Quick Start

```bash
# Start all services with Docker
docker-compose up -d

# Open Casino UI
open http://localhost:5556
```

## Services

| Service | Port | Description |
|---------|------|-------------|
| Operator Frontend | 5556 | Casino UI (React) |
| Operator Backend | 5555 | Wallet API (NestJS) |
| RGS Platform | 3000 | Integration Layer (NestJS) |
| Game Backend | 4000 | Game Logic (NestJS) |
| Game Frontend | 4001 | Game UI (React) |
| MongoDB | 27017 | Database |
| Redis | 6379 | Session Cache |

## Architecture

```
┌────────────────┐     ┌────────────────┐     ┌────────────────┐
│    OPERATOR    │────▶│      RGS       │────▶│     GAME       │
│    (Casino)    │     │   (Platform)   │     │   (Provider)   │
└────────────────┘     └────────────────┘     └────────────────┘
       │                      │                      │
       ▼                      ▼                      ▼
   MongoDB              MongoDB + Redis          In-memory
```

## Game Flow

1. Player opens Casino UI (`http://localhost:5556`)
2. Player logs in (or registers new account)
3. Player clicks on a game (Dice or Coin Flip)
4. Casino creates token and opens Game UI in iframe
5. Game initializes session via RGS
6. Player places bet
7. Game processes bet through RGS → Operator
8. Game generates result (cryptographic RNG)
9. If win, game processes win through RGS → Operator
10. Player sees result and updated balance

## Games

### Dice Game
- Player chooses "high" (>50) or "low" (≤50)
- Random number 1-100 generated
- Win multiplier: 1.9x
- RTP: 96%

### Coin Flip
- Player chooses "heads" or "tails"
- Random coin flip
- Win multiplier: 1.9x
- RTP: 96%

## API Documentation

Swagger documentation available at:
- Operator API: `http://localhost:5555/api/docs`
- RGS API: `http://localhost:3000/api/docs`
- Game API: `http://localhost:4000/api/docs`

## Key Features

### Security
- **HMAC-SHA256 Signatures**: All RGS → Operator requests are signed
- **Session Management**: Redis-based with 30-minute TTL
- **Token Authentication**: Secure player authentication

### Reliability
- **Idempotency**: Duplicate requests return cached responses
- **Atomic Transactions**: MongoDB transactions for wallet operations
- **Retry Mechanism**: Automatic retry for win operations
- **Rollback Support**: Automatic rollback on errors

### Integration
- **Operator Adapter Pattern**: Easy to add new operators
- **iframe Integration**: Seamless game embedding
- **Balance Sync**: Real-time balance updates via postMessage

## Development

### Prerequisites
- Node.js 20+
- Docker & Docker Compose

### Local Development

```bash
# Start databases
docker-compose up mongodb redis -d

# Install dependencies
npm install --prefix operator/backend
npm install --prefix operator/frontend
npm install --prefix rgs
npm install --prefix game/backend
npm install --prefix game/frontend

# Start services (in separate terminals)
npm run start:dev --prefix operator/backend
npm run dev --prefix operator/frontend
npm run start:dev --prefix rgs
npm run start:dev --prefix game/backend
npm run dev --prefix game/frontend
```

### Environment Variables

Copy and modify as needed:

```env
# Operator Backend
PORT=5555
MONGODB_URI=mongodb://localhost:27017/operator
HMAC_SECRET=operator-secret-key

# RGS Platform
PORT=3000
MONGODB_URI=mongodb://localhost:27017/rgs
REDIS_HOST=localhost
REDIS_PORT=6379
OPERATOR_URL=http://localhost:5555
OPERATOR_SECRET=operator-secret-key

# Game Backend
PORT=4000
RGS_URL=http://localhost:3000
```

## Testing

### Manual Testing

1. **Login Flow**
   - Go to `http://localhost:5556`
   - Register new account or login
   - Verify balance shows 1000 USD

2. **Game Play**
   - Click on Dice or Coin Flip
   - Select bet amount
   - Make choice and observe result
   - Verify balance updates correctly

3. **HMAC Validation**
   ```bash
   # Without signature - should fail
   curl -X POST http://localhost:5555/api/wallet/authenticate \
     -H "Content-Type: application/json" \
     -d '{"token":"test"}'

   # With valid signature - should succeed
   # (signature must be computed from request body)
   ```

4. **Idempotency**
   - Place same bet twice with same roundId
   - Verify balance only decreases once

## Project Structure

```
├── operator/
│   ├── backend/           # NestJS - Wallet API
│   │   └── src/
│   │       ├── wallet/    # /api/wallet endpoints
│   │       ├── player/    # /api/players endpoints
│   │       ├── transaction/
│   │       └── common/    # HMAC guard
│   └── frontend/          # React - Casino UI
│
├── rgs/                   # NestJS - RGS Platform
│   └── src/
│       ├── session/       # /rgs/session endpoints
│       ├── transaction/   # /rgs/transaction endpoints
│       ├── adapter/       # Operator adapters
│       └── common/        # Redis service
│
├── game/
│   ├── backend/           # NestJS - Game Logic
│   │   └── src/
│   │       ├── game/      # /game endpoints
│   │       └── common/    # RGS client
│   └── frontend/          # React - Game UI
│
├── docker-compose.yml
├── CLAUDE.md              # AI instructions
└── README.md
```

## License

MIT
