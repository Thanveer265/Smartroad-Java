import api from './api';

// Shared local reports list for offline state simulation
let localReports = [
  {
    reportId: 1,
    citizenId: 3,
    citizenName: 'Demo Citizen',
    imagePath: '/uploads/reports/pothole_critical_1.jpg',
    afterImagePath: '/uploads/reports/pothole_repaired_1.jpg',
    latitude: 19.0628,
    longitude: 72.8462,
    streetName: 'Hill Road, Bandra West',
    wardId: 5,
    wardName: 'Ward 5 (H-West)',
    severity: 'CRITICAL',
    severityScore: 87,
    status: 'REPAIRED',
    assignedWorkerId: 2,
    workerName: 'Demo Field Worker',
    description: 'Very deep pothole near the Bandstand intersection. High risk of accidents.',
    inputMethod: 'MANUAL',
    createdAt: new Date(Date.now() - 10 * 86400000).toISOString(),
    repairedAt: new Date(Date.now() - 8 * 86400000).toISOString()
  },
  {
    reportId: 2,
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
    status: 'ASSIGNED',
    assignedWorkerId: 2,
    workerName: 'Demo Field Worker',
    description: 'Large pothole near the walking track on Carter Road.',
    inputMethod: 'MANUAL',
    createdAt: new Date(Date.now() - 5 * 86400000).toISOString()
  },
  {
    reportId: 3,
    citizenId: 4,
    citizenName: 'Alice Citizen',
    imagePath: '/uploads/reports/pothole_minor_1.jpg',
    latitude: 19.0178,
    longitude: 72.8478,
    streetName: 'Sena Bhavan Marg, Dadar',
    wardId: 1,
    wardName: 'Ward 1 (A-Ward)',
    severity: 'MINOR',
    severityScore: 24,
    status: 'REPORTED',
    workerName: 'Unassigned',
    description: 'Small crack opening up near the traffic signal.',
    inputMethod: 'CAMERA_SCAN',
    createdAt: new Date(Date.now() - 3 * 86400000).toISOString()
  },
  {
    reportId: 4,
    citizenId: 4,
    citizenName: 'Alice Citizen',
    imagePath: '/uploads/reports/pothole_critical_2.jpg',
    latitude: 19.1176,
    longitude: 72.8621,
    streetName: 'Metro Exit 2 Rd, Andheri East',
    wardId: 6,
    wardName: 'Ward 6 (K-West)',
    severity: 'CRITICAL',
    severityScore: 94,
    status: 'REPORTED',
    workerName: 'Unassigned',
    description: 'Craters formed directly at the highway entry point. Causes major congestion.',
    inputMethod: 'MANUAL',
    createdAt: new Date(Date.now() - 2 * 86400000).toISOString()
  }
];

export const reportService = {
  getReports: async (filters = {}) => {
    try {
      const params = new URLSearchParams();
      if (filters.severity) params.append('severity', filters.severity);
      if (filters.status) params.append('status', filters.status);
      if (filters.ward) params.append('ward', filters.ward);
      if (filters.dateFrom) params.append('dateFrom', filters.dateFrom);
      if (filters.dateTo) params.append('dateTo', filters.dateTo);
      if (filters.search) params.append('search', filters.search);
      if (filters.page !== undefined) params.append('page', filters.page);
      if (filters.size) params.append('size', filters.size);
      
      const response = await api.get(`/reports?${params.toString()}`);
      return response.data;
    } catch (e) {
      console.warn('API Offline, using mock reports list filter simulation');
      
      // Simulate filtering on client side
      let filtered = [...localReports];
      if (filters.severity) {
        filtered = filtered.filter(r => r.severity.toLowerCase() === filters.severity.toLowerCase());
      }
      if (filters.status) {
        filtered = filtered.filter(r => r.status.toLowerCase() === filters.status.toLowerCase());
      }
      if (filters.ward) {
        filtered = filtered.filter(r => r.wardId.toString() === filters.ward.toString());
      }
      if (filters.search) {
        const q = filters.search.toLowerCase();
        filtered = filtered.filter(r => r.streetName.toLowerCase().includes(q) || (r.description && r.description.toLowerCase().includes(q)));
      }

      // Pagination Mocking
      const page = filters.page || 0;
      const size = filters.size || 10;
      const paginated = filtered.slice(page * size, (page + 1) * size);

      return {
        content: paginated,
        totalPages: Math.ceil(filtered.length / size),
        totalElements: filtered.length,
        number: page
      };
    }
  },

  getReport: async (id) => {
    try {
      const response = await api.get(`/reports/${id}`);
      return response.data;
    } catch (e) {
      console.warn('API Offline, returning mock report ID: ' + id);
      const found = localReports.find(r => r.reportId.toString() === id.toString());
      if (found) return found;
      // return default mock if not found
      return localReports[0];
    }
  },

  submitReport: async (formData) => {
    try {
      const response = await api.post('/report/submit', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return response.data;
    } catch (e) {
      console.warn('API Offline, simulating successful local report submit');
      // Create a simulated report object
      const newReportId = localReports.length + 1;
      const newReport = {
        reportId: newReportId,
        citizenId: 3,
        citizenName: 'Demo Citizen',
        imagePath: '/uploads/reports/pothole_moderate_2.jpg',
        latitude: parseFloat(formData.get('latitude')) || 19.0596,
        longitude: parseFloat(formData.get('longitude')) || 72.8295,
        streetName: formData.get('streetName') || 'Sample Street Address',
        wardId: parseInt(formData.get('wardId')) || 5,
        wardName: 'Ward 5 (H-West)',
        severity: 'MODERATE',
        severityScore: 46,
        status: 'REPORTED',
        workerName: 'Unassigned',
        description: formData.get('description') || 'Simulated description.',
        inputMethod: formData.get('inputMethod') || 'MANUAL',
        createdAt: new Date().toISOString()
      };
      
      localReports = [newReport, ...localReports];
      return newReport;
    }
  },

  updateStatus: async (id, status) => {
    try {
      const response = await api.put(`/reports/${id}/status`, { status });
      return response.data;
    } catch (e) {
      console.warn(`API Offline, simulating local status update to ${status}`);
      localReports = localReports.map(r => {
        if (r.reportId.toString() === id.toString()) {
          const updated = { ...r, status: status.toUpperCase() };
          if (status.toUpperCase() === 'REPAIRED') {
            updated.repairedAt = new Date().toISOString();
            updated.afterImagePath = '/uploads/reports/pothole_repaired_2.jpg';
          }
          return updated;
        }
        return r;
      });
      return localReports.find(r => r.reportId.toString() === id.toString());
    }
  },

  assignWorker: async (reportId, workerId) => {
    try {
      const response = await api.put(`/reports/${reportId}/assign`, { workerId });
      return response.data;
    } catch (e) {
      console.warn(`API Offline, simulating local worker assignment: worker ${workerId}`);
      localReports = localReports.map(r => {
        if (r.reportId.toString() === reportId.toString()) {
          return {
            ...r,
            assignedWorkerId: workerId,
            workerName: workerId === 2 ? 'Demo Field Worker' : 'John Worker',
            status: 'ASSIGNED'
          };
        }
        return r;
      });
      return localReports.find(r => r.reportId.toString() === reportId.toString());
    }
  },

  exportCSV: async (filters = {}) => {
    try {
      const params = new URLSearchParams();
      if (filters.severity) params.append('severity', filters.severity);
      if (filters.status) params.append('status', filters.status);
      if (filters.ward) params.append('ward', filters.ward);
      const response = await api.get(`/reports/export?${params.toString()}`, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `reports_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (e) {
      console.warn('API Offline, simulating CSV download');
      const csvContent = "data:text/csv;charset=utf-8,Report ID,Street Name,Severity,Status\n" 
        + localReports.map(r => `${r.reportId},"${r.streetName}",${r.severity},${r.status}`).join("\n");
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", `reports_mock_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    }
  },

  analyzeImage: async (file) => {
    try {
      const formData = new FormData();
      formData.append('image', file);
      const response = await api.post('/detect/analyze', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return response.data;
    } catch (e) {
      console.warn('API Offline, returning simulated AI detection preview');
      return {
        detected: true,
        severity: 'MODERATE',
        severityScore: 52,
        contourArea: 7800,
        edgeDensity: 0.38,
        confidence: 0.89,
        annotatedImagePath: '/uploads/reports/pothole_moderate_1.jpg',
        boundingBox: { x: 100, y: 120, w: 200, h: 100 }
      };
    }
  },
};

export default reportService;
