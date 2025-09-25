// Victron VRM Dashboard JavaScript
class VRMDashboard {
  constructor() {
    this.sites = [];
    this.currentSite = null;
    this.charts = {};
    this.init();
  }

  init() {
    this.setupEventListeners();
    this.loadSitesFromStorage(); // Load manually added sites first
    this.loadSites(); // Then load sites from API
  }

  setupEventListeners() {
    // Site selection
    document.getElementById('siteSelect').addEventListener('change', (e) => {
      this.selectSite(e.target.value);
    });

    // Refresh button
    document.getElementById('refreshBtn').addEventListener('click', () => {
      this.refreshData();
    });

    // Add site button
    document.getElementById('addSiteBtn').addEventListener('click', () => {
      this.showSiteModal();
    });

    // Site modal
    const modal = document.getElementById('siteModal');
    const closeBtn = document.querySelector('.close');
    
    closeBtn.addEventListener('click', () => {
      this.hideSiteModal();
    });

    window.addEventListener('click', (e) => {
      if (e.target === modal) {
        this.hideSiteModal();
      }
    });

    // Save site button
    document.getElementById('saveSiteBtn').addEventListener('click', () => {
      this.saveSite();
    });

  }

  async loadSites() {
    try {
      this.showLoading();
      const response = await fetch('/api/sites');
      const data = await response.json();
      
      if (data.data && data.data.length > 0) {
        // Merge API sites with manually added sites
        const apiSites = data.data;
        const manualSites = this.sites.filter(site => site.identifier && site.identifier.startsWith('manual_'));
        
        // Create a map of existing sites to avoid duplicates
        const existingSites = new Map();
        [...manualSites, ...apiSites].forEach(site => {
          existingSites.set(site.idSite, site);
        });
        
        // Update sites array with merged data
        this.sites = Array.from(existingSites.values());
        this.populateSiteSelect();
        
        // Auto-select first site if no site is currently selected
        if (this.sites.length > 0 && !this.currentSite) {
          this.selectSite(this.sites[0].idSite);
        }
      } else if (this.sites.length > 0) {
        // If no API sites but we have manual sites, just populate the select
        this.populateSiteSelect();
        if (!this.currentSite) {
          this.selectSite(this.sites[0].idSite);
        }
      }
    } catch (error) {
      console.error('Error loading sites:', error);
      this.showError('Failed to load sites');
    } finally {
      this.hideLoading();
    }
  }

  populateSiteSelect() {
    const select = document.getElementById('siteSelect');
    select.innerHTML = '<option value="">Select Site...</option>';
    
    this.sites.forEach(site => {
      const option = document.createElement('option');
      option.value = site.idSite;
      option.textContent = site.name || `Site ${site.idSite}`;
      select.appendChild(option);
    });
  }

  async selectSite(siteId) {
    if (!siteId) return;
    
    this.currentSite = this.sites.find(site => site.idSite == siteId);
    if (!this.currentSite) return;

    // Clear all existing charts and metrics before loading new data
    this.clearAllCharts();
    this.clearLiveMetrics();

    try {
      this.showLoading();
      await Promise.all([
        this.loadOverview(),
        this.loadLiveStats(),
        this.loadHistoricalData(),
        this.loadDevices()
      ]);
    } catch (error) {
      console.error('Error loading site data:', error);
      this.showError('Failed to load site data');
      // Show no-data state for charts when there's an error
      this.showNoDataCharts();
    } finally {
      this.hideLoading();
    }
  }

  async loadOverview() {
    try {
      const response = await fetch(`/api/site/${this.currentSite.idSite}/overview`);
      const data = await response.json();
      
      if (data.data && data.data.success) {
        this.updateStatusCards(data.data.records);
      }
    } catch (error) {
      console.error('Error loading overview:', error);
    }
  }

  async loadLiveStats() {
    try {
      const response = await fetch(`/api/site/${this.currentSite.idSite}/stats?type=live`);
      const data = await response.json();
      
      if (data.data && data.data.success) {
        this.updateLiveMetrics(data.data.records);
        this.updatePowerChart(data.data.records);
      } else {
        // No data available, show no-data state
        this.showNoDataChart('powerChart');
        console.log('No live stats data available for site:', this.currentSite.idSite);
        // Clear live metrics since no data is available
        this.clearLiveMetrics();
      }
    } catch (error) {
      console.error('Error loading live stats:', error);
      this.showNoDataChart('powerChart');
      this.clearLiveMetrics();
    }
  }

  async loadHistoricalData() {
    try {
      // Use live stats data for historical charts since historical endpoint returns empty
      const response = await fetch(`/api/site/${this.currentSite.idSite}/stats?type=live`);
      const data = await response.json();
      
      if (data.data && data.data.success) {
        this.updateHistoricalCharts(data.data.records);
      } else {
        console.log('No historical data available for site:', this.currentSite.idSite);
        // Show no-data state for all historical charts
        this.showNoDataChart('solarChart');
        this.showNoDataChart('voltageChart');
        this.showNoDataChart('energyChart');
      }
    } catch (error) {
      console.error('Error loading historical data:', error);
      // Show no-data state for all historical charts on error
      this.showNoDataChart('solarChart');
      this.showNoDataChart('voltageChart');
      this.showNoDataChart('energyChart');
    }
  }

  async loadDevices() {
    try {
      const response = await fetch(`/api/site/${this.currentSite.idSite}/overview`);
      const data = await response.json();
      
      if (data.data && data.data.success) {
        this.updateDevicesList(data.data.records.devices);
      }
    } catch (error) {
      console.error('Error loading devices:', error);
    }
  }

  updateStatusCards(records) {
    // Update system status
    const systemStatus = document.getElementById('systemStatus');
    const hasOnlineDevices = records.devices && records.devices.some(device => 
      device.lastConnection && (Date.now() / 1000 - device.lastConnection) < 3600 // 1 hour threshold
    );
    systemStatus.textContent = hasOnlineDevices ? 'Online' : 'Offline';
    systemStatus.style.color = hasOnlineDevices ? '#28a745' : '#dc3545';
    
    // Update last refresh time
    const lastRefresh = document.getElementById('lastRefresh');
    lastRefresh.textContent = `Last updated: ${new Date().toLocaleTimeString('en-US', {
      timeZone: 'America/Phoenix',
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    })} MST`;
  }

  updateLiveMetrics(records) {
    // Current Power
    const currentPower = document.getElementById('currentPower');
    if (records.Pdc && records.Pdc.length > 0) {
      const latestPower = records.Pdc[records.Pdc.length - 1][1];
      currentPower.textContent = `${Math.round(latestPower)} W`;
      currentPower.style.color = latestPower > 0 ? '#28a745' : '#6c757d';
    }

    // Battery Voltage
    const batteryVoltage = document.getElementById('batteryVoltage');
    if (records.bv && records.bv.length > 0) {
      const latestVoltage = records.bv[records.bv.length - 1][1];
      batteryVoltage.textContent = `${latestVoltage.toFixed(2)} V`;
      batteryVoltage.style.color = latestVoltage > 12.5 ? '#28a745' : '#ffc107';
    }

    // Daily Yield - Calculate actual daily production
    const dailyYield = document.getElementById('dailyYield');
    if (records.total_solar_yield && records.total_solar_yield.length > 0) {
      const dailyProduction = this.calculateDailyYield(records);
      dailyYield.textContent = `${dailyProduction.toFixed(2)} kWh`;
      dailyYield.style.color = dailyProduction > 0 ? '#28a745' : '#6c757d';
    }
  }

  showLoading() {
    document.getElementById('loadingOverlay').classList.add('show');
  }

  hideLoading() {
    document.getElementById('loadingOverlay').classList.remove('show');
  }

  showError(message) {
    alert(message);
  }

  refreshData() {
    if (this.currentSite) {
      this.selectSite(this.currentSite.idSite);
    }
  }

  clearAllCharts() {
    // Destroy all existing charts to prevent data mixing
    Object.keys(this.charts).forEach(chartKey => {
      if (this.charts[chartKey]) {
        this.charts[chartKey].destroy();
        this.charts[chartKey] = null;
      }
    });
  }

  clearLiveMetrics() {
    // Reset all live metrics to default values
    const currentPower = document.getElementById('currentPower');
    const batteryVoltage = document.getElementById('batteryVoltage');
    const dailyYield = document.getElementById('dailyYield');
    const systemStatus = document.getElementById('systemStatus');
    const lastRefresh = document.getElementById('lastRefresh');

    if (currentPower) {
      currentPower.textContent = '-- W';
      currentPower.style.color = '#6c757d';
    }
    
    if (batteryVoltage) {
      batteryVoltage.textContent = '-- V';
      batteryVoltage.style.color = '#6c757d';
    }
    
    if (dailyYield) {
      dailyYield.textContent = '-- kWh';
      dailyYield.style.color = '#6c757d';
    }
    
    if (systemStatus) {
      systemStatus.textContent = '--';
      systemStatus.style.color = '#6c757d';
    }
    
    if (lastRefresh) {
      lastRefresh.textContent = 'Last updated: --';
    }
  }

  calculateDailyYield(records) {
    // Calculate daily yield by finding the difference between start and end of current day
    if (!records.total_solar_yield || records.total_solar_yield.length === 0) {
      return 0;
    }

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);
    
    // Convert to milliseconds (VRM API uses milliseconds)
    const todayMs = today.getTime();
    const tomorrowMs = tomorrow.getTime();
    
    // Find data points for today
    const todayData = records.total_solar_yield.filter(point => {
      const pointTime = point[0]; // timestamp in milliseconds
      return pointTime >= todayMs && pointTime < tomorrowMs;
    });
    
    if (todayData.length === 0) {
      // If no data for today, try to calculate from power data
      return this.calculateDailyYieldFromPower(records);
    }
    
    // Calculate daily production as difference between first and last readings of the day
    const firstReading = todayData[0][1];
    const lastReading = todayData[todayData.length - 1][1];
    
    // If we have data from previous day, subtract the previous day's total
    const yesterdayMs = todayMs - 24 * 60 * 60 * 1000;
    const yesterdayData = records.total_solar_yield.filter(point => {
      const pointTime = point[0];
      return pointTime >= yesterdayMs && pointTime < todayMs;
    });
    
    if (yesterdayData.length > 0) {
      const yesterdayTotal = yesterdayData[yesterdayData.length - 1][1];
      return Math.max(0, lastReading - yesterdayTotal);
    }
    
    // If no yesterday data, assume first reading is from start of day
    return Math.max(0, lastReading - firstReading);
  }

  calculateDailyYieldFromPower(records) {
    // Fallback: Calculate daily yield from power data by integrating over time
    if (!records.Pdc || records.Pdc.length === 0) {
      return 0;
    }

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayMs = today.getTime();
    
    // Filter power data for today
    const todayPowerData = records.Pdc.filter(point => {
      const pointTime = point[0];
      return pointTime >= todayMs;
    });
    
    if (todayPowerData.length < 2) {
      return 0;
    }
    
    // Calculate energy by integrating power over time
    let totalEnergy = 0; // in Wh
    
    for (let i = 1; i < todayPowerData.length; i++) {
      const prevPoint = todayPowerData[i - 1];
      const currPoint = todayPowerData[i];
      
      const timeDiff = (currPoint[0] - prevPoint[0]) / 1000; // Convert to seconds
      const avgPower = (prevPoint[1] + currPoint[1]) / 2; // Average power between points
      
      // Energy = Power × Time (convert seconds to hours)
      const energy = avgPower * (timeDiff / 3600);
      totalEnergy += energy;
    }
    
    // Convert Wh to kWh
    return totalEnergy / 1000;
  }

  showNoDataCharts() {
    // Show no-data message for each chart when site has no data
    const chartContainers = ['powerChart', 'solarChart', 'voltageChart', 'energyChart'];
    
    chartContainers.forEach(chartId => {
      this.showNoDataChart(chartId);
    });
  }

  showNoDataChart(chartId) {
    const canvas = document.getElementById(chartId);
    if (canvas) {
      const ctx = canvas.getContext('2d');
      
      // Clear the canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // Draw no-data message
      ctx.fillStyle = '#6c757d';
      ctx.font = '16px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('No data available', canvas.width / 2, canvas.height / 2);
    }
  }

  updatePowerChart(records) {
    if (!records.Pdc || records.Pdc.length === 0) {
      console.log('No power data available for chart');
      this.showNoDataChart('powerChart');
      return;
    }

    const ctx = document.getElementById('powerChart').getContext('2d');
    
    if (this.charts.power) {
      this.charts.power.destroy();
    }

    // Use all data points for consistency with other charts
    // Add 2 hours to compensate for timezone offset
    const labels = records.Pdc.map(point => {
      const adjustedTime = new Date(point[0] + (2 * 60 * 60 * 1000)); // Add 2 hours
      return adjustedTime.toLocaleTimeString('en-US', {
        timeZone: 'America/Phoenix',
        hour12: false,
        hour: '2-digit',
        minute: '2-digit'
      });
    });

    const data = records.Pdc.map(point => Math.max(0, point[1])); // Ensure non-negative values

    this.charts.power = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: 'Power (W)',
          data: data,
          borderColor: '#667eea',
          backgroundColor: 'rgba(102, 126, 234, 0.1)',
          borderWidth: 2,
          fill: true,
          tension: 0.4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            grid: {
              color: 'rgba(0,0,0,0.1)'
            }
          },
          x: {
            grid: {
              color: 'rgba(0,0,0,0.1)'
            }
          }
        }
      }
    });
  }

  updateHistoricalCharts(records) {
    // Ensure all charts use the same time range based on the most complete dataset
    const maxDataPoints = Math.max(
      records.Pdc ? records.Pdc.length : 0,
      records.bv ? records.bv.length : 0,
      records.total_solar_yield ? records.total_solar_yield.length : 0,
      records.total_consumption ? records.total_consumption.length : 0
    );
    
    // Find the latest timestamp across all datasets
    let latestTime = 0;
    if (records.Pdc && records.Pdc.length > 0) {
      latestTime = Math.max(latestTime, records.Pdc[records.Pdc.length - 1][0]);
    }
    if (records.bv && records.bv.length > 0) {
      latestTime = Math.max(latestTime, records.bv[records.bv.length - 1][0]);
    }
    if (records.total_solar_yield && records.total_solar_yield.length > 0) {
      latestTime = Math.max(latestTime, records.total_solar_yield[records.total_solar_yield.length - 1][0]);
    }
    if (records.total_consumption && records.total_consumption.length > 0) {
      latestTime = Math.max(latestTime, records.total_consumption[records.total_consumption.length - 1][0]);
    }
    
    this.updateSolarChart(records, latestTime);
    this.updateVoltageChart(records, latestTime);
    this.updateEnergyChart(records, latestTime);
  }

  updateSolarChart(records, latestTime) {
    if (!records.Pdc || records.Pdc.length === 0) {
      this.showNoDataChart('solarChart');
      return;
    }

    const ctx = document.getElementById('solarChart').getContext('2d');
    
    if (this.charts.solar) {
      this.charts.solar.destroy();
    }

    // Use all data points but ensure we show up to the latest time
    // Add 2 hours to compensate for timezone offset
    const labels = records.Pdc.map(point => {
      const adjustedTime = new Date(point[0] + (2 * 60 * 60 * 1000)); // Add 2 hours
      return adjustedTime.toLocaleTimeString('en-US', {
        timeZone: 'America/Phoenix',
        hour12: false,
        hour: '2-digit',
        minute: '2-digit'
      });
    });

    const data = records.Pdc.map(point => Math.max(0, point[1])); // Ensure non-negative values

    this.charts.solar = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: 'Solar Production (W)',
          data: data,
          borderColor: '#ffc107',
          backgroundColor: 'rgba(255, 193, 7, 0.1)',
          borderWidth: 2,
          fill: true,
          tension: 0.4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            grid: {
              color: 'rgba(0,0,0,0.1)'
            }
          },
          x: {
            grid: {
              color: 'rgba(0,0,0,0.1)'
            }
          }
        }
      }
    });
  }

  updateVoltageChart(records, latestTime) {
    if (!records.bv || records.bv.length === 0) {
      console.log('No voltage data available for chart');
      this.showNoDataChart('voltageChart');
      return;
    }

    const ctx = document.getElementById('voltageChart').getContext('2d');
    
    if (this.charts.voltage) {
      this.charts.voltage.destroy();
    }

    // Use all data points to match other charts
    // Add 2 hours to compensate for timezone offset
    const labels = records.bv.map(point => {
      const adjustedTime = new Date(point[0] + (2 * 60 * 60 * 1000)); // Add 2 hours
      return adjustedTime.toLocaleTimeString('en-US', {
        timeZone: 'America/Phoenix',
        hour12: false,
        hour: '2-digit',
        minute: '2-digit'
      });
    });

    const data = records.bv.map(point => point[1]); // Use the average voltage (second value)

    this.charts.voltage = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: 'Battery Voltage (V)',
          data: data,
          borderColor: '#28a745',
          backgroundColor: 'rgba(40, 167, 69, 0.1)',
          borderWidth: 2,
          fill: true,
          tension: 0.4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          }
        },
        scales: {
          y: {
            grid: {
              color: 'rgba(0,0,0,0.1)'
            }
          },
          x: {
            grid: {
              color: 'rgba(0,0,0,0.1)'
            }
          }
        }
      }
    });
  }

  updateEnergyChart(records, latestTime) {
    if (!records.total_solar_yield || records.total_solar_yield.length === 0) {
      console.log('No energy yield data available for chart');
      this.showNoDataChart('energyChart');
      return;
    }

    const ctx = document.getElementById('energyChart').getContext('2d');
    
    if (this.charts.energy) {
      this.charts.energy.destroy();
    }

    // Create a more complete dataset by interpolating missing points
    const yieldData = records.total_solar_yield;
    const pdcData = records.Pdc || [];
    
    // Use Pdc timestamps as base and fill in yield data where available
    // Add 2 hours to compensate for timezone offset
    const labels = pdcData.map(point => {
      const adjustedTime = new Date(point[0] + (2 * 60 * 60 * 1000)); // Add 2 hours
      return adjustedTime.toLocaleTimeString('en-US', {
        timeZone: 'America/Phoenix',
        hour12: false,
        hour: '2-digit',
        minute: '2-digit'
      });
    });

    const data = pdcData.map(pdcPoint => {
      // Find the closest yield data point
      const closestYield = yieldData.find(yieldPoint => 
        Math.abs(yieldPoint[0] - pdcPoint[0]) < 3600000 // Within 1 hour
      );
      return closestYield ? closestYield[1] : null;
    });

    // Filter out null values and create a cleaner dataset
    const filteredLabels = [];
    const filteredData = [];
    
    data.forEach((value, index) => {
      if (value !== null) {
        filteredLabels.push(labels[index]);
        filteredData.push(value);
      }
    });

    this.charts.energy = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: filteredLabels,
        datasets: [{
          label: 'Cumulative Energy (kWh)',
          data: filteredData,
          backgroundColor: 'rgba(102, 126, 234, 0.8)',
          borderColor: '#667eea',
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            grid: {
              color: 'rgba(0,0,0,0.1)'
            }
          },
          x: {
            grid: {
              color: 'rgba(0,0,0,0.1)'
            }
          }
        }
      }
    });
  }

  updateDevicesList(devices) {
    const devicesList = document.getElementById('devicesList');
    devicesList.innerHTML = '';

    if (!devices || devices.length === 0) {
      devicesList.innerHTML = '<p>No devices found</p>';
      return;
    }

    devices.forEach(device => {
      const deviceCard = document.createElement('div');
      deviceCard.className = 'device-card';
      
      const isOnline = device.lastConnection && (Date.now() / 1000 - device.lastConnection) < 3600; // 1 hour threshold
      
      deviceCard.innerHTML = `
        <div class="device-name">${device.name}</div>
        <div class="device-info">
          <div><strong>Product:</strong> ${device.productName}</div>
          <div><strong>Firmware:</strong> ${device.firmwareVersion}</div>
          <div><strong>Serial:</strong> ${device.machineSerialNumber || 'N/A'}</div>
          <div><strong>Last Connection:</strong> ${device.lastConnection ? new Date(device.lastConnection * 1000).toLocaleString('en-US', {
            timeZone: 'America/Phoenix',
            hour12: false,
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
          }) + ' MST' : 'Never'}</div>
        </div>
        <span class="device-status ${isOnline ? 'status-online' : 'status-offline'}">
          ${isOnline ? 'Online' : 'Offline'}
        </span>
      `;
      
      devicesList.appendChild(deviceCard);
    });
  }

  showSiteModal() {
    document.getElementById('siteModal').style.display = 'block';
    this.loadSitesList();
  }

  hideSiteModal() {
    document.getElementById('siteModal').style.display = 'none';
  }

  loadSitesList() {
    const sitesList = document.getElementById('sitesList');
    sitesList.innerHTML = '';

    this.sites.forEach(site => {
      const siteItem = document.createElement('div');
      siteItem.className = 'site-item';
      siteItem.innerHTML = `
        <div class="site-item-info">
          <div class="site-item-name">${site.name || `Site ${site.idSite}`}</div>
          <div class="site-item-id">ID: ${site.idSite}</div>
        </div>
        <button class="btn btn-danger" onclick="dashboard.removeSite(${site.idSite})">Remove</button>
      `;
      sitesList.appendChild(siteItem);
    });
  }

  saveSite() {
    const siteId = document.getElementById('newSiteId').value;
    const siteName = document.getElementById('newSiteName').value;

    if (!siteId) {
      alert('Please enter a Site ID');
      return;
    }

    const siteIdNum = parseInt(siteId);
    
    // Check if site already exists
    if (this.sites.some(site => site.idSite === siteIdNum)) {
      alert('A site with this ID already exists');
      return;
    }

    // Add to sites array
    const newSite = {
      idSite: siteIdNum,
      name: siteName || `Site ${siteId}`,
      identifier: `manual_${siteId}`
    };

    this.sites.push(newSite);
    this.populateSiteSelect();
    
    // Clear form
    document.getElementById('newSiteId').value = '';
    document.getElementById('newSiteName').value = '';
    
    // Save to localStorage
    this.saveSitesToStorage();
    
    this.hideSiteModal();
  }

  removeSite(siteId) {
    if (confirm('Are you sure you want to remove this site?')) {
      this.sites = this.sites.filter(site => site.idSite !== siteId);
      this.populateSiteSelect();
      this.saveSitesToStorage();
      this.loadSitesList();
    }
  }

  saveSitesToStorage() {
    localStorage.setItem('vrm_sites', JSON.stringify(this.sites));
  }

  loadSitesFromStorage() {
    const stored = localStorage.getItem('vrm_sites');
    if (stored) {
      this.sites = JSON.parse(stored);
      this.populateSiteSelect();
    }
  }



}

// Initialize dashboard when page loads
let dashboard;
window.addEventListener('DOMContentLoaded', () => {
  dashboard = new VRMDashboard();
});