#!/bin/bash

# SSH Tunnel Example - Linux/macOS
# This script creates an SSH tunnel to a remote server

# Configuration
REMOTE_HOST="your-server.example.com"
REMOTE_PORT="22"
LOCAL_PORT="8080"
REMOTE_SERVICE_PORT="80"
USERNAME="your-username"

echo "Starting SSH tunnel to $REMOTE_HOST..."
echo "Local port $LOCAL_PORT -> Remote port $REMOTE_SERVICE_PORT"

# Create SSH tunnel
# -L: Local port forwarding
# -N: Don't execute remote commands
# -f: Run in background
ssh -L $LOCAL_PORT:localhost:$REMOTE_SERVICE_PORT -N $USERNAME@$REMOTE_HOST -p $REMOTE_PORT

# Check if tunnel was established
if [ $? -eq 0 ]; then
    echo "SSH tunnel established successfully"
    echo "You can now access the remote service at http://localhost:$LOCAL_PORT"
    
    # Keep the script running to maintain the tunnel
    while true; do
        sleep 60
        # Check if SSH process is still running
        if ! pgrep -f "ssh.*$LOCAL_PORT:localhost:$REMOTE_SERVICE_PORT" > /dev/null; then
            echo "SSH tunnel disconnected"
            break
        fi
    done
else
    echo "Failed to establish SSH tunnel"
    exit 1
fi