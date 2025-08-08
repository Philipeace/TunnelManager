const { app, Tray, Menu, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { execFile, spawn } = require('child_process');
const os = require('os');
const notifier = require('node-notifier');
const chokidar = require('chokidar');

class TunnelManager {
  constructor() {
    this.tray = null;
    this.configPath = path.join(os.homedir(), '.tunnel-overview');
    this.tunnelsConfigPath = path.join(this.configPath, 'tunnels.json');
    this.iconsPath = path.join(this.configPath, 'icons');
    this.scriptsPath = path.join(this.configPath, 'scripts');
    this.currentTunnel = null;
    this.tunnelProcess = null;
    this.tunnels = [];
    this.connectionStatus = 'disconnected';
    
    this.init();
  }

  async init() {
    // Ensure config directory exists
    if (!fs.existsSync(this.configPath)) {
      fs.mkdirSync(this.configPath, { recursive: true });
    }
    
    // Ensure icons directory exists
    if (!fs.existsSync(this.iconsPath)) {
      fs.mkdirSync(this.iconsPath, { recursive: true });
    }
    
    // Ensure scripts directory exists
    if (!fs.existsSync(this.scriptsPath)) {
      fs.mkdirSync(this.scriptsPath, { recursive: true });
    }

    // Load existing tunnels configuration
    this.loadTunnels();
    
    // Create system tray
    this.createTray();
    
    // Set up file watcher for config changes
    this.setupConfigWatcher();
    
    // Prevent app from closing when all windows are closed (system tray app)
    app.on('window-all-closed', (e) => {
      e.preventDefault();
    });
  }

  loadTunnels() {
    try {
      if (fs.existsSync(this.tunnelsConfigPath)) {
        const data = fs.readFileSync(this.tunnelsConfigPath, 'utf8');
        this.tunnels = JSON.parse(data);
      } else {
        this.tunnels = [];
        this.saveTunnels();
      }
    } catch (error) {
      console.error('Error loading tunnels configuration:', error);
      this.tunnels = [];
    }
  }

  saveTunnels() {
    try {
      fs.writeFileSync(this.tunnelsConfigPath, JSON.stringify(this.tunnels, null, 2));
    } catch (error) {
      console.error('Error saving tunnels configuration:', error);
    }
  }

  createTray() {
    // Create tray icon using the provided icon file
    const iconPath = this.getTrayIconPath();
    this.tray = new Tray(iconPath);
    
    this.updateTrayTooltip();
    this.updateTrayMenu();

    // Handle tray click
    this.tray.on('click', () => {
      this.updateTrayMenu();
    });
  }

  getTrayIconPath() {
    const { nativeImage } = require('electron');
    
    // Try to load the provided icon
    const iconPath = path.join(__dirname, '../assets/icon.png');
    
    if (fs.existsSync(iconPath)) {
      try {
        // Load the provided icon and resize for tray
        const image = nativeImage.createFromPath(iconPath);
        
        // Resize to appropriate size for system tray (16x16 on most systems)
        const resized = image.resize({ width: 16, height: 16 });
        
        // Apply status color overlay
        return this.applyStatusOverlay(resized);
      } catch (error) {
        console.error('Error loading icon:', error);
      }
    }
    
    // Fallback: create a simple colored icon
    return this.createFallbackIcon();
  }

  applyStatusOverlay(baseIcon) {
    const { nativeImage } = require('electron');
    
    try {
      // For now, just return the base icon
      // In the future, we could overlay a small status indicator
      return baseIcon;
    } catch (error) {
      console.error('Error applying status overlay:', error);
      return baseIcon;
    }
  }

  createFallbackIcon() {
    const { nativeImage } = require('electron');
    
    // Create a simple colored square as fallback
    const size = 16;
    const canvas = Buffer.alloc(size * size * 4); // RGBA
    
    const color = this.getStatusColorRGBA();
    
    for (let i = 0; i < size * size; i++) {
      const pixelIndex = i * 4;
      canvas[pixelIndex] = color.r;     // Red
      canvas[pixelIndex + 1] = color.g; // Green
      canvas[pixelIndex + 2] = color.b; // Blue
      canvas[pixelIndex + 3] = 255;     // Alpha
    }
    
    return nativeImage.createFromBuffer(canvas, { width: size, height: size });
  }

  getStatusColor() {
    switch (this.connectionStatus) {
      case 'connected': return '#00ff00';
      case 'connecting': return '#ffff00';
      case 'error': return '#ff0000';
      default: return '#808080';
    }
  }

  getStatusColorRGBA() {
    switch (this.connectionStatus) {
      case 'connected': return { r: 0, g: 255, b: 0 };
      case 'connecting': return { r: 255, g: 255, b: 0 };
      case 'error': return { r: 255, g: 0, b: 0 };
      default: return { r: 128, g: 128, b: 128 };
    }
  }

  updateTrayTooltip() {
    const tooltip = this.currentTunnel 
      ? `Tunnel Overview - ${this.currentTunnel.name} (${this.connectionStatus})`
      : `Tunnel Overview - ${this.connectionStatus}`;
    this.tray.setToolTip(tooltip);
  }

  updateTrayIcon() {
    if (this.tray) {
      const iconPath = this.getTrayIconPath();
      this.tray.setImage(iconPath);
    }
  }

  updateTrayMenu() {
    const menuTemplate = [
      {
        label: `Status: ${this.connectionStatus}`,
        enabled: false
      },
      {
        label: this.currentTunnel ? `Active: ${this.currentTunnel.name}` : 'No active tunnel',
        enabled: false
      },
      { type: 'separator' },
      ...this.createTunnelMenuItems(),
      { type: 'separator' },
      {
        label: 'Add Tunnel',
        click: () => this.showAddTunnelDialog()
      },
      {
        label: 'Manage Tunnels',
        click: () => this.showManageTunnelsWindow()
      },
      {
        label: 'Open Config Folder',
        click: () => shell.openPath(this.configPath)
      },
      { type: 'separator' },
      {
        label: this.currentTunnel ? 'Disconnect' : 'Connect',
        enabled: this.currentTunnel !== null || this.tunnels.length > 0,
        click: () => {
          if (this.currentTunnel) {
            this.disconnectTunnel();
          } else if (this.tunnels.length > 0) {
            this.connectTunnel(this.tunnels[0]);
          }
        }
      },
      { type: 'separator' },
      {
        label: 'Quit',
        click: () => {
          this.disconnectTunnel();
          app.quit();
        }
      }
    ];

    const contextMenu = Menu.buildFromTemplate(menuTemplate);
    this.tray.setContextMenu(contextMenu);
  }

  createTunnelMenuItems() {
    if (this.tunnels.length === 0) {
      return [{
        label: 'No tunnels configured',
        enabled: false
      }];
    }

    return this.tunnels.map(tunnel => ({
      label: tunnel.name,
      type: 'radio',
      checked: this.currentTunnel && this.currentTunnel.id === tunnel.id,
      click: () => {
        if (this.currentTunnel && this.currentTunnel.id === tunnel.id) {
          this.disconnectTunnel();
        } else {
          this.connectTunnel(tunnel);
        }
      }
    }));
  }

  async connectTunnel(tunnel) {
    if (this.currentTunnel) {
      await this.disconnectTunnel();
    }

    this.connectionStatus = 'connecting';
    this.currentTunnel = tunnel;
    this.updateTrayTooltip();
    this.updateTrayMenu();

    try {
      const scriptPath = tunnel.scriptPath;
      const isWindows = os.platform() === 'win32';
      
      if (!fs.existsSync(scriptPath)) {
        throw new Error(`Script file not found: ${scriptPath}`);
      }

      let command, args;
      
      if (scriptPath.endsWith('.ps1')) {
        command = 'powershell.exe';
        args = ['-ExecutionPolicy', 'Bypass', '-File', scriptPath];
      } else if (scriptPath.endsWith('.sh')) {
        command = isWindows ? 'bash' : 'sh';
        args = [scriptPath];
      } else {
        throw new Error('Unsupported script type. Use .ps1 or .sh files.');
      }

      this.tunnelProcess = spawn(command, args, {
        stdio: ['pipe', 'pipe', 'pipe'],
        shell: isWindows
      });

      this.tunnelProcess.on('error', (error) => {
        console.error('Tunnel process error:', error);
        this.connectionStatus = 'error';
        this.notifyUser('Tunnel Error', `Failed to start tunnel: ${error.message}`, 'error');
        this.updateTrayTooltip();
        this.updateTrayIcon();
        this.updateTrayMenu();
      });

      this.tunnelProcess.on('exit', (code) => {
        console.log(`Tunnel process exited with code ${code}`);
        if (this.connectionStatus !== 'disconnected') {
          this.connectionStatus = 'error';
          this.notifyUser('Tunnel Disconnected', `Tunnel ${tunnel.name} exited unexpectedly`, 'warn');
        }
        this.currentTunnel = null;
        this.tunnelProcess = null;
        this.updateTrayTooltip();
        this.updateTrayIcon();
        this.updateTrayMenu();
      });

      // Monitor for successful connection
      setTimeout(() => {
        if (this.tunnelProcess && !this.tunnelProcess.killed) {
          this.connectionStatus = 'connected';
          this.notifyUser('Tunnel Connected', `Successfully connected to ${tunnel.name}`, 'info');
          this.updateTrayTooltip();
          this.updateTrayIcon();
          this.updateTrayMenu();
        }
      }, 2000);

    } catch (error) {
      console.error('Error connecting tunnel:', error);
      this.connectionStatus = 'error';
      this.currentTunnel = null;
      this.notifyUser('Connection Failed', error.message, 'error');
      this.updateTrayTooltip();
      this.updateTrayIcon();
      this.updateTrayMenu();
    }
  }

  async disconnectTunnel() {
    if (this.tunnelProcess) {
      this.connectionStatus = 'disconnected';
      
      try {
        // Gracefully terminate the process
        this.tunnelProcess.kill('SIGTERM');
        
        // Force kill if not terminated within 5 seconds
        setTimeout(() => {
          if (this.tunnelProcess && !this.tunnelProcess.killed) {
            this.tunnelProcess.kill('SIGKILL');
          }
        }, 5000);
        
      } catch (error) {
        console.error('Error disconnecting tunnel:', error);
      }
      
      this.tunnelProcess = null;
    }
    
    this.currentTunnel = null;
    this.connectionStatus = 'disconnected';
    this.updateTrayTooltip();
    this.updateTrayIcon();
    this.updateTrayMenu();
  }

  notifyUser(title, message, type = 'info') {
    const iconPath = path.join(__dirname, '../assets/icon.png');
    const iconExists = fs.existsSync(iconPath);
    
    notifier.notify({
      title: title,
      message: message,
      icon: iconExists ? iconPath : undefined,
      sound: false,
      wait: false
    });
  }

  async showAddTunnelDialog() {
    // Ask user how they want to provide the script
    const scriptChoice = await dialog.showMessageBox({
      type: 'question',
      buttons: ['Select Existing Script', 'Upload New Script', 'Cancel'],
      defaultId: 0,
      title: 'Add Tunnel Script',
      message: 'How would you like to provide the tunnel script?',
      detail: 'You can select an existing script file or upload a new script to be stored with the configuration.'
    });

    if (scriptChoice.response === 2) {
      return; // User canceled
    }

    let scriptPath;
    let fileName;
    let isUploadedScript = false;

    if (scriptChoice.response === 1) {
      // Upload new script
      const uploadResult = await this.uploadScriptFile();
      if (!uploadResult) {
        return; // Upload canceled or failed
      }
      scriptPath = uploadResult.scriptPath;
      fileName = uploadResult.fileName;
      isUploadedScript = true;
    } else {
      // Select existing script
      const scriptResult = await dialog.showOpenDialog({
        title: 'Select Tunnel Script',
        filters: [
          { name: 'Script Files', extensions: ['sh', 'ps1'] },
          { name: 'Shell Scripts', extensions: ['sh'] },
          { name: 'PowerShell Scripts', extensions: ['ps1'] },
          { name: 'All Files', extensions: ['*'] }
        ],
        properties: ['openFile']
      });

      if (scriptResult.canceled || scriptResult.filePaths.length === 0) {
        return;
      }

      scriptPath = scriptResult.filePaths[0];
      fileName = path.basename(scriptPath, path.extname(scriptPath));
    }
    
    // Ask if user wants to add a custom icon
    const iconChoice = await dialog.showMessageBox({
      type: 'question',
      buttons: ['Use Default Icon', 'Select Custom Icon', 'Cancel'],
      defaultId: 0,
      title: 'Tunnel Icon',
      message: `Would you like to add a custom icon for "${fileName}"?`,
      detail: 'You can select a custom icon or use the default tunnel icon.'
    });

    if (iconChoice.response === 2) {
      return; // User canceled
    }

    let iconPath = null;
    
    if (iconChoice.response === 1) {
      // User wants to select a custom icon
      const iconResult = await dialog.showOpenDialog({
        title: 'Select Tunnel Icon',
        filters: [
          { name: 'Image Files', extensions: ['png', 'jpg', 'jpeg', 'ico', 'svg'] },
          { name: 'PNG Files', extensions: ['png'] },
          { name: 'Icon Files', extensions: ['ico'] },
          { name: 'All Files', extensions: ['*'] }
        ],
        properties: ['openFile']
      });

      if (!iconResult.canceled && iconResult.filePaths.length > 0) {
        const selectedIconPath = iconResult.filePaths[0];
        const iconExtension = path.extname(selectedIconPath);
        const iconFileName = `${Date.now()}_${fileName}${iconExtension}`;
        const destinationPath = path.join(this.iconsPath, iconFileName);
        
        try {
          // Copy the icon to the config directory
          fs.copyFileSync(selectedIconPath, destinationPath);
          iconPath = destinationPath;
        } catch (error) {
          console.error('Error copying icon:', error);
          this.notifyUser('Icon Error', 'Failed to copy icon file. Using default icon.', 'warn');
        }
      }
    }
    
    const tunnel = {
      id: Date.now().toString(),
      name: fileName,
      scriptPath: scriptPath,
      iconPath: iconPath,
      isUploadedScript: isUploadedScript,
      createdAt: new Date().toISOString()
    };

    this.tunnels.push(tunnel);
    this.saveTunnels();
    this.updateTrayMenu();
    
    this.notifyUser('Tunnel Added', `Added tunnel configuration: ${tunnel.name}`, 'info');
  }

  async uploadScriptFile() {
    // Select script file to upload
    const scriptResult = await dialog.showOpenDialog({
      title: 'Select Script to Upload',
      filters: [
        { name: 'Script Files', extensions: ['sh', 'ps1'] },
        { name: 'Shell Scripts', extensions: ['sh'] },
        { name: 'PowerShell Scripts', extensions: ['ps1'] },
        { name: 'All Files', extensions: ['*'] }
      ],
      properties: ['openFile']
    });

    if (scriptResult.canceled || scriptResult.filePaths.length === 0) {
      return null;
    }

    const sourceScriptPath = scriptResult.filePaths[0];
    const scriptExtension = path.extname(sourceScriptPath);
    const originalFileName = path.basename(sourceScriptPath, scriptExtension);

    // Ask for script name
    const nameChoice = await dialog.showMessageBox({
      type: 'question',
      buttons: ['Use Original Name', 'Enter Custom Name', 'Cancel'],
      defaultId: 0,
      title: 'Script Name',
      message: `Upload script: "${originalFileName}${scriptExtension}"`,
      detail: 'You can use the original filename or enter a custom name for this tunnel script.'
    });

    if (nameChoice.response === 2) {
      return null; // User canceled
    }

    let finalFileName = originalFileName;
    
    if (nameChoice.response === 1) {
      // TODO: In a full implementation, we'd show a text input dialog
      // For now, we'll use a simplified approach
      finalFileName = `custom_${Date.now()}`;
    }

    // Create unique filename to avoid conflicts
    const uniqueFileName = `${Date.now()}_${finalFileName}${scriptExtension}`;
    const destinationPath = path.join(this.scriptsPath, uniqueFileName);

    try {
      // Copy the script file to the scripts directory
      fs.copyFileSync(sourceScriptPath, destinationPath);
      
      // Make the script executable on Unix-like systems
      if (process.platform !== 'win32' && scriptExtension === '.sh') {
        try {
          fs.chmodSync(destinationPath, '755');
        } catch (chmodError) {
          console.warn('Could not make script executable:', chmodError);
        }
      }

      this.notifyUser('Script Uploaded', `Successfully uploaded script: ${finalFileName}`, 'info');
      
      return {
        scriptPath: destinationPath,
        fileName: finalFileName
      };
      
    } catch (error) {
      console.error('Error uploading script:', error);
      this.notifyUser('Upload Error', `Failed to upload script: ${error.message}`, 'error');
      return null;
    }
  }

  showManageTunnelsWindow() {
    // Create a simple management window
    const win = new BrowserWindow({
      width: 600,
      height: 400,
      title: 'Manage Tunnels',
      webPreferences: {
        nodeIntegration: true,
        contextIsolation: false
      }
    });

    const htmlContent = this.generateManagementHTML();
    win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(htmlContent)}`);
  }

  generateManagementHTML() {
    const tunnelsList = this.tunnels.map(tunnel => {
      const iconDisplay = tunnel.iconPath 
        ? `<img src="file://${tunnel.iconPath}" style="width: 32px; height: 32px; object-fit: cover; border-radius: 4px;" alt="Tunnel Icon">`
        : '<div style="width: 32px; height: 32px; background: #007acc; border-radius: 4px; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold;">T</div>';
      
      return `
        <div class="tunnel-item">
          <div style="display: flex; align-items: center; gap: 15px;">
            ${iconDisplay}
            <div style="flex: 1;">
              <h3 style="margin: 0 0 10px 0;">${tunnel.name}</h3>
              <p style="margin: 5px 0;"><strong>Script:</strong> ${path.basename(tunnel.scriptPath)}</p>
              <p style="margin: 5px 0;"><strong>Type:</strong> ${tunnel.isUploadedScript ? 'Uploaded Script' : 'External Script'}</p>
              ${tunnel.iconPath ? `<p style="margin: 5px 0;"><strong>Icon:</strong> ${path.basename(tunnel.iconPath)}</p>` : ''}
              <p style="margin: 5px 0;"><strong>Created:</strong> ${new Date(tunnel.createdAt).toLocaleString()}</p>
            </div>
            <div>
              <button onclick="editTunnel('${tunnel.id}')" style="margin-right: 10px;">Edit</button>
              <button onclick="deleteTunnel('${tunnel.id}')" class="delete-btn">Delete</button>
            </div>
          </div>
        </div>
      `;
    }).join('');

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Manage Tunnels</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 20px; }
          .tunnel-item { border: 1px solid #ccc; padding: 15px; margin: 10px 0; border-radius: 5px; }
          button { padding: 8px 16px; background: #007acc; color: white; border: none; border-radius: 3px; cursor: pointer; }
          button:hover { background: #005a9e; }
          .delete-btn { background: #dc3545; }
          .delete-btn:hover { background: #c82333; }
        </style>
      </head>
      <body>
        <h1>Tunnel Management</h1>
        <div id="tunnels">
          ${tunnelsList}
        </div>
        <script>
          const { ipcRenderer } = require('electron');
          
          function deleteTunnel(id) {
            if (confirm('Are you sure you want to delete this tunnel?')) {
              ipcRenderer.send('delete-tunnel', id);
              location.reload();
            }
          }
          
          function editTunnel(id) {
            ipcRenderer.send('edit-tunnel', id);
          }
        </script>
      </body>
      </html>
    `;
  }

  async editTunnelConfig(tunnelId) {
    const tunnel = this.tunnels.find(t => t.id === tunnelId);
    if (!tunnel) return;

    // Allow editing tunnel name
    const nameChoice = await dialog.showMessageBox({
      type: 'question',
      buttons: ['Keep Current Name', 'Change Name', 'Cancel'],
      defaultId: 0,
      title: 'Edit Tunnel Name',
      message: `Current name: "${tunnel.name}"`,
      detail: 'Would you like to change the tunnel name?'
    });

    if (nameChoice.response === 2) return; // Canceled

    if (nameChoice.response === 1) {
      // TODO: Implement name editing dialog
      // For now, we'll skip this feature
    }

    // Allow changing icon
    const iconChoice = await dialog.showMessageBox({
      type: 'question',
      buttons: ['Keep Current Icon', 'Change Icon', 'Remove Icon', 'Cancel'],
      defaultId: 0,
      title: 'Edit Tunnel Icon',
      message: tunnel.iconPath ? 'Current icon will be updated' : 'No current icon set',
      detail: 'What would you like to do with the tunnel icon?'
    });

    if (iconChoice.response === 3) return; // Canceled

    if (iconChoice.response === 1) {
      // Change icon
      const iconResult = await dialog.showOpenDialog({
        title: 'Select New Tunnel Icon',
        filters: [
          { name: 'Image Files', extensions: ['png', 'jpg', 'jpeg', 'ico', 'svg'] },
          { name: 'PNG Files', extensions: ['png'] },
          { name: 'Icon Files', extensions: ['ico'] },
          { name: 'All Files', extensions: ['*'] }
        ],
        properties: ['openFile']
      });

      if (!iconResult.canceled && iconResult.filePaths.length > 0) {
        const selectedIconPath = iconResult.filePaths[0];
        const iconExtension = path.extname(selectedIconPath);
        const iconFileName = `${Date.now()}_${tunnel.name}${iconExtension}`;
        const destinationPath = path.join(this.iconsPath, iconFileName);
        
        try {
          // Remove old icon if it exists
          if (tunnel.iconPath && fs.existsSync(tunnel.iconPath)) {
            fs.unlinkSync(tunnel.iconPath);
          }
          
          // Copy new icon
          fs.copyFileSync(selectedIconPath, destinationPath);
          tunnel.iconPath = destinationPath;
          
          this.saveTunnels();
          this.notifyUser('Icon Updated', `Updated icon for tunnel: ${tunnel.name}`, 'info');
        } catch (error) {
          console.error('Error updating icon:', error);
          this.notifyUser('Icon Error', 'Failed to update icon file.', 'error');
        }
      }
    } else if (iconChoice.response === 2) {
      // Remove icon
      if (tunnel.iconPath && fs.existsSync(tunnel.iconPath)) {
        try {
          fs.unlinkSync(tunnel.iconPath);
          tunnel.iconPath = null;
          this.saveTunnels();
          this.notifyUser('Icon Removed', `Removed icon for tunnel: ${tunnel.name}`, 'info');
        } catch (error) {
          console.error('Error removing icon:', error);
          this.notifyUser('Icon Error', 'Failed to remove icon file.', 'error');
        }
      }
    }
  }

  setupConfigWatcher() {
    // Watch for changes to the config file
    chokidar.watch(this.tunnelsConfigPath).on('change', () => {
      this.loadTunnels();
      this.updateTrayMenu();
    });
  }
}

// Initialize the app when Electron is ready
app.whenReady().then(() => {
  const tunnelManager = new TunnelManager();

  // Handle tunnel deletion from management window
  ipcMain.on('delete-tunnel', (event, tunnelId) => {
    const tunnel = tunnelManager.tunnels.find(t => t.id === tunnelId);
    if (tunnel) {
      // Delete uploaded script if it exists
      if (tunnel.isUploadedScript && tunnel.scriptPath && fs.existsSync(tunnel.scriptPath)) {
        try {
          fs.unlinkSync(tunnel.scriptPath);
          console.log('Deleted uploaded script:', tunnel.scriptPath);
        } catch (error) {
          console.error('Error deleting uploaded script:', error);
        }
      }
      
      // Delete icon if it exists
      if (tunnel.iconPath && fs.existsSync(tunnel.iconPath)) {
        try {
          fs.unlinkSync(tunnel.iconPath);
          console.log('Deleted tunnel icon:', tunnel.iconPath);
        } catch (error) {
          console.error('Error deleting tunnel icon:', error);
        }
      }
    }
    tunnelManager.tunnels = tunnelManager.tunnels.filter(t => t.id !== tunnelId);
    tunnelManager.saveTunnels();
    tunnelManager.updateTrayMenu();
  });

  // Handle tunnel editing from management window
  ipcMain.on('edit-tunnel', (event, tunnelId) => {
    tunnelManager.editTunnelConfig(tunnelId);
  });
});

// Hide dock icon on macOS (system tray only)
if (process.platform === 'darwin') {
  app.dock.hide();
}