# OpenVPN Tunnel Example - Windows PowerShell
# This script connects to an OpenVPN server using OpenVPN GUI or client

# Configuration
$ConfigFile = "C:\Path\To\Your\config.ovpn"
$OpenVPNPath = "C:\Program Files\OpenVPN\bin\openvpn.exe"
$LogFile = "$env:TEMP\openvpn-tunnel.log"

Write-Host "Starting OpenVPN tunnel..." -ForegroundColor Green
Write-Host "Config file: $ConfigFile" -ForegroundColor Yellow

# Check if config file exists
if (-not (Test-Path $ConfigFile)) {
    Write-Host "Error: OpenVPN config file not found: $ConfigFile" -ForegroundColor Red
    Write-Host "Please update the `$ConfigFile variable with the correct path" -ForegroundColor Yellow
    exit 1
}

# Check if OpenVPN is installed
if (-not (Test-Path $OpenVPNPath)) {
    Write-Host "Error: OpenVPN is not installed at: $OpenVPNPath" -ForegroundColor Red
    Write-Host "Please install OpenVPN from: https://openvpn.net/community-downloads/" -ForegroundColor Yellow
    Write-Host "Or update the `$OpenVPNPath variable if installed elsewhere" -ForegroundColor Yellow
    exit 1
}

Write-Host "Connecting to OpenVPN server..." -ForegroundColor Green
Write-Host "Log file: $LogFile" -ForegroundColor Yellow

try {
    # Start OpenVPN process
    $openVPNArgs = @(
        "--config", $ConfigFile,
        "--log", $LogFile
    )
    
    Write-Host "Executing: `"$OpenVPNPath`" $($openVPNArgs -join ' ')" -ForegroundColor Cyan
    
    $openVPNProcess = Start-Process -FilePath $OpenVPNPath -ArgumentList $openVPNArgs -NoNewWindow -PassThru
    
    # Wait for connection to establish
    Start-Sleep -Seconds 10
    
    if ($openVPNProcess.HasExited) {
        Write-Host "OpenVPN tunnel failed to start" -ForegroundColor Red
        if (Test-Path $LogFile) {
            Write-Host "Log contents:" -ForegroundColor Yellow
            Get-Content $LogFile -Tail 20
        }
        exit 1
    }
    
    Write-Host "OpenVPN tunnel established successfully (PID: $($openVPNProcess.Id))" -ForegroundColor Green
    
    # Monitor the connection
    do {
        Start-Sleep -Seconds 60
        
        # Check if process is still running
        if ($openVPNProcess.HasExited) {
            Write-Host "OpenVPN tunnel disconnected" -ForegroundColor Yellow
            break
        }
        
        Write-Host "OpenVPN tunnel active (PID: $($openVPNProcess.Id))" -ForegroundColor Green
        
        # Check log for connection status
        if (Test-Path $LogFile) {
            $logContent = Get-Content $LogFile -Tail 5
            $lastLine = $logContent | Select-Object -Last 1
            if ($lastLine -match "Initialization Sequence Completed") {
                Write-Host "Connection fully established" -ForegroundColor Green
            }
        }
        
    } while (-not $openVPNProcess.HasExited)
    
} catch {
    Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
} finally {
    # Cleanup
    if ($openVPNProcess -and -not $openVPNProcess.HasExited) {
        Write-Host "Stopping OpenVPN process..." -ForegroundColor Yellow
        $openVPNProcess.Kill()
    }
}