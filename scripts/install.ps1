# install.ps1 - Instalación automática
param(
    [string]$dbPassword = "",
    [string]$dbHost = "localhost",
    [string]$dbPort = "5432",
    [string]$dbName = "inventario_db",
    [string]$adminEmail = "",
    [string]$adminPassword = "",
    [string]$adminName = "Administrador"
)

$ErrorActionPreference = "Stop"
$currentPath = Get-Location

if (-not $adminEmail) { $adminEmail = Read-Host "Correo del administrador" }
if (-not $adminPassword) {
    $securePassword = Read-Host "Contraseña del administrador (mínimo 12 caracteres)" -AsSecureString
    $credential = [PSCredential]::new("admin", $securePassword)
    $adminPassword = $credential.GetNetworkCredential().Password
}
if ($adminPassword.Length -lt 12) { throw "La contraseña del administrador debe tener al menos 12 caracteres." }
if (-not $dbPassword) {
    $secureDbPassword = Read-Host "Contraseña de PostgreSQL" -AsSecureString
    $dbCredential = [PSCredential]::new("postgres", $secureDbPassword)
    $dbPassword = $dbCredential.GetNetworkCredential().Password
}
$adminPassword = $adminPassword.Replace("%", "%25").Replace("@", "%40").Replace(":", "%3A").Replace("/", "%2F").Replace("#", "%23").Replace("?", "%3F")
$jwtBytes = New-Object byte[] 48
$rng = [Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($jwtBytes)
$jwtSecret = [Convert]::ToBase64String($jwtBytes)
$rng.Dispose()

Write-Host "=== INSTALACIÓN AUTOMÁTICA ===" -ForegroundColor Cyan
Write-Host "Este script instalará todas las dependencias y configurará la base de datos" -ForegroundColor Yellow

# 1. Configurar backend
Write-Host "`n1. Configurando Backend..." -ForegroundColor Green
Set-Location "$currentPath\backend"

# Crear .env
$envContent = @"
# Database
DATABASE_URL="postgresql://postgres:$dbPassword@$dbHost:$dbPort/$dbName?schema=public"

# JWT
JWT_SECRET="$jwtSecret"

# Server
PORT=3000
NODE_ENV=development

# App
APP_NAME="Sistema de Inventario Casa Renta"
"@

$envContent | Out-File -FilePath ".env" -Encoding UTF8
Write-Host "   ✓ Archivo .env creado" -ForegroundColor Green

# Instalar dependencias
Write-Host "   Instalando dependencias de Node.js..." -ForegroundColor Yellow
npm install
if ($LASTEXITCODE -ne 0) {
    Write-Host "   ✗ Error instalando dependencias" -ForegroundColor Red
    exit 1
}
Write-Host "   ✓ Dependencias instaladas" -ForegroundColor Green

# Generar cliente Prisma
Write-Host "   Generando cliente Prisma..." -ForegroundColor Yellow
npx prisma generate
Write-Host "   ✓ Cliente Prisma generado" -ForegroundColor Green

# 2. Configurar frontend
Write-Host "`n2. Configurando Frontend..." -ForegroundColor Green
Set-Location "$currentPath\frontend"

# Crear imágenes por defecto (placeholders)
$logoContent = [Convert]::FromBase64String("iVBORw0KGgoAAAANSUhEUgAAAIAAAACACAYAAADDPmHLAAAACXBIWXMAAAsTAAALEwEAmpwYAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAgSURBVHgB7cEBAQAAAIIg/69uSEABAAAAAAAAAAAAAAAAAADg9gG6qgABgN3QIQAAAABJRU5ErkJggg==")
[IO.File]::WriteAllBytes("$currentPath\frontend\img\logo.png", $logoContent)
Write-Host "   ✓ Logo placeholder creado" -ForegroundColor Green

# 3. Crear scripts de utilidad
Write-Host "`n3. Creando scripts de utilidad..." -ForegroundColor Green
Set-Location "$currentPath\scripts"

# Script de inicio
$startScript = @"
@echo off
echo ========================================
echo    SISTEMA DE INVENTARIO - CASA RENTA
echo ========================================
echo.
echo 1. Iniciando PostgreSQL...
echo    (Asegúrate que PostgreSQL esté corriendo)
echo.
echo 2. Iniciando Backend API...
start cmd /k "cd /d "$currentPath\backend" && npm run start:dev"
echo.
echo 3. Abriendo Frontend...
start "" "$currentPath\frontend\index.html"
echo.
echo 4. Crea el administrador desde backend con npm run admin:create
echo 5. Abre el frontend desde un servidor web HTTPS
pause
"@

$startScript | Out-File -FilePath "start-system.bat" -Encoding ASCII
Write-Host "   ✓ Script start-system.bat creado" -ForegroundColor Green

Write-Host "`n✅ INSTALACIÓN COMPLETADA" -ForegroundColor Cyan
Write-Host "`nPasos siguientes:" -ForegroundColor Yellow
Write-Host "1. Asegúrate que PostgreSQL esté corriendo" -ForegroundColor White
Write-Host "2. Ejecuta: .\scripts\start-system.bat" -ForegroundColor White
Write-Host "3. Crea el administrador con npm run admin:create en backend" -ForegroundColor White