#!/bin/bash

# Tunnel Overview Installation Script - Linux/macOS
# This script installs Node.js, npm dependencies, and builds the application

set -e  # Exit on error

echo "🚇 Tunnel Overview Installation Script"
echo "======================================"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

print_step() {
    echo -e "${BLUE}[STEP]${NC} $1"
}

# Check if Node.js is installed
check_nodejs() {
    print_step "Checking Node.js installation..."
    
    if command -v node &> /dev/null; then
        NODE_VERSION=$(node --version)
        print_status "Node.js is installed: $NODE_VERSION"
        
        # Check version (require Node.js 16+)
        MAJOR_VERSION=$(echo $NODE_VERSION | cut -d'.' -f1 | sed 's/v//')
        if [ "$MAJOR_VERSION" -lt 16 ]; then
            print_error "Node.js version 16 or higher is required. Current version: $NODE_VERSION"
            print_warning "Please update Node.js from: https://nodejs.org/"
            exit 1
        fi
    else
        print_error "Node.js is not installed"
        print_warning "Please install Node.js from: https://nodejs.org/"
        
        # Try to install via package manager
        if command -v brew &> /dev/null; then
            echo "Would you like to install Node.js via Homebrew? (y/n)"
            read -r response
            if [[ "$response" =~ ^[Yy]$ ]]; then
                brew install node
            else
                exit 1
            fi
        elif command -v apt &> /dev/null; then
            echo "Would you like to install Node.js via apt? (y/n)"
            read -r response
            if [[ "$response" =~ ^[Yy]$ ]]; then
                curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
                sudo apt-get install -y nodejs
            else
                exit 1
            fi
        else
            exit 1
        fi
    fi
}

# Check if npm is available
check_npm() {
    print_step "Checking npm installation..."
    
    if command -v npm &> /dev/null; then
        NPM_VERSION=$(npm --version)
        print_status "npm is installed: $NPM_VERSION"
    else
        print_error "npm is not installed"
        exit 1
    fi
}

# Install dependencies
install_dependencies() {
    print_step "Installing npm dependencies..."
    
    npm install
    
    if [ $? -eq 0 ]; then
        print_status "Dependencies installed successfully"
    else
        print_error "Failed to install dependencies"
        exit 1
    fi
}

# Build the application
build_application() {
    print_step "Building application..."
    
    # Determine the platform
    case "$(uname -s)" in
        Darwin*)    PLATFORM="mac";;
        Linux*)     PLATFORM="linux";;
        *)          print_error "Unsupported platform: $(uname -s)"; exit 1;;
    esac
    
    npm run build-$PLATFORM
    
    if [ $? -eq 0 ]; then
        print_status "Application built successfully for $PLATFORM"
        print_status "Built files are in the 'dist' directory"
    else
        print_error "Failed to build application"
        exit 1
    fi
}

# Create desktop shortcut (Linux)
create_linux_shortcut() {
    if [ "$(uname -s)" = "Linux" ]; then
        print_step "Creating desktop shortcut..."
        
        DESKTOP_FILE="$HOME/.local/share/applications/tunnel-overview.desktop"
        INSTALL_DIR="$(pwd)"
        
        mkdir -p "$HOME/.local/share/applications"
        
        cat > "$DESKTOP_FILE" << EOF
[Desktop Entry]
Version=1.0
Type=Application
Name=Tunnel Overview
Comment=Network tunnel management system tray application
Exec=$INSTALL_DIR/dist/linux-unpacked/tunnel-overview
Icon=$INSTALL_DIR/assets/icon.png
Terminal=false
StartupNotify=true
Categories=Network;
EOF
        
        chmod +x "$DESKTOP_FILE"
        print_status "Desktop shortcut created: $DESKTOP_FILE"
    fi
}

# Main installation process
main() {
    print_status "Starting installation process..."
    
    # Check if we're in the right directory
    if [ ! -f "package.json" ]; then
        print_error "package.json not found. Please run this script from the project root directory."
        exit 1
    fi
    
    check_nodejs
    check_npm
    install_dependencies
    build_application
    create_linux_shortcut
    
    echo ""
    print_status "✅ Installation completed successfully!"
    echo ""
    print_status "To start the application:"
    case "$(uname -s)" in
        Darwin*)    echo "  - Open the .dmg file in the dist directory and drag to Applications";;
        Linux*)     echo "  - Run: ./dist/linux-unpacked/tunnel-overview"
                   echo "  - Or use the desktop shortcut";;
    esac
    echo ""
    print_status "Configuration will be stored in: ~/.tunnel-overview/"
    print_status "Example scripts are available in the 'examples' directory"
}

# Run main function
main "$@"