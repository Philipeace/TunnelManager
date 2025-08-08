# 🚇 Tunnel Overview

A cross-platform system tray application for managing network tunnels on Windows, macOS, and Linux. Easily configure, switch between, and monitor tunnel connections with custom scripts and icons.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-lightgrey.svg)
![Electron](https://img.shields.io/badge/built%20with-Electron-47848f.svg)

## ✨ Features

- **Cross-Platform**: Works on Windows, macOS, and Linux
- **System Tray Integration**: Runs quietly in the background
- **Custom Scripts**: Support for `.sh` (Linux/macOS) and `.ps1` (Windows) tunnel scripts
- **Script Upload**: Upload and store tunnel scripts alongside configuration
- **Custom Icons**: Upload custom icons for each tunnel configuration
- **Connection Monitoring**: Real-time status monitoring and notifications
- **Easy Management**: Simple GUI for adding, editing, and removing tunnels
- **Multiple Tunnel Types**: SSH, OpenVPN, WireGuard, and custom tunnels
- **Auto-start**: Optional automatic startup with the operating system

## 🚀 Quick Start

### Installation

#### Option 1: Automated Installation

**Linux/macOS:**
```bash
chmod +x install.sh
./install.sh
```

**Windows (PowerShell as Administrator):**
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
.\install.ps1
```

#### Option 2: Manual Installation

1. **Install Node.js** (version 16 or higher) from [nodejs.org](https://nodejs.org/)

2. **Clone and build the application:**
   ```bash
   git clone <repository-url>
   cd tunnel-overview
   npm install
   
   # Build for your platform
   npm run build-win    # Windows
   npm run build-mac    # macOS
   npm run build-linux  # Linux
   ```

3. **Run the application:**
   - **Windows**: `dist\win-unpacked\tunnel-overview.exe`
   - **macOS**: Install the `.dmg` from the `dist` directory
   - **Linux**: `dist/linux-unpacked/tunnel-overview`

### First Run

1. The application will appear in your system tray
2. Right-click the tray icon to access the menu
3. Select "Add Tunnel" to configure your first tunnel
4. Choose a script file (`.sh` or `.ps1`) and optionally add a custom icon
5. Use the tray menu to connect/disconnect tunnels

## 📁 Project Structure

```
tunnel-overview/
├── src/
│   └── main.js           # Main Electron process
├── examples/             # Example tunnel scripts
│   ├── ssh-tunnel.sh     # SSH tunnel example (Linux/macOS)
│   ├── ssh-tunnel.ps1    # SSH tunnel example (Windows)
│   ├── openvpn-tunnel.sh # OpenVPN example (Linux/macOS)
│   ├── openvpn-tunnel.ps1# OpenVPN example (Windows)
│   ├── wireguard-tunnel.sh # WireGuard example (Linux/macOS)
│   └── README.md         # Examples documentation
├── assets/               # Application assets
├── install.sh           # Linux/macOS installation script
├── install.ps1          # Windows installation script
├── package.json          # Node.js dependencies and scripts
└── README.md            # This file
```

## 🔧 Configuration

### Configuration Location

- **Windows**: `%USERPROFILE%\.tunnel-overview\`
- **macOS**: `~/.tunnel-overview/`
- **Linux**: `~/.tunnel-overview/`

### Configuration Files

- `tunnels.json`: Tunnel configurations
- `icons/`: Custom tunnel icons storage  
- `scripts/`: Uploaded tunnel scripts storage

### Adding Tunnels

1. **Via GUI**: Right-click tray icon → "Add Tunnel"
2. **Manual**: Edit `~/.tunnel-overview/tunnels.json`

#### Script Options

When adding a tunnel, you have two options for providing scripts:

1. **Select Existing Script**: Reference a script file from anywhere on your system
2. **Upload New Script**: Upload a script file to be stored with the configuration

**Uploaded scripts are:**
- Stored in the `~/.tunnel-overview/scripts/` directory
- Automatically cleaned up when the tunnel is deleted
- Made executable on Unix-like systems (Linux/macOS)
- Managed entirely by the application

Example configuration:
```json
[
  {
    "id": "1234567890",
    "name": "My SSH Tunnel",
    "scriptPath": "/path/to/tunnel-script.sh",
    "iconPath": "/path/to/custom-icon.png",
    "isUploadedScript": false,
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
]
```

## 📝 Creating Tunnel Scripts

### Script Requirements

- **Linux/macOS**: Use `.sh` extension, include shebang (`#!/bin/bash`)
- **Windows**: Use `.ps1` extension
- **Long-running**: Scripts should keep running to maintain the tunnel
- **Error handling**: Include proper error checking and cleanup

### Example SSH Tunnel Script

**Linux/macOS (ssh-tunnel.sh):**
```bash
#!/bin/bash
REMOTE_HOST="server.example.com"
USERNAME="user"
LOCAL_PORT="8080"
REMOTE_PORT="80"

ssh -L $LOCAL_PORT:localhost:$REMOTE_PORT -N $USERNAME@$REMOTE_HOST
```

**Windows (ssh-tunnel.ps1):**
```powershell
$RemoteHost = "server.example.com"
$Username = "user"
$LocalPort = "8080"
$RemotePort = "80"

ssh -L "$LocalPort:localhost:$RemotePort" -N "$Username@$RemoteHost"
```

See the `examples/` directory for more detailed script examples.

## 🎛️ System Tray Menu

- **Status Display**: Shows current connection status
- **Tunnel List**: Quick access to all configured tunnels
- **Add Tunnel**: Configure new tunnel connections
- **Manage Tunnels**: Edit or remove existing tunnels
- **Open Config Folder**: Access configuration directory
- **Connect/Disconnect**: Control active tunnel
- **Quit**: Exit the application

## 🔒 Security Considerations

- **Script Security**: Only use trusted tunnel scripts
- **File Permissions**: Ensure proper permissions on configuration files
- **Authentication**: Use key-based authentication when possible
- **Network Security**: Verify tunnel endpoints and certificates
- **Regular Updates**: Keep the application and dependencies updated

## 🐛 Troubleshooting

### Common Issues

1. **Script not executing**:
   - Check file permissions
   - Verify script path is correct
   - Ensure required tools are installed

2. **Connection fails**:
   - Check network connectivity
   - Verify credentials and configuration
   - Review script output and logs

3. **Tray icon not appearing**:
   - Restart the application
   - Check system tray settings
   - Verify application isn't blocked by security software

### Log Files

- **Windows**: `%TEMP%\tunnel-overview.log`
- **macOS/Linux**: `/tmp/tunnel-overview.log`

### Getting Help

1. Check the `examples/` directory for script templates
2. Review the troubleshooting section in `examples/README.md`
3. Check application logs for error messages
4. Verify all prerequisites are installed

## 🛠️ Development

### Prerequisites

- Node.js 16 or higher
- npm or yarn
- Git

### Development Setup

```bash
git clone <repository-url>
cd tunnel-overview
npm install
npm start  # Run in development mode
```

### Build Commands

```bash
npm run build         # Build for current platform
npm run build-win     # Build for Windows
npm run build-mac     # Build for macOS
npm run build-linux   # Build for Linux
```

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📊 Supported Tunnel Types

- **SSH Tunnels**: Port forwarding and SOCKS proxies
- **OpenVPN**: Commercial and open-source VPN connections
- **WireGuard**: Modern VPN protocol
- **Custom Scripts**: Any tunnel type with custom implementation

## 🔄 Roadmap

- [ ] Built-in tunnel configuration wizard
- [ ] Connection health monitoring
- [ ] Bandwidth usage statistics
- [ ] Multiple simultaneous connections
- [ ] Import/export configurations
- [ ] Dark/light theme support