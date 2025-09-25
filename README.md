# Victron VRM Dashboard

A modern, real-time dashboard for monitoring Victron Energy VRM installations. Features interactive charts, live status monitoring, and a clean responsive interface.

![Dashboard Preview](https://via.placeholder.com/800x400/1a1a1a/ffffff?text=Victron+VRM+Dashboard)

## 🚀 Quick Installation

### One-Command Setup

```bash
curl -sSL https://raw.githubusercontent.com/crowninternet/victron/main/install.sh | bash
```

### Manual Installation

```bash
git clone https://github.com/crowninternet/victron.git victron-vrm-dashboard
cd victron-vrm-dashboard
npm install
cp .env.example .env  # Edit with your credentials
npm run dev
```

**Open:** http://localhost:4444

## 📋 Prerequisites

- **Node.js 18+** - [Download](https://nodejs.org/)
- **Git** - [Download](https://git-scm.com/)
- **Victron VRM Account** - [Sign up](https://vrm.victronenergy.com/)

## ⚙️ Configuration

### Get Your VRM Credentials

1. **VRM Token:**
   - Go to [VRM Portal](https://vrm.victronenergy.com/account/account)
   - Navigate to "Settings" → "API Access"
   - Generate a new token

2. **Site ID:**
   - In VRM Portal, go to your installation
   - Copy the Site ID from the URL or details

### Environment Variables

Create a `.env` file:

```env
PORT=4444
VRM_TOKEN=your_vrm_token_here
VRM_SITE_ID=your_site_id_here
CACHE_TTL_SECONDS=30
```

## 🚀 Production Deployment

### PM2 Process Management (Recommended for Production)

For production environments, use PM2 for process management with automatic restart and monitoring:

```bash
# Install PM2 globally
npm install -g pm2

# Start the application with PM2
pm2 start src/server.js --name "victron-vrm" --watch

# Save PM2 configuration
pm2 save

# Setup PM2 to start on system boot (macOS)
sudo env PATH=$PATH:/opt/homebrew/Cellar/node/24.7.0/bin /opt/homebrew/lib/node_modules/pm2/bin/pm2 startup launchd -u administrator --hp /Users/administrator

# Useful PM2 commands
pm2 status              # Check application status
pm2 logs victron-vrm    # View application logs
pm2 restart victron-vrm # Restart application
pm2 stop victron-vrm    # Stop application
pm2 delete victron-vrm  # Remove from PM2 management
```

**PM2 Benefits:**
- ✅ **Auto-restart** on crashes
- ✅ **File watching** for development
- ✅ **Process monitoring** and logging
- ✅ **Zero-downtime** restarts
- ✅ **System startup** integration

## 🐳 Docker Deployment

### Docker Compose (Recommended)

```bash
git clone https://github.com/crowninternet/victron.git
cd victron
# Edit .env with your credentials
docker-compose up -d
```

### Docker Build

```bash
docker build -t victron-vrm-dashboard .
docker run -d -p 4444:4444 \
  -e VRM_TOKEN="your_token" \
  -e VRM_SITE_ID="your_site_id" \
  victron-vrm-dashboard
```

## 📊 Features

### Real-time Dashboard
- **⚡ Current Power** - Live solar production monitoring
- **🔋 Battery Voltage** - Real-time battery status
- **☀️ Daily Yield** - Today's energy production
- **📊 System Status** - Connection and device status

### Interactive Charts
- **Solar Production Trends** - 24-hour production history
- **Battery Voltage Monitoring** - Voltage trends and health
- **Live Power Flow** - Real-time power visualization
- **Daily Energy Summary** - Energy production overview

### Device Management
- **Connected Devices** - List of all VRM devices
- **Device Status** - Connection status and last seen
- **Multi-site Support** - Manage multiple installations

## 🔧 API Endpoints

- `GET /api/health` - Health check
- `GET /api/sites` - List sites (requires VRM_USER_ID)
- `GET /api/site/:siteId/overview` - System overview
- `GET /api/site/:siteId/stats?type=live` - Live statistics
- `GET /api/site/:siteId/historical` - Historical data
- `GET /api/site/:siteId/alarms` - Active alarms

## 🛠️ Development

### Local Development

```bash
npm run dev    # Development with auto-reload
npm start      # Production mode
npm test       # Run tests (if available)
```

### Project Structure

```
victron-vrm-dashboard/
├── src/
│   ├── server.js      # Express server
│   ├── routes.js      # API routes
│   ├── vrmClient.js   # VRM API client
│   └── config.js      # Configuration
├── public/
│   ├── index.html     # Dashboard UI
│   ├── app.js         # Frontend JavaScript
│   └── styles.css     # Styling
├── install.sh         # Installation script
├── Dockerfile         # Docker configuration
└── docker-compose.yml # Docker Compose setup
```

## 🔍 Troubleshooting

### Common Issues

**Port Already in Use:**
```bash
PORT=8080 npm run dev
```

**No Data Showing:**
- Verify Site ID is correct
- Check VRM portal for data availability
- Ensure devices are connected

**Token Issues:**
- Verify token is correct and not expired
- Check token permissions in VRM portal

### Debug Mode

```bash
DEBUG=victron:* npm run dev
```

## 📚 Documentation

- [Detailed Installation Guide](INSTALLATION.md)
- [Victron VRM API Documentation](https://vrmapi.victronenergy.com/)
- [Victron VRM Portal](https://vrm.victronenergy.com/)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Commit changes: `git commit -am 'Add feature'`
4. Push to branch: `git push origin feature-name`
5. Submit a pull request

## 📄 License

This project is open source. See the repository for license details.

## 🆘 Support

- **Issues:** [GitHub Issues](https://github.com/crowninternet/victron/issues)
- **Documentation:** [Installation Guide](INSTALLATION.md)
- **VRM Support:** [Victron Energy Support](https://www.victronenergy.com/support)

---

**Happy Monitoring! ⚡🔋✨**

