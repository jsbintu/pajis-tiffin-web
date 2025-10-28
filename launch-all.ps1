# Pajis Tiffin - Launch All Services
# This script starts the API and Web servers in background jobs

Write-Host "=== Launching Pajis Tiffin Services ===" -ForegroundColor Cyan
Write-Host ""

# Function to check if a port is in use
function Test-Port {
    param([int]$Port)
    $connection = Test-NetConnection -ComputerName localhost -Port $Port -InformationLevel Quiet -WarningAction SilentlyContinue -ErrorAction SilentlyContinue
    return $connection
}

# Function to stop existing jobs
function Stop-ExistingJobs {
    Write-Host "Checking for existing jobs..." -ForegroundColor Yellow
    $existingJobs = Get-Job | Where-Object { $_.Name -like "Pajis-*" }
    if ($existingJobs) {
        Write-Host "Stopping existing jobs..." -ForegroundColor Yellow
        $existingJobs | Stop-Job
        $existingJobs | Remove-Job
        Write-Host "Existing jobs stopped" -ForegroundColor Green
    }
}

# Stop existing jobs first
Stop-ExistingJobs

# Check if ports are already in use
if (Test-Port 4002) {
    Write-Host "Port 4002 (API) is already in use!" -ForegroundColor Red
    Write-Host "   Kill the process first" -ForegroundColor Gray
    Write-Host ""
}

if (Test-Port 3002) {
    Write-Host "Port 3002 (Web) is already in use!" -ForegroundColor Red
    Write-Host "   Kill the process first" -ForegroundColor Gray
    Write-Host ""
}

# Set working directory
$rootDir = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "Starting API Server (port 4002)..." -ForegroundColor Yellow
$apiJob = Start-Job -Name "Pajis-API" -ScriptBlock {
    param($dir)
    Set-Location $dir
    npx pnpm api:dev
} -ArgumentList $rootDir

Write-Host "API server job started (Job ID: $($apiJob.Id))" -ForegroundColor Green
Start-Sleep -Seconds 3

Write-Host ""
Write-Host "Starting Web Server (port 3002)..." -ForegroundColor Yellow
$webJob = Start-Job -Name "Pajis-Web" -ScriptBlock {
    param($dir)
    Set-Location $dir
    npx pnpm web:dev
} -ArgumentList $rootDir

Write-Host "Web server job started (Job ID: $($webJob.Id))" -ForegroundColor Green

Write-Host ""
Write-Host "Waiting for servers to start..." -ForegroundColor Yellow
Start-Sleep -Seconds 10

Write-Host ""
Write-Host "=== Server Status ===" -ForegroundColor Cyan

# Check if servers are responding
$apiRunning = Test-Port 4002
$webRunning = Test-Port 3002

if ($apiRunning) {
    Write-Host "API Server: http://localhost:4002/api" -ForegroundColor Green
} else {
    Write-Host "API Server: Not responding on port 4002" -ForegroundColor Red
    Write-Host "   Check logs with: Receive-Job -Name Pajis-API" -ForegroundColor Gray
}

if ($webRunning) {
    Write-Host "Web Server: http://localhost:3002" -ForegroundColor Green
} else {
    Write-Host "Web Server: Not responding on port 3002" -ForegroundColor Red
    Write-Host "   Check logs with: Receive-Job -Name Pajis-Web" -ForegroundColor Gray
}

Write-Host ""
Write-Host "=== Quick Commands ===" -ForegroundColor Cyan
Write-Host "View API logs:    Receive-Job -Name Pajis-API -Keep" -ForegroundColor White
Write-Host "View Web logs:    Receive-Job -Name Pajis-Web -Keep" -ForegroundColor White
Write-Host "Stop all servers: Get-Job | Where-Object { `$_.Name -like 'Pajis-*' } | Stop-Job" -ForegroundColor White
Write-Host "Check status:     Get-Job | Where-Object { `$_.Name -like 'Pajis-*' }" -ForegroundColor White

Write-Host ""
Write-Host "=== Ready to Use ===" -ForegroundColor Green
Write-Host "Open http://localhost:3002 in your browser!" -ForegroundColor Cyan
Write-Host ""
Write-Host "Note: Database connection errors are expected if PostgreSQL is not running." -ForegroundColor Yellow
Write-Host "      The frontend will still work for UI exploration." -ForegroundColor Yellow
