#Requires -Version 5.1
<#
.SYNOPSIS
  Baut die BJS-Verwaltung Electron-App als portables Windows-Verzeichnis + ZIP.

.DESCRIPTION
  Verwendet @electron/packager (kein Installer, kein Code-Signing, keine Symlink-Probleme).
  Ergebnis: dist\BJS-Verwaltung-win32-x64\BJS-Verwaltung.exe  (direkt ausführbar)
             dist\BJS-Verwaltung-win32-x64.zip                 (zum Verteilen)

.NOTES
  Node.js 18+ muss installiert sein.
  Beim ersten Bauen wird Electron heruntergeladen (~100 MB).
  Kein Installer nötig: Ordner einfach auf den Lehrer-PC kopieren.
#>

$ErrorActionPreference = 'Stop'
$ProjectDir = $PSScriptRoot
Push-Location $ProjectDir

Write-Host ""
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "  BJS Verwaltung – Electron Build" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""

# ── 1. Node.js prüfen ───────────────────────────────────────────────
Write-Host "[1/5] Prüfe Node.js ..." -ForegroundColor Yellow
$nodeVer = node --version
if ($LASTEXITCODE -ne 0) {
    Write-Error "Node.js nicht gefunden! Bitte von https://nodejs.org (LTS) installieren."
    Pop-Location; exit 1
}
Write-Host "      Node.js $nodeVer OK" -ForegroundColor Green

# ── 2. npm install ──────────────────────────────────────────────────
Write-Host "[2/5] npm install ..." -ForegroundColor Yellow
npm install --prefer-offline 2>&1 | Where-Object { $_ -notmatch '^npm warn' } | Write-Host
if ($LASTEXITCODE -ne 0) { Write-Error "npm install fehlgeschlagen!"; Pop-Location; exit 1 }
Write-Host "      Abhängigkeiten OK" -ForegroundColor Green

# ── 3. Alten Build bereinigen ───────────────────────────────────────
Write-Host "[3/5] Bereinige dist\ ..." -ForegroundColor Yellow
if (Test-Path "$ProjectDir\dist") {
    Remove-Item -Recurse -Force "$ProjectDir\dist"
}
New-Item -ItemType Directory -Path "$ProjectDir\dist" | Out-Null
Write-Host "      dist\ bereinigt" -ForegroundColor Green

# ── 4. Bauen mit @electron/packager ─────────────────────────────────
Write-Host "[4/5] @electron/packager ..." -ForegroundColor Yellow
Write-Host "      (Beim ersten Mal: Electron (~100 MB) wird heruntergeladen)" -ForegroundColor Gray

$packagerArgs = @(
    '.',
    'BJS-Verwaltung',
    '--platform=win32',
    '--arch=x64',
    '--out=dist',
    '--overwrite',
    '--ignore=smoke-test\.mjs',
    '--ignore=\.ps1$',
    '--ignore=playwright-core',
    '--ignore=electron-builder',
    '--ignore=node_modules[\\/]@electron[\\/]packager',
    '--prune=true'
)

npx electron-packager @packagerArgs
if ($LASTEXITCODE -ne 0) {
    Write-Error "electron-packager fehlgeschlagen!"
    Pop-Location; exit 1
}
Write-Host "      Build OK" -ForegroundColor Green

# ── 5. ZIP erstellen ─────────────────────────────────────────────────
Write-Host "[5/5] ZIP erstellen ..." -ForegroundColor Yellow
$appDir   = "$ProjectDir\dist\BJS-Verwaltung-win32-x64"
$zipFile  = "$ProjectDir\dist\BJS-Verwaltung-win32-x64.zip"

if (Test-Path $appDir) {
    Compress-Archive -Path $appDir -DestinationPath $zipFile -Force
    $sizeMB = [Math]::Round((Get-Item $zipFile).Length / 1MB, 0)
    Write-Host "      ZIP: $zipFile ($sizeMB MB)" -ForegroundColor Green
} else {
    Write-Host "      Kein Ausgabeordner gefunden – ZIP übersprungen." -ForegroundColor Gray
}

# ── Ergebnis ────────────────────────────────────────────────────────
Write-Host ""
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "  Build abgeschlossen!" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""

$exePath = "$appDir\BJS-Verwaltung.exe"
if (Test-Path $exePath) {
    Write-Host "  Portable-App:" -ForegroundColor White
    Write-Host "  $exePath" -ForegroundColor Green
    Write-Host ""
    Write-Host "  ZIP (zum Verteilen):" -ForegroundColor White
    Write-Host "  $zipFile" -ForegroundColor Green
    Write-Host ""
    Write-Host "  Verwendung: Ordner BJS-Verwaltung-win32-x64\ auf den" -ForegroundColor Gray
    Write-Host "  Lehrer-PC kopieren und BJS-Verwaltung.exe starten." -ForegroundColor Gray
    Write-Host "  (Beim ersten Start: 'Als Administrator ausführen' für automatische" -ForegroundColor Gray
    Write-Host "   Firewall-Freigabe beim Server-Start)" -ForegroundColor Gray
} else {
    Write-Host "  WARNUNG: exe nicht gefunden – prüfe Fehlerausgabe oben." -ForegroundColor Red
}

Write-Host ""
Pop-Location
