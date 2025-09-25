// Victron VRM Dashboard JavaScript
class VRMDashboard {
  constructor() {
    console.log('VRMDashboard constructor called');
    this.sites = [];
    this.currentSite = null;
    this.charts = {};
    this.init();
  }

  init() {
    console.log('VRMDashboard initializing...');
    this.setupEventListeners();
    this.loadSitesFromStorage(); // Load manually added sites first
    this.loadSites(); // Then load sites from API
    console.log('VRMDashboard initialized');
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
      console.log('Loading sites...');
      const response = await fetch(`/api/sites?t=${Date.now()}`);
      const data = await response.json();
      console.log('API response:', data);
      
      if (data.data && data.data.records && data.data.records.length > 0) {
        console.log('Found', data.data.records.length, 'sites from API');
        // Merge API sites with manually added sites
        const apiSites = data.data.records;
        const manualSites = this.sites.filter(site => site.identifier && site.identifier.startsWith('manual_'));
        
        // Create a map of existing sites to avoid duplicates
        const existingSites = new Map();
        [...manualSites, ...apiSites].forEach(site => {
          existingSites.set(site.idSite, site);
        });
        
        // Update sites array with merged data
        this.sites = Array.from(existingSites.values());
        console.log('Total sites after merge:', this.sites.length);
        this.populateSiteSelect();
        
        // Auto-select first site if no site is currently selected
        if (this.sites.length > 0 && !this.currentSite) {
          this.selectSite(this.sites[0].idSite);
        }
      } else if (this.sites.length > 0) {
        console.log('No API sites, using existing sites:', this.sites.length);
        // If no API sites but we have manual sites, just populate the select
        this.populateSiteSelect();
        if (!this.currentSite) {
          this.selectSite(this.sites[0].idSite);
        }
      } else {
        console.log('No sites available');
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
    console.log('Site select element:', select);
    console.log('Populating site select with', this.sites.length, 'sites');
    
    if (!select) {
      console.error('Site select element not found!');
      return;
    }
    
    select.innerHTML = '<option value="">Select Site...</option>';
    
    this.sites.forEach(site => {
      console.log('Adding site:', site.name, 'ID:', site.idSite);
      const option = document.createElement('option');
      option.value = site.idSite;
      option.textContent = site.name || `Site ${site.idSite}`;
      select.appendChild(option);
    });
    console.log('Site select populated with', select.options.length - 1, 'sites');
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
        console.log('Live stats data loaded:', data.data.records);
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
        // Update new charts
        this.updateVoltageRangeChart(data.data.records);
      } else {
        console.log('No historical data available for site:', this.currentSite.idSite);
        // Show no-data state for all historical charts
        this.showNoDataChart('solarChart');
        this.showNoDataChart('voltageChart');
        this.showNoDataChart('energyChart');
        this.showNoDataChart('voltageRangeChart');
      }
    } catch (error) {
      console.error('Error loading historical data:', error);
      // Show no-data state for all historical charts on error
      this.showNoDataChart('solarChart');
      this.showNoDataChart('voltageChart');
      this.showNoDataChart('energyChart');
      this.showNoDataChart('voltageRangeChart');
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
    // Calculate daily yield by integrating power data over time for the current day
    // This gives us the actual daily energy production, not cumulative totals
    
    if (!records.Pdc || records.Pdc.length === 0) {
      return 0;
    }

    // Use all available data since we don't know the actual date range
    // The data appears to be from a specific time period, so we'll use all of it
    const powerData = records.Pdc;
    
    if (powerData.length < 2) {
      return 0;
    }
    
    // Calculate energy by integrating power over time intervals
    let totalEnergy = 0; // in Wh
    
    for (let i = 1; i < powerData.length; i++) {
      const prevPoint = powerData[i - 1];
      const currPoint = powerData[i];
      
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
    const chartContainers = ['powerChart', 'solarChart', 'voltageChart', 'energyChart', 'voltageRangeChart'];
    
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
      console.log('No solar power data available for chart');
      this.showNoDataChart('powerChart');
      return;
    }

    console.log('Updating solar power chart with', records.Pdc.length, 'data points');

    const ctx = document.getElementById('powerChart').getContext('2d');
    
    if (this.charts.power) {
      this.charts.power.destroy();
    }

    // Use all data points for consistency with other charts
    // Convert timestamps to America/Phoenix timezone with 1-hour offset correction
    const labels = records.Pdc.map(point => {
      const adjustedTime = new Date(point[0] + (1 * 60 * 60 * 1000)); // Add 1 hour correction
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
          label: 'Solar Power (W)',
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
    // Convert timestamps to America/Phoenix timezone with 1-hour offset correction
    const labels = records.Pdc.map(point => {
      const adjustedTime = new Date(point[0] + (1 * 60 * 60 * 1000)); // Add 1 hour correction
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
    // Convert timestamps to America/Phoenix timezone with 1-hour offset correction
    const labels = records.bv.map(point => {
      const adjustedTime = new Date(point[0] + (1 * 60 * 60 * 1000)); // Add 1 hour correction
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
    // Convert timestamps to America/Phoenix timezone with 1-hour offset correction
    const labels = pdcData.map(point => {
      const adjustedTime = new Date(point[0] + (1 * 60 * 60 * 1000)); // Add 1 hour correction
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

  updateVoltageRangeChart(records) {
    if (!records.bv || records.bv.length === 0) {
      console.log('No voltage data available for range chart');
      this.showNoDataChart('voltageRangeChart');
      return;
    }

    console.log('Updating voltage range chart with', records.bv.length, 'data points');

    const ctx = document.getElementById('voltageRangeChart').getContext('2d');
    
    if (this.charts.voltageRange) {
      this.charts.voltageRange.destroy();
    }

    // Calculate voltage statistics
    const voltages = records.bv.map(point => point[1]); // Use average voltage
    const minVoltage = Math.min(...voltages);
    const maxVoltage = Math.max(...voltages);
    const avgVoltage = voltages.reduce((sum, v) => sum + v, 0) / voltages.length;

    // Create labels for time periods
    const labels = records.bv.map(point => {
      const adjustedTime = new Date(point[0] + (1 * 60 * 60 * 1000)); // Add 1 hour correction
      return adjustedTime.toLocaleTimeString('en-US', {
        timeZone: 'America/Phoenix',
        hour12: false,
        hour: '2-digit',
        minute: '2-digit'
      });
    });

    this.charts.voltageRange = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Max Voltage',
            data: new Array(voltages.length).fill(maxVoltage),
            borderColor: '#e74c3c',
            backgroundColor: 'rgba(231, 76, 60, 0.1)',
            borderWidth: 2,
            borderDash: [5, 5],
            fill: false
          },
          {
            label: 'Average Voltage',
            data: new Array(voltages.length).fill(avgVoltage),
            borderColor: '#f39c12',
            backgroundColor: 'rgba(243, 156, 18, 0.1)',
            borderWidth: 2,
            borderDash: [3, 3],
            fill: false
          },
          {
            label: 'Actual Voltage',
            data: voltages,
            borderColor: '#28a745',
            backgroundColor: 'rgba(40, 167, 69, 0.1)',
            borderWidth: 2,
            fill: true,
            tension: 0.4
          },
          {
            label: 'Min Voltage',
            data: new Array(voltages.length).fill(minVoltage),
            borderColor: '#6c757d',
            backgroundColor: 'rgba(108, 117, 125, 0.1)',
            borderWidth: 2,
            borderDash: [5, 5],
            fill: false
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: true,
            position: 'top'
          }
        },
        scales: {
          y: {
            beginAtZero: false,
            min: minVoltage - 0.5,
            max: maxVoltage + 0.5,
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