#!/bin/bash

# WireGuard Tunnel Example - Linux/macOS
# This script connects to a WireGuard VPN

# Configuration
INTERFACE_NAME="wg0"
CONFIG_FILE="/etc/wireguard/$INTERFACE_NAME.conf"

echo "Starting WireGuard tunnel..."
echo "Interface: $INTERFACE_NAME"
echo "Config file: $CONFIG_FILE"

# Check if WireGuard is installed
if ! command -v wg &> /dev/null; then
    echo "Error: WireGuard is not installed"
    echo "Please install WireGuard first:"
    echo "  Ubuntu/Debian: sudo apt install wireguard"
    echo "  macOS: brew install wireguard-tools"
    exit 1
fi

# Check if config file exists
if [ ! -f "$CONFIG_FILE" ]; then
    echo "Error: WireGuard config file not found: $CONFIG_FILE"
    echo "Please create a configuration file at $CONFIG_FILE"
    echo "Example config:"
    echo "[Interface]"
    echo "PrivateKey = YOUR_PRIVATE_KEY"
    echo "Address = 10.0.0.2/24"
    echo "DNS = 1.1.1.1"
    echo ""
    echo "[Peer]"
    echo "PublicKey = SERVER_PUBLIC_KEY"
    echo "Endpoint = your-server.example.com:51820"
    echo "AllowedIPs = 0.0.0.0/0"
    exit 1
fi

# Check if running as root (required for network interface management)
if [ "$EUID" -ne 0 ]; then
    echo "Error: This script must be run as root (use sudo)"
    exit 1
fi

echo "Bringing up WireGuard interface..."

# Start WireGuard interface
wg-quick up "$INTERFACE_NAME"

if [ $? -eq 0 ]; then
    echo "WireGuard tunnel established successfully"
    echo "Interface $INTERFACE_NAME is up"
    
    # Show interface status
    wg show "$INTERFACE_NAME"
    
    # Monitor the interface
    while ip link show "$INTERFACE_NAME" &> /dev/null; do
        sleep 60
        echo "WireGuard tunnel active on interface $INTERFACE_NAME"
        
        # Show peer status
        wg show "$INTERFACE_NAME" latest-handshakes
    done
    
    echo "WireGuard tunnel disconnected"
else
    echo "Failed to establish WireGuard tunnel"
    exit 1
fi

# Cleanup function
cleanup() {
    echo "Shutting down WireGuard interface..."
    wg-quick down "$INTERFACE_NAME"
}

# Set trap to cleanup on script exit
trap cleanup EXIT