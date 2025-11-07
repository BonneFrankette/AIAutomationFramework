# AI Automation Framework - Automated Setup Script (Windows PowerShell)
# This script automates the complete setup process

$ErrorActionPreference = "Stop"

Write-Host "🚀 AI Automation Framework - Automated Setup" -ForegroundColor Cyan
Write-Host "==============================================" -ForegroundColor Cyan
Write-Host ""

# Check prerequisites
Write-Host "📋 Checking prerequisites..." -ForegroundColor Yellow

# Check Node.js
try {
    $nodeVersion = node --version
    $nodeMajor = [int]($nodeVersion -replace 'v(\d+)\..*', '$1')
    if ($nodeMajor -lt 20) {
        Write-Host "❌ Node.js version must be 20 or higher" -ForegroundColor Red
        Write-Host "Current version: $nodeVersion" -ForegroundColor Red
        exit 1
    }
    Write-Host "✅ Node.js $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ Node.js is not installed" -ForegroundColor Red
    Write-Host "Please install Node.js 20+ from https://nodejs.org" -ForegroundColor Red
    exit 1
}

# Check pnpm
try {
    $pnpmVersion = pnpm --version
    Write-Host "✅ pnpm $pnpmVersion" -ForegroundColor Green
} catch {
    Write-Host "⚠️  pnpm not found. Installing..." -ForegroundColor Yellow
    npm install -g pnpm
    $pnpmVersion = pnpm --version
    Write-Host "✅ pnpm $pnpmVersion installed" -ForegroundColor Green
}

# Check Docker
try {
    $dockerVersion = docker --version
    Write-Host "✅ Docker installed" -ForegroundColor Green
} catch {
    Write-Host "❌ Docker is not installed" -ForegroundColor Red
    Write-Host "Please install Docker Desktop from https://www.docker.com/get-started" -ForegroundColor Red
    exit 1
}

# Check Docker Compose
try {
    docker-compose --version | Out-Null
    Write-Host "✅ Docker Compose installed" -ForegroundColor Green
} catch {
    Write-Host "❌ Docker Compose is not installed" -ForegroundColor Red
    exit 1
}

Write-Host ""

# Install dependencies
Write-Host "📦 Installing dependencies..." -ForegroundColor Yellow
pnpm install
Write-Host "✅ Dependencies installed" -ForegroundColor Green
Write-Host ""

# Start Docker services
Write-Host "🐳 Starting Docker services..." -ForegroundColor Yellow
docker-compose up -d

Write-Host "⏳ Waiting for services to be ready..." -ForegroundColor Yellow
Start-Sleep -Seconds 10

Write-Host "✅ Docker services running" -ForegroundColor Green
Write-Host ""

# Configure backend
Write-Host "⚙️  Configuring backend..." -ForegroundColor Yellow
Set-Location packages\backend

if (-Not (Test-Path .env)) {
    Copy-Item .env.example .env
    Write-Host "✅ Created .env file" -ForegroundColor Green

    # Generate random JWT secret
    $bytes = New-Object Byte[] 32
    [Security.Cryptography.RNGCryptoServiceProvider]::Create().GetBytes($bytes)
    $jwtSecret = [Convert]::ToBase64String($bytes)

    $envContent = Get-Content .env -Raw
    $envContent = $envContent -replace 'JWT_SECRET=.*', "JWT_SECRET=$jwtSecret"
    Set-Content .env $envContent

    Write-Host "✅ Generated JWT secret" -ForegroundColor Green
} else {
    Write-Host "⚠️  .env already exists, skipping" -ForegroundColor Yellow
}

Write-Host ""

# Setup database
Write-Host "🗄️  Setting up database..." -ForegroundColor Yellow
pnpm db:push
Write-Host "✅ Database schema created" -ForegroundColor Green
Write-Host ""

Set-Location ..\..

# Pull Ollama model (optional)
Write-Host "🤖 Setting up Ollama..." -ForegroundColor Yellow
$pullModel = Read-Host "Would you like to pull the llama3.2 model? (y/n)"

if ($pullModel -eq "y" -or $pullModel -eq "Y") {
    Write-Host "📥 Pulling llama3.2 model (this may take a few minutes)..." -ForegroundColor Yellow
    docker exec -it ai-automation-ollama ollama pull llama3.2
    Write-Host "✅ Ollama model ready" -ForegroundColor Green
} else {
    Write-Host "⚠️  Skipped Ollama model. You can pull it later with:" -ForegroundColor Yellow
    Write-Host "   docker exec -it ai-automation-ollama ollama pull llama3.2" -ForegroundColor White
}

Write-Host ""
Write-Host "==============================================" -ForegroundColor Cyan
Write-Host "🎉 Setup complete!" -ForegroundColor Green
Write-Host "==============================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "To start the development server:" -ForegroundColor Yellow
Write-Host "  pnpm dev" -ForegroundColor White
Write-Host ""
Write-Host "The API will be available at:" -ForegroundColor Yellow
Write-Host "  http://localhost:3000" -ForegroundColor White
Write-Host ""
Write-Host "To test the API:" -ForegroundColor Yellow
Write-Host "  curl http://localhost:3000/api/health" -ForegroundColor White
Write-Host ""
Write-Host "Useful commands:" -ForegroundColor Yellow
Write-Host "  - View logs: docker-compose logs -f"
Write-Host "  - Stop services: docker-compose down"
Write-Host "  - Database GUI: cd packages\backend; pnpm db:studio"
Write-Host ""
Write-Host "📖 Read QUICKSTART.md for more information" -ForegroundColor Cyan
Write-Host ""
