#!/bin/bash

# OpenVPN Tunnel Example - Linux/macOS
# This script connects to an OpenVPN server

# Configuration
CONFIG_FILE="/path/to/your/config.ovpn"
LOG_FILE="/tmp/openvpn-tunnel.log"

echo "Starting OpenVPN tunnel..."
echo "Config file: $CONFIG_FILE"

# Check if config file exists
if [ ! -f "$CONFIG_FILE" ]; then
    echo "Error: OpenVPN config file not found: $CONFIG_FILE"
    echo "Please update the CONFIG_FILE variable with the correct path"
    exit 1
fi

# Check if OpenVPN is installed
if ! command -v openvpn &> /dev/null; then
    echo "Error: OpenVPN is not installed"
    echo "Please install OpenVPN first:"
    echo "  Ubuntu/Debian: sudo apt install openvpn"
    echo "  macOS: brew install openvpn"
    exit 1
fi

# Create log file directory
mkdir -p "$(dirname "$LOG_FILE")"

echo "Connecting to OpenVPN server..."
echo "Log file: $LOG_FILE"

# Start OpenVPN connection
# --daemon: Run as daemon
# --writepid: Write process ID to file
# --log: Write log to file
openvpn --config "$CONFIG_FILE" --log "$LOG_FILE" --writepid /tmp/openvpn.pid --daemon

# Wait for connection to establish
sleep 5

# Check if OpenVPN process is running
if [ -f /tmp/openvpn.pid ] && kill -0 $(cat /tmp/openvpn.pid) 2>/dev/null; then
    echo "OpenVPN tunnel established successfully"
    echo "Process ID: $(cat /tmp/openvpn.pid)"
    
    # Monitor the connection
    while [ -f /tmp/openvpn.pid ] && kill -0 $(cat /tmp/openvpn.pid) 2>/dev/null; do
        sleep 60
        echo "OpenVPN tunnel active (PID: $(cat /tmp/openvpn.pid))"
    done
    
    echo "OpenVPN tunnel disconnected"
else
    echo "Failed to establish OpenVPN tunnel"
    echo "Check the log file for details: $LOG_FILE"
    exit 1
fi