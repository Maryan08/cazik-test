#!/bin/bash

echo "Starting RGS Platform Development Environment"
echo "=============================================="

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "Error: Docker is not running. Please start Docker first."
    exit 1
fi

# Start databases
echo "Starting MongoDB and Redis..."
docker-compose up -d mongodb redis

# Wait for databases to be ready
echo "Waiting for databases to be ready..."
sleep 5

echo ""
echo "Databases are running!"
echo ""
echo "To start the services locally, run in separate terminals:"
echo ""
echo "  # Terminal 1 - Operator Backend"
echo "  cd operator/backend && npm install && npm run start:dev"
echo ""
echo "  # Terminal 2 - Operator Frontend"
echo "  cd operator/frontend && npm install && npm run dev"
echo ""
echo "  # Terminal 3 - RGS Platform"
echo "  cd rgs && npm install && npm run start:dev"
echo ""
echo "  # Terminal 4 - Game Backend"
echo "  cd game/backend && npm install && npm run start:dev"
echo ""
echo "  # Terminal 5 - Game Frontend"
echo "  cd game/frontend && npm install && npm run dev"
echo ""
echo "Or to run everything in Docker:"
echo "  docker-compose up -d"
echo ""
echo "Access points:"
echo "  Casino UI:     http://localhost:5556"
echo "  Game UI:       http://localhost:4001"
echo "  Operator API:  http://localhost:5555/api/docs"
echo "  RGS API:       http://localhost:3000/api/docs"
echo "  Game API:      http://localhost:4000/api/docs"
