# SSH Tunnel Example - Windows PowerShell
# This script creates an SSH tunnel to a remote server using OpenSSH (Windows 10/11)

# Configuration
$RemoteHost = "your-server.example.com"
$RemotePort = "22"
$LocalPort = "8080"
$RemoteServicePort = "80"
$Username = "your-username"

Write-Host "Starting SSH tunnel to $RemoteHost..." -ForegroundColor Green
Write-Host "Local port $LocalPort -> Remote port $RemoteServicePort" -ForegroundColor Yellow

try {
    # Check if OpenSSH is available
    if (-not (Get-Command ssh -ErrorAction SilentlyContinue)) {
        Write-Host "Error: SSH client not found. Please install OpenSSH." -ForegroundColor Red
        Write-Host "You can install it via: Add-WindowsCapability -Online -Name OpenSSH.Client" -ForegroundColor Yellow
        exit 1
    }

    # Create SSH tunnel
    # -L: Local port forwarding
    # -N: Don't execute remote commands
    $sshArgs = @(
        "-L", "$LocalPort`:localhost:$RemoteServicePort",
        "-N",
        "-p", $RemotePort,
        "$Username@$RemoteHost"
    )

    Write-Host "Executing: ssh $($sshArgs -join ' ')" -ForegroundColor Cyan
    
    # Start SSH process
    $sshProcess = Start-Process -FilePath "ssh" -ArgumentList $sshArgs -NoNewWindow -PassThru
    
    # Wait a moment for connection to establish
    Start-Sleep -Seconds 3
    
    if ($sshProcess.HasExited) {
        Write-Host "SSH tunnel failed to start" -ForegroundColor Red
        exit 1
    }
    
    Write-Host "SSH tunnel established successfully (PID: $($sshProcess.Id))" -ForegroundColor Green
    Write-Host "You can now access the remote service at http://localhost:$LocalPort" -ForegroundColor Cyan
    
    # Monitor the SSH process
    do {
        Start-Sleep -Seconds 60
        
        # Check if process is still running
        if ($sshProcess.HasExited) {
            Write-Host "SSH tunnel disconnected" -ForegroundColor Yellow
            break
        }
        
        Write-Host "Tunnel active (PID: $($sshProcess.Id))" -ForegroundColor Green
        
    } while (-not $sshProcess.HasExited)
    
} catch {
    Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}