#!/bin/bash

# AI Automation Framework - Automated Setup Script
# This script automates the complete setup process

set -e

echo "🚀 AI Automation Framework - Automated Setup"
echo "=============================================="
echo ""

# Color codes
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Check prerequisites
echo "📋 Checking prerequisites..."

if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js is not installed${NC}"
    echo "Please install Node.js 20+ from https://nodejs.org"
    exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 20 ]; then
    echo -e "${RED}❌ Node.js version must be 20 or higher${NC}"
    echo "Current version: $(node -v)"
    exit 1
fi
echo -e "${GREEN}✅ Node.js $(node -v)${NC}"

if ! command -v pnpm &> /dev/null; then
    echo -e "${YELLOW}⚠️  pnpm not found. Installing...${NC}"
    npm install -g pnpm
fi
echo -e "${GREEN}✅ pnpm $(pnpm -v)${NC}"

if ! command -v docker &> /dev/null; then
    echo -e "${RED}❌ Docker is not installed${NC}"
    echo "Please install Docker from https://www.docker.com/get-started"
    exit 1
fi
echo -e "${GREEN}✅ Docker $(docker -v | cut -d' ' -f3 | tr -d ',')${NC}"

if ! command -v docker-compose &> /dev/null; then
    echo -e "${RED}❌ Docker Compose is not installed${NC}"
    exit 1
fi
echo -e "${GREEN}✅ Docker Compose $(docker-compose -v | cut -d' ' -f4 | tr -d ',')${NC}"

echo ""

# Install dependencies
echo "📦 Installing dependencies..."
pnpm install
echo -e "${GREEN}✅ Dependencies installed${NC}"
echo ""

# Start Docker services
echo "🐳 Starting Docker services..."
docker-compose up -d

echo "⏳ Waiting for services to be ready..."
sleep 5

# Check if services are healthy
if docker-compose ps | grep -q "unhealthy"; then
    echo -e "${RED}❌ Some services are unhealthy${NC}"
    docker-compose ps
    exit 1
fi

echo -e "${GREEN}✅ Docker services running${NC}"
echo ""

# Configure backend
echo "⚙️  Configuring backend..."
cd packages/backend

if [ ! -f .env ]; then
    cp .env.example .env
    echo -e "${GREEN}✅ Created .env file${NC}"

    # Generate random JWT secret
    JWT_SECRET=$(openssl rand -base64 32 | tr -d '\n')
    if [ -n "$JWT_SECRET" ]; then
        sed -i "s/JWT_SECRET=.*/JWT_SECRET=$JWT_SECRET/" .env
        echo -e "${GREEN}✅ Generated JWT secret${NC}"
    fi
else
    echo -e "${YELLOW}⚠️  .env already exists, skipping${NC}"
fi

echo ""

# Setup database
echo "🗄️  Setting up database..."
pnpm db:push
echo -e "${GREEN}✅ Database schema created${NC}"
echo ""

cd ../..

# Pull Ollama model (optional)
echo "🤖 Setting up Ollama..."
echo "Would you like to pull the llama3.2 model? (y/n)"
read -r PULL_MODEL

if [ "$PULL_MODEL" = "y" ] || [ "$PULL_MODEL" = "Y" ]; then
    echo "📥 Pulling llama3.2 model (this may take a few minutes)..."
    docker exec -it ai-automation-ollama ollama pull llama3.2
    echo -e "${GREEN}✅ Ollama model ready${NC}"
else
    echo -e "${YELLOW}⚠️  Skipped Ollama model. You can pull it later with:${NC}"
    echo "   docker exec -it ai-automation-ollama ollama pull llama3.2"
fi

echo ""
echo "=============================================="
echo -e "${GREEN}🎉 Setup complete!${NC}"
echo "=============================================="
echo ""
echo "To start the development server:"
echo -e "${YELLOW}  pnpm dev${NC}"
echo ""
echo "The API will be available at:"
echo -e "${YELLOW}  http://localhost:3000${NC}"
echo ""
echo "To test the API:"
echo -e "${YELLOW}  curl http://localhost:3000/api/health${NC}"
echo ""
echo "Useful commands:"
echo "  - View logs: docker-compose logs -f"
echo "  - Stop services: docker-compose down"
echo "  - Database GUI: cd packages/backend && pnpm db:studio"
echo ""
echo "📖 Read QUICKSTART.md for more information"
echo ""
