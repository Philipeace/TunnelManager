# Tunnel Overview Installation Script - Windows PowerShell
# This script installs Node.js, npm dependencies, and builds the application

param(
    [switch]$SkipNodeCheck,
    [switch]$BuildOnly
)

# Set error action preference
$ErrorActionPreference = "Stop"

Write-Host "🚇 Tunnel Overview Installation Script" -ForegroundColor Cyan
Write-Host "======================================" -ForegroundColor Cyan

# Function to print colored output
function Write-Status {
    param([string]$Message)
    Write-Host "[INFO] $Message" -ForegroundColor Green
}

function Write-Warning {
    param([string]$Message)
    Write-Host "[WARN] $Message" -ForegroundColor Yellow
}

function Write-Error {
    param([string]$Message)
    Write-Host "[ERROR] $Message" -ForegroundColor Red
}

function Write-Step {
    param([string]$Message)
    Write-Host "[STEP] $Message" -ForegroundColor Blue
}

# Check if Node.js is installed
function Test-NodeJS {
    Write-Step "Checking Node.js installation..."
    
    try {
        $nodeVersion = node --version 2>$null
        if ($nodeVersion) {
            Write-Status "Node.js is installed: $nodeVersion"
            
            # Check version (require Node.js 16+)
            $majorVersion = [int]($nodeVersion -replace 'v', '' -split '\.')[0]
            if ($majorVersion -lt 16) {
                Write-Error "Node.js version 16 or higher is required. Current version: $nodeVersion"
                Write-Warning "Please update Node.js from: https://nodejs.org/"
                exit 1
            }
            return $true
        }
    } catch {
        # Node.js not found
    }
    
    Write-Error "Node.js is not installed"
    Write-Warning "Please install Node.js from: https://nodejs.org/"
    
    # Try to install via winget or chocolatey
    if (Get-Command winget -ErrorAction SilentlyContinue) {
        $response = Read-Host "Would you like to install Node.js via winget? (y/n)"
        if ($response -match '^[Yy]$') {
            winget install OpenJS.NodeJS
            return $true
        }
    } elseif (Get-Command choco -ErrorAction SilentlyContinue) {
        $response = Read-Host "Would you like to install Node.js via Chocolatey? (y/n)"
        if ($response -match '^[Yy]$') {
            choco install nodejs
            return $true
        }
    }
    
    Write-Error "Please install Node.js manually and run this script again"
    exit 1
}

# Check if npm is available
function Test-NPM {
    Write-Step "Checking npm installation..."
    
    try {
        $npmVersion = npm --version 2>$null
        if ($npmVersion) {
            Write-Status "npm is installed: $npmVersion"
            return $true
        }
    } catch {
        # npm not found
    }
    
    Write-Error "npm is not installed"
    exit 1
}

# Install dependencies
function Install-Dependencies {
    Write-Step "Installing npm dependencies..."
    
    try {
        npm install
        Write-Status "Dependencies installed successfully"
    } catch {
        Write-Error "Failed to install dependencies: $($_.Exception.Message)"
        exit 1
    }
}

# Build the application
function Build-Application {
    Write-Step "Building application for Windows..."
    
    try {
        npm run build-win
        Write-Status "Application built successfully for Windows"
        Write-Status "Built files are in the 'dist' directory"
        
        # Check if installer was created
        $installerPath = Get-ChildItem -Path "dist" -Filter "*.exe" | Select-Object -First 1
        if ($installerPath) {
            Write-Status "Windows installer created: $($installerPath.FullName)"
        }
        
    } catch {
        Write-Error "Failed to build application: $($_.Exception.Message)"
        exit 1
    }
}

# Create start menu shortcut
function New-StartMenuShortcut {
    Write-Step "Creating Start Menu shortcut..."
    
    try {
        $startMenuPath = "$env:APPDATA\Microsoft\Windows\Start Menu\Programs"
        $shortcutPath = "$startMenuPath\Tunnel Overview.lnk"
        $targetPath = Join-Path (Get-Location) "dist\win-unpacked\tunnel-overview.exe"
        
        if (Test-Path $targetPath) {
            $shell = New-Object -ComObject WScript.Shell
            $shortcut = $shell.CreateShortcut($shortcutPath)
            $shortcut.TargetPath = $targetPath
            $shortcut.WorkingDirectory = Split-Path $targetPath
            $shortcut.Description = "Network tunnel management system tray application"
            $shortcut.Save()
            
            Write-Status "Start Menu shortcut created: $shortcutPath"
        } else {
            Write-Warning "Built executable not found at: $targetPath"
        }
    } catch {
        Write-Warning "Failed to create Start Menu shortcut: $($_.Exception.Message)"
    }
}

# Register for auto-start (optional)
function Register-AutoStart {
    $response = Read-Host "Would you like Tunnel Overview to start automatically with Windows? (y/n)"
    if ($response -match '^[Yy]$') {
        Write-Step "Registering for auto-start..."
        
        try {
            $autoStartPath = "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\Startup\Tunnel Overview.lnk"
            $targetPath = Join-Path (Get-Location) "dist\win-unpacked\tunnel-overview.exe"
            
            if (Test-Path $targetPath) {
                $shell = New-Object -ComObject WScript.Shell
                $shortcut = $shell.CreateShortcut($autoStartPath)
                $shortcut.TargetPath = $targetPath
                $shortcut.WorkingDirectory = Split-Path $targetPath
                $shortcut.Save()
                
                Write-Status "Auto-start registered successfully"
            }
        } catch {
            Write-Warning "Failed to register auto-start: $($_.Exception.Message)"
        }
    }
}

# Main installation process
function Start-Installation {
    Write-Status "Starting installation process..."
    
    # Check if we're in the right directory
    if (-not (Test-Path "package.json")) {
        Write-Error "package.json not found. Please run this script from the project root directory."
        exit 1
    }
    
    if (-not $SkipNodeCheck) {
        Test-NodeJS
        Test-NPM
    }
    
    if (-not $BuildOnly) {
        Install-Dependencies
    }
    
    Build-Application
    New-StartMenuShortcut
    Register-AutoStart
    
    Write-Host ""
    Write-Status "✅ Installation completed successfully!" -ForegroundColor Green
    Write-Host ""
    Write-Status "To start the application:"
    Write-Host "  - Use the Start Menu shortcut"
    Write-Host "  - Or run: .\dist\win-unpacked\tunnel-overview.exe"
    Write-Host "  - Or install using: .\dist\Tunnel Overview Setup.exe"
    Write-Host ""
    Write-Status "Configuration will be stored in: $env:USERPROFILE\.tunnel-overview\"
    Write-Status "Example scripts are available in the 'examples' directory"
}

# Run main function
try {
    Start-Installation
} catch {
    Write-Error "Installation failed: $($_.Exception.Message)"
    exit 1
}