# Tender Evaluation System - Frontend Startup Script
# Run this in Terminal 2

$projectDir = "c:\Users\hmnrh\OneDrive\Desktop\Tender-Enhance-System (1)\Tender-Enhance-System"
Set-Location $projectDir

Write-Host "Starting frontend on http://localhost:5000 ..." -ForegroundColor Green
pnpm --filter @workspace/tender-eval run dev
