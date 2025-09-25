#!/bin/bash

# Victron VRM Dashboard Installation Script
# This script sets up the Victron VRM Dashboard on localhost

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to check if port is available
check_port() {
    local port=$1
    if lsof -Pi :$port -sTCP:LISTEN -t >/dev/null 2>&1; then
        return 1  # Port is in use
    else
        return 0  # Port is available
    fi
}

# Banner
echo -e "${BLUE}"
echo "╔══════════════════════════════════════════════════════════════╗"
echo "║                Victron VRM Dashboard Installer              ║"
echo "║                                                              ║"
echo "║  This script will install and configure the Victron VRM      ║"
echo "║  Dashboard on your localhost system.                        ║"
echo "╚══════════════════════════════════════════════════════════════╝"
echo -e "${NC}"

# Check if running on macOS or Linux
if [[ "$OSTYPE" == "darwin"* ]]; then
    OS="macOS"
elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
    OS="Linux"
else
    print_error "Unsupported operating system: $OSTYPE"
    exit 1
fi

print_status "Detected operating system: $OS"

# Check prerequisites
print_status "Checking prerequisites..."

# Check for Node.js
if ! command_exists node; then
    print_error "Node.js is not installed. Please install Node.js 18+ from https://nodejs.org/"
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    print_error "Node.js version 18+ is required. Current version: $(node --version)"
    exit 1
fi

print_success "Node.js $(node --version) is installed"

# Check for npm
if ! command_exists npm; then
    print_error "npm is not installed. Please install npm."
    exit 1
fi

print_success "npm $(npm --version) is installed"

# Check for git
if ! command_exists git; then
    print_error "git is not installed. Please install git."
    exit 1
fi

print_success "git $(git --version) is installed"

# Check if port 4444 is available
if ! check_port 4444; then
    print_warning "Port 4444 is already in use. The application may not start properly."
    print_warning "You can change the port by setting the PORT environment variable."
fi

# Get installation directory
INSTALL_DIR=${1:-"victron-vrm-dashboard"}
if [ -d "$INSTALL_DIR" ]; then
    print_warning "Directory '$INSTALL_DIR' already exists."
    read -p "Do you want to remove it and continue? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        rm -rf "$INSTALL_DIR"
        print_success "Removed existing directory"
    else
        print_error "Installation cancelled"
        exit 1
    fi
fi

# Clone repository
print_status "Cloning Victron VRM Dashboard repository..."
if git clone https://github.com/crowninternet/victron.git "$INSTALL_DIR"; then
    print_success "Repository cloned successfully"
else
    print_error "Failed to clone repository"
    exit 1
fi

# Change to installation directory
cd "$INSTALL_DIR"

# Install dependencies
print_status "Installing Node.js dependencies..."
if npm install; then
    print_success "Dependencies installed successfully"
else
    print_error "Failed to install dependencies"
    exit 1
fi

# Create .env file
print_status "Creating environment configuration file..."
cat > .env << EOF
# Victron VRM Dashboard Configuration
PORT=4444

# Victron VRM API Configuration
# Get your token from: https://vrm.victronenergy.com/account/account
VRM_TOKEN=your_vrm_token_here

# Site Configuration
# Option 1: Use Site ID directly (for single site monitoring)
# VRM_SITE_ID=your_site_id_here

# Option 2: Use User ID to fetch all sites (recommended for multiple sites)
VRM_USER_ID=your_user_id_here

# Cache Configuration (seconds)
CACHE_TTL_SECONDS=30
EOF

print_success "Environment file created at .env"

# Make scripts executable
chmod +x install.sh 2>/dev/null || true

# Display next steps
echo
echo -e "${GREEN}╔══════════════════════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║                    Installation Complete!                   ║${NC}"
echo -e "${GREEN}╚══════════════════════════════════════════════════════════════╝${NC}"
echo
print_success "Victron VRM Dashboard has been installed successfully!"
echo
print_status "🎉 New Features:"
echo "- 📈 Voltage Range Analysis chart with min/max/average reference lines"
echo "- 🔄 Multi-site support with automatic site detection"
echo "- ⚡ Real-time data updates with proper error handling"
echo "- 📊 5 comprehensive charts for solar system monitoring"
echo "- 🛠️ Enhanced debugging and troubleshooting capabilities"
echo
print_status "Next steps:"
echo "1. Edit the .env file with your Victron VRM credentials:"
echo "   - Get your VRM token from: https://vrm.victronenergy.com/account/account"
echo "   - Add your Site ID or User ID"
echo
echo "2. Start the application:"
echo "   cd $INSTALL_DIR"
echo "   npm run dev"
echo
echo "   For production deployment with PM2:"
echo "   npm install -g pm2"
echo "   pm2 start src/server.js --name 'victron-vrm' --watch"
echo "   pm2 save"
echo "   pm2 startup"
echo
echo "3. Open your browser and navigate to:"
echo "   http://localhost:4444"
echo
print_status "Configuration help:"
echo "- VRM_TOKEN: Your API token from Victron VRM portal"
echo "- VRM_SITE_ID: Your site ID (for single site monitoring)"
echo "- VRM_USER_ID: Your user ID (recommended for multiple sites)"
echo
echo "💡 TIP: Use VRM_USER_ID to automatically load all your sites!"
echo "   You can find your User ID by calling: https://vrmapi.victronenergy.com/v2/users/me"
echo "   with your token in the X-Authorization header."
echo
print_status "🔧 Troubleshooting:"
echo "- If sites don't load: Check your VRM_TOKEN and User ID"
echo "- If charts are blank: Verify your site has active data"
echo "- For debugging: Open browser console (F12) to see detailed logs"
echo "- Port conflicts: Change PORT in .env file if 4444 is in use"
echo
print_status "For Docker deployment, run:"
echo "   docker-compose up -d"
echo
print_success "Happy monitoring! ⚡🔋✨"
