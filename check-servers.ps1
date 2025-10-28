# Pajis Tiffin - Server Status Check Script

Write-Host "=== Pajis Tiffin Development Environment Check ===" -ForegroundColor Cyan

# Check if Redis is running
Write-Host "`n1. Checking Redis..." -ForegroundColor Yellow
try {
    $redisContainer = docker ps --filter "name=redis" --format "table {{.Names}}\t{{.Status}}"
    if ($redisContainer -match "redis") {
        Write-Host "   ✅ Redis container is running" -ForegroundColor Green
    } else {
        Write-Host "   ❌ Redis container not found. Run: docker run -d --name redis-pajis -p 6379:6379 redis:alpine" -ForegroundColor Red
    }
} catch {
    Write-Host "   ❌ Docker not available or Redis not running" -ForegroundColor Red
}

# Check if servers are running on expected ports
Write-Host "`n2. Checking server ports..." -ForegroundColor Yellow

$webPort = Test-NetConnection -ComputerName localhost -Port 3000 -InformationLevel Quiet -ErrorAction SilentlyContinue
if ($webPort) {
    Write-Host "   ✅ Web server (port 3000) is running" -ForegroundColor Green
} else {
    Write-Host "   ❌ Web server (port 3000) not responding" -ForegroundColor Red
    Write-Host "   → Start with: cd apps/web && npm run dev" -ForegroundColor Gray
}

$apiPort = Test-NetConnection -ComputerName localhost -Port 4000 -InformationLevel Quiet -ErrorAction SilentlyContinue
if ($apiPort) {
    Write-Host "   ✅ API server (port 4000) is running" -ForegroundColor Green
} else {
    Write-Host "   ❌ API server (port 4000) not responding" -ForegroundColor Red
    Write-Host "   → Start with: cd apps/api && npm run dev" -ForegroundColor Gray
}

# Test API health endpoint if available
if ($apiPort) {
    Write-Host "`n3. Testing API health endpoint..." -ForegroundColor Yellow
    try {
        $healthResponse = Invoke-WebRequest -Uri "http://localhost:4000/api/health" -UseBasicParsing -TimeoutSec 5 -ErrorAction Stop
        if ($healthResponse.StatusCode -eq 200) {
            Write-Host "   ✅ API health check passed" -ForegroundColor Green
        }
    } catch {
        Write-Host "   ⚠️  API server responding but health check failed: $($_.Exception.Message)" -ForegroundColor Orange
    }
}

# Check if Stripe CLI is likely running (process check)
Write-Host "`n4. Checking Stripe CLI..." -ForegroundColor Yellow
$stripeProcess = Get-Process | Where-Object { $_.ProcessName -like "*stripe*" }
if ($stripeProcess) {
    Write-Host "   ✅ Stripe CLI process found" -ForegroundColor Green
} else {
    Write-Host "   ⚠️  Stripe CLI process not detected" -ForegroundColor Orange
    Write-Host "   → Start with: stripe listen --forward-to localhost:4000/api/payments/webhook" -ForegroundColor Gray
}

# Check environment files
Write-Host "`n5. Checking environment files..." -ForegroundColor Yellow

if (Test-Path "apps/api/.env") {
    Write-Host "   ✅ API .env file exists" -ForegroundColor Green
} else {
    Write-Host "   ❌ API .env file missing" -ForegroundColor Red
}

if (Test-Path "apps/web/.env.local") {
    Write-Host "   ✅ Web .env.local file exists" -ForegroundColor Green
} else {
    Write-Host "   ❌ Web .env.local file missing" -ForegroundColor Red
}

Write-Host "`n=== Next Steps ===" -ForegroundColor Cyan
if ($webPort -and $apiPort) {
    Write-Host "✅ Both servers are running! You can now:" -ForegroundColor Green
    Write-Host "   • Open http://localhost:3000 in your browser" -ForegroundColor White
    Write-Host "   • Follow the TESTING_GUIDE.md for manual testing" -ForegroundColor White
} else {
    Write-Host "⚠️  Start any missing servers and run this script again" -ForegroundColor Orange
}

Write-Host "`n=== Quick Start Commands ===" -ForegroundColor Cyan
Write-Host "# Terminal 1 - Start API server"
Write-Host "cd apps/api && npm run dev" -ForegroundColor Gray
Write-Host "`n# Terminal 2 - Start Web server"  
Write-Host "cd apps/web && npm run dev" -ForegroundColor Gray
Write-Host "`n# Terminal 3 - Start Stripe webhook forwarding"
Write-Host "stripe listen --forward-to localhost:4000/api/payments/webhook" -ForegroundColor Gray