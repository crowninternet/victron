# Victron VRM Dashboard - Installation Guide

## Quick Installation (Recommended)

### Prerequisites
- **Node.js 18+** - Download from [nodejs.org](https://nodejs.org/)
- **Git** - Download from [git-scm.com](https://git-scm.com/)
- **Victron VRM Account** - Sign up at [vrm.victronenergy.com](https://vrm.victronenergy.com/)

### One-Command Installation

```bash
curl -sSL https://raw.githubusercontent.com/crowninternet/victron/main/install.sh | bash
```

Or download and run manually:

```bash
wget https://raw.githubusercontent.com/crowninternet/victron/main/install.sh
chmod +x install.sh
./install.sh
```

The script will:
- ✅ Check system prerequisites
- ✅ Clone the repository
- ✅ Install dependencies
- ✅ Create configuration file
- ✅ Set up the application

---

## Manual Installation

### Step 1: Clone the Repository

```bash
git clone https://github.com/crowninternet/victron.git victron-vrm-dashboard
cd victron-vrm-dashboard
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Configure Environment

Create a `.env` file in the project root:

```bash
cp .env.example .env  # If example exists, or create manually
```

Edit the `.env` file with your Victron VRM credentials:

```env
# Victron VRM Dashboard Configuration
PORT=4444

# Victron VRM API Configuration
VRM_TOKEN=your_vrm_token_here
VRM_SITE_ID=your_site_id_here

# Cache Configuration (seconds)
CACHE_TTL_SECONDS=30
```

### Step 4: Get Your VRM Credentials

1. **Get VRM Token:**
   - Go to [Victron VRM Portal](https://vrm.victronenergy.com/account/account)
   - Navigate to "Settings" → "API Access"
   - Generate a new token
   - Copy the token to your `.env` file

2. **Get Site ID:**
   - In VRM Portal, go to your installation
   - Copy the Site ID from the URL or installation details
   - Add to `VRM_SITE_ID` in your `.env` file

### Step 5: Start the Application

```bash
npm run dev
```

The dashboard will be available at: **http://localhost:4444**

---

## Docker Installation

### Using Docker Compose (Recommended)

```bash
# Clone repository
git clone https://github.com/crowninternet/victron.git victron-vrm-dashboard
cd victron-vrm-dashboard

# Create .env file with your credentials
cp .env.example .env
# Edit .env with your VRM credentials

# Start with Docker Compose
docker-compose up -d
```

### Using Docker Build

```bash
# Build the image
docker build -t victron-vrm-dashboard .

# Run the container
docker run -d \
  --name victron-dashboard \
  -p 4444:4444 \
  -e VRM_TOKEN=your_token_here \
  -e VRM_SITE_ID=your_site_id_here \
  victron-vrm-dashboard
```

---

## Configuration Options

### Environment Variables

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `PORT` | Server port | No | 4444 |
| `VRM_TOKEN` | Victron VRM API token | Yes | - |
| `VRM_SITE_ID` | Your site ID | Yes* | - |
| `VRM_USER_ID` | Your user ID | Yes* | - |
| `CACHE_TTL_SECONDS` | Cache duration | No | 30 |

*Either `VRM_SITE_ID` or `VRM_USER_ID` is required.

### Multiple Sites

To manage multiple sites, use `VRM_USER_ID` instead of `VRM_SITE_ID`:

```env
VRM_USER_ID=your_user_id_here
# VRM_SITE_ID=  # Comment out or remove
```

---

## Troubleshooting

### Common Issues

**1. Port Already in Use**
```bash
# Check what's using port 4444
lsof -i :4444

# Use a different port
PORT=8080 npm run dev
```

**2. VRM Token Invalid**
- Verify token is correct in VRM portal
- Check token hasn't expired
- Ensure token has proper permissions

**3. No Data Showing**
- Verify Site ID is correct
- Check VRM portal for data availability
- Ensure devices are connected and reporting

**4. Node.js Version Issues**
```bash
# Check Node.js version
node --version

# Update Node.js if needed
# Visit https://nodejs.org/ for latest version
```

### Logs and Debugging

**Development Mode:**
```bash
npm run dev
# Shows detailed logs and auto-restart on changes
```

**Production Mode:**
```bash
npm start
# Optimized for production use
```

**Docker Logs:**
```bash
docker-compose logs -f
```

---

## Features

### Dashboard Components

- **📊 Real-time Status Cards**
  - Current Power (Solar Production)
  - Battery Voltage
  - Daily Energy Yield
  - System Connection Status

- **📈 Interactive Charts**
  - Solar Production Trends
  - Battery Voltage Monitoring
  - Live Power Flow
  - Daily Energy Summary

- **🔧 Device Management**
  - Connected Device List
  - Device Status Monitoring
  - Last Connection Times

### Key Features

- ✅ **Real-time Data** - Live updates from VRM API
- ✅ **Responsive Design** - Works on desktop and mobile
- ✅ **24-hour Views** - Clean chart timeframes
- ✅ **Multiple Sites** - Support for multiple installations
- ✅ **Docker Ready** - Easy deployment with containers
- ✅ **Caching** - Optimized API calls with configurable TTL

---

## Support

### Getting Help

1. **Check the Issues** - [GitHub Issues](https://github.com/crowninternet/victron/issues)
2. **Read Documentation** - This README and inline code comments
3. **VRM API Docs** - [Victron VRM API Documentation](https://vrmapi.victronenergy.com/)

### Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

---

## License

This project is open source. See the repository for license details.

---

**Happy Monitoring! ⚡🔋✨**
