# Tender Evaluation System - API Server Startup Script
# Run this in Terminal 1

$projectDir = "c:\Users\hmnrh\OneDrive\Desktop\Tender-Enhance-System (1)\Tender-Enhance-System"
Set-Location $projectDir

$env:DATABASE_URL = "postgresql://postgres:password@localhost:5432/tender_eval"
$env:JWT_SECRET   = "k-tendereval-admin-secret-key-change-in-production"
$env:PORT         = "8080"
$env:UPLOAD_DIR   = "./uploads"
$env:REPORTS_DIR  = "./reports"

Write-Host "Starting API server on http://localhost:8080 ..." -ForegroundColor Cyan
node --enable-source-maps artifacts/api-server/dist/index.mjs
