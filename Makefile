.PHONY: dev up down logs build test clean

# Start development databases only
dev:
	docker-compose -f docker-compose.dev.yml up -d
	@echo "MongoDB and Redis started"
	@echo "Run services locally with npm run start:dev"

# Start all services in Docker
up:
	docker-compose up -d

# Stop all services
down:
	docker-compose down

# View logs
logs:
	docker-compose logs -f

# Build all images
build:
	docker-compose build

# Run tests
test:
	cd operator/backend && npm test
	cd rgs && npm test
	cd game/backend && npm test

# Clean up
clean:
	docker-compose down -v
	rm -rf operator/backend/node_modules
	rm -rf operator/frontend/node_modules
	rm -rf rgs/node_modules
	rm -rf game/backend/node_modules
	rm -rf game/frontend/node_modules

# Install all dependencies
install:
	cd operator/backend && npm install
	cd operator/frontend && npm install
	cd rgs && npm install
	cd game/backend && npm install
	cd game/frontend && npm install

# Build for production
build-prod:
	cd operator/backend && npm run build
	cd operator/frontend && npm run build
	cd rgs && npm run build
	cd game/backend && npm run build
	cd game/frontend && npm run build

# Help
help:
	@echo "Available commands:"
	@echo "  make dev      - Start databases for local development"
	@echo "  make up       - Start all services in Docker"
	@echo "  make down     - Stop all services"
	@echo "  make logs     - View service logs"
	@echo "  make build    - Build Docker images"
	@echo "  make test     - Run all tests"
	@echo "  make clean    - Clean up containers and node_modules"
	@echo "  make install  - Install all dependencies"
