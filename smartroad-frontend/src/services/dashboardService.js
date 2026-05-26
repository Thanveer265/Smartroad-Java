import api from './api';

// High-quality mock data for offline development fallback
const mockSummary = {
  totalReportsToday: 3,
  criticalActive: 2,
  repairedThisWeek: 4,
  avgResolutionDays: 4.2,
  todayTrend: 15.0,
  criticalTrend: -10.0,
  repairedTrend: 25.0
};

const mockRecentReports = [
  {
    reportId: 101,
    citizenId: 3,
    citizenName: 'Demo Citizen',
    imagePath: '/uploads/reports/pothole_critical_1.jpg',
    latitude: 19.0628,
    longitude: 72.8462,
    streetName: 'Hill Road, Bandra West',
    wardId: 5,
    wardName: 'Ward 5 (H-West)',
    severity: 'CRITICAL',
    severityScore: 87,
    status: 'ASSIGNED',
    assignedWorkerId: 2,
    workerName: 'Demo Field Worker',
    description: 'Very deep pothole near the Bandstand intersection. High risk of accidents.',
    inputMethod: 'MANUAL',
    createdAt: new Date(Date.now() - 4 * 3600000).toISOString()
  },
  {
    reportId: 102,
    citizenId: 3,
    citizenName: 'Demo Citizen',
    imagePath: '/uploads/reports/pothole_moderate_1.jpg',
    latitude: 19.0596,
    longitude: 72.8295,
    streetName: 'Carter Road, Bandra',
    wardId: 5,
    wardName: 'Ward 5 (H-West)',
    severity: 'MODERATE',
    severityScore: 52,
    status: 'REPORTED',
    workerName: 'Unassigned',
    description: 'Large pothole near the walking track on Carter Road.',
    inputMethod: 'MANUAL',
    createdAt: new Date(Date.now() - 12 * 3600000).toISOString()
  },
  {
    reportId: 103,
    citizenId: 3,
    citizenName: 'Demo Citizen',
    imagePath: '/uploads/reports/pothole_minor_1.jpg',
    latitude: 19.0178,
    longitude: 72.8478,
    streetName: 'Sena Bhavan Marg, Dadar',
    wardId: 1,
    wardName: 'Ward 1 (A-Ward)',
    severity: 'MINOR',
    severityScore: 24,
    status: 'REPAIRED',
    assignedWorkerId: 2,
    workerName: 'Demo Field Worker',
    description: 'Small crack opening up near the traffic signal.',
    inputMethod: 'CAMERA_SCAN',
    createdAt: new Date(Date.now() - 48 * 3600000).toISOString(),
    repairedAt: new Date(Date.now() - 24 * 3600000).toISOString()
  }
];

const mockDailyChart = [
  { label: '12 May', value: 2 },
  { label: '13 May', value: 4 },
  { label: '14 May', value: 3 },
  { label: '15 May', value: 5 },
  { label: '16 May', value: 6 },
  { label: '17 May', value: 4 },
  { label: '18 May', value: 7 },
  { label: '19 May', value: 5 },
  { label: '20 May', value: 3 },
  { label: '21 May', value: 6 },
  { label: '22 May', value: 8 },
  { label: '23 May', value: 4 },
  { label: '24 May', value: 5 },
  { label: '25 May', value: 3 }
];

const mockSeverityChart = [
  { label: 'Minor', value: 12 },
  { label: 'Moderate', value: 18 },
  { label: 'Critical', value: 7 }
];

const mockMonthlyTrend = [
  { label: 'Jan', value: 15 },
  { label: 'Feb', value: 22 },
  { label: 'Mar', value: 28 },
  { label: 'Apr', value: 35 },
  { label: 'May', value: 42 }
];

const mockWardComparison = [
  { label: 'Ward 1', value: 8 },
  { label: 'Ward 2', value: 5 },
  { label: 'Ward 3', value: 12 },
  { label: 'Ward 4', value: 6 },
  { label: 'Ward 5', value: 15 },
  { label: 'Ward 6', value: 9 }
];

const mockResolutionTime = [
  { label: 'Minor', value: 1 },
  { label: 'Moderate', value: 3 },
  { label: 'Critical', value: 6 }
];

const mockAnalyticsSummary = {
  totalReports: 37,
  totalRepaired: 29,
  successRate: 78.4,
  mostReportedStreet: 'Linking Road, Bandra West',
  worstWard: 'Ward 5 (H-West)',
  mostActiveCitizen: 'Alice Citizen'
};

const mockTopCitizens = [
  { rank: 1, name: 'Alice Citizen', reportsSubmitted: 14, criticalFound: 4, points: 340 },
  { rank: 2, name: 'Bob Citizen', reportsSubmitted: 9, criticalFound: 2, points: 210 },
  { rank: 3, name: 'Charlie Dev', reportsSubmitted: 6, criticalFound: 1, points: 130 },
  { rank: 4, name: 'John Doe', reportsSubmitted: 4, criticalFound: 1, points: 90 },
  { rank: 5, name: 'Jane Smith', reportsSubmitted: 2, criticalFound: 0, points: 40 }
];

export const dashboardService = {
  getDashboardSummary: async () => {
    try {
      const response = await api.get('/dashboard/summary');
      return response.data;
    } catch (e) {
      console.warn('API Offline, using mock dashboard summary data');
      return mockSummary;
    }
  },

  getRecentReports: async (limit = 10) => {
    try {
      const response = await api.get(`/dashboard/recent?limit=${limit}`);
      return response.data;
    } catch (e) {
      console.warn('API Offline, using mock recent reports feed');
      return mockRecentReports.slice(0, limit);
    }
  },

  getDailyChart: async () => {
    try {
      const response = await api.get('/dashboard/chart/daily');
      return response.data;
    } catch (e) {
      console.warn('API Offline, using mock daily chart data');
      return mockDailyChart;
    }
  },

  getSeverityChart: async () => {
    try {
      const response = await api.get('/dashboard/chart/severity');
      return response.data;
    } catch (e) {
      console.warn('API Offline, using mock severity chart data');
      return mockSeverityChart;
    }
  },

  getAnalyticsMonthly: async (months = 12) => {
    try {
      const response = await api.get(`/analytics/monthly-trend?months=${months}`);
      return response.data;
    } catch (e) {
      console.warn('API Offline, using mock monthly trend data');
      return mockMonthlyTrend;
    }
  },

  getSeverityDistribution: async () => {
    try {
      const response = await api.get('/analytics/severity-distribution');
      return response.data;
    } catch (e) {
      console.warn('API Offline, using mock severity distribution data');
      return mockSeverityChart;
    }
  },

  getWardComparison: async () => {
    try {
      const response = await api.get('/analytics/ward-comparison');
      return response.data;
    } catch (e) {
      console.warn('API Offline, using mock ward comparison data');
      return mockWardComparison;
    }
  },

  getResolutionTime: async () => {
    try {
      const response = await api.get('/analytics/resolution-time');
      return response.data;
    } catch (e) {
      console.warn('API Offline, using mock resolution time data');
      return mockResolutionTime;
    }
  },

  getAnalyticsSummary: async () => {
    try {
      const response = await api.get('/analytics/summary');
      return response.data;
    } catch (e) {
      console.warn('API Offline, using mock analytics summary data');
      return mockAnalyticsSummary;
    }
  },

  getTopCitizens: async (limit = 10) => {
    try {
      const response = await api.get(`/analytics/top-citizens?limit=${limit}`);
      return response.data;
    } catch (e) {
      console.warn('API Offline, using mock leaderboard data');
      return mockTopCitizens.slice(0, limit);
    }
  },
};

export default dashboardService;
