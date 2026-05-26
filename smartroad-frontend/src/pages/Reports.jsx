import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import PageWrapper from '../components/layout/PageWrapper';
import GlassCard from '../components/common/GlassCard';
import SeverityBadge from '../components/common/SeverityBadge';
import StatusPill from '../components/common/StatusPill';
import { reportService } from '../services/reportService';
import api from '../services/api';
import { Search, Download, Calendar, Filter, ChevronLeft, ChevronRight } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'react-toastify';

export default function Reports() {
  const navigate = useNavigate();
  
  // Filters State
  const [search, setSearch] = useState('');
  const [severity, setSeverity] = useState('');
  const [status, setStatus] = useState('');
  const [wardId, setWardId] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  
  // Wards list
  const [wards, setWards] = useState([]);

  // Pagination & Reports Data
  const [reports, setReports] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);

  // Fetch Wards
  useEffect(() => {
    const fetchWards = async () => {
      try {
        const response = await api.get('/wards');
        setWards(response.data);
      } catch (e) {
        console.error('Failed to fetch wards list:', e);
      }
    };
    fetchWards();
  }, []);

  // Fetch Reports
  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const filters = {
        page,
        size: 10,
        search: search || undefined,
        severity: severity || undefined,
        status: status || undefined,
        ward: wardId || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined
      };
      
      const data = await reportService.getReports(filters);
      setReports(data.content);
      setTotalPages(data.totalPages);
      setTotalElements(data.totalElements);
    } catch (error) {
      console.error('Failed to load reports:', error);
      toast.error('Could not fetch reports data.');
    } finally {
      setLoading(false);
    }
  }, [page, search, severity, status, wardId, dateFrom, dateTo]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  // Export CSV
  const handleExport = async () => {
    try {
      toast.info('Compiling report list. Download starting…');
      await reportService.exportCSV({
        severity: severity || undefined,
        status: status || undefined,
        ward: wardId || undefined
      });
      toast.success('Reports CSV exported successfully.');
    } catch (e) {
      console.error(e);
      toast.error('Failed to export CSV.');
    }
  };

  const handleRowClick = (id) => {
    navigate(`/reports/${id}`);
  };

  return (
    <PageWrapper title="Road Hazard Directory">
      <div className="page-header">
        <div>
          <h1 className="page-title">Road Incident Registry</h1>
          <p className="page-subtitle">Filter, inspect, and export pothole logs.</p>
        </div>
        <button className="btn btn-primary" onClick={handleExport}>
          <Download size={16} /> Export CSV
        </button>
      </div>

      {/* CSS focus styling for keyboard accessibility */}
      <style>{`
        .clickable-row:focus-visible {
          outline: 2px solid var(--color-accent) !important;
          outline-offset: -2px;
          background: rgba(140, 176, 102, 0.06) !important;
        }
      `}</style>

      {/* Filter Toolbar */}
      <GlassCard style={{ padding: 20, marginBottom: 20 }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '2fr 1fr 1fr 1fr 1.5fr',
            gap: 16,
            alignItems: 'end'
          }}
          className="flex-col" // maps to layout responsive columns on mobile
        >
          {/* Search bar */}
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="search-incidents" className="form-label">Search Incidents</label>
            <div style={{ position: 'relative' }}>
              <Search
                size={16}
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#A9B8A5',
                }}
              />
              <input
                id="search-incidents"
                name="search"
                type="text"
                className="form-input"
                placeholder="Search street, description…"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(0);
                }}
                style={{ paddingLeft: 38 }}
              />
            </div>
          </div>

          {/* Severity */}
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="filter-severity" className="form-label">Severity Level</label>
            <select
              id="filter-severity"
              name="severity"
              className="form-select"
              value={severity}
              onChange={(e) => {
                setSeverity(e.target.value);
                setPage(0);
              }}
            >
              <option value="">All Severities</option>
              <option value="minor">Minor</option>
              <option value="moderate">Moderate</option>
              <option value="critical">Critical</option>
            </select>
          </div>

          {/* Status */}
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="filter-status" className="form-label">Incident Status</label>
            <select
              id="filter-status"
              name="status"
              className="form-select"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(0);
              }}
            >
              <option value="">All Statuses</option>
              <option value="reported">Reported</option>
              <option value="assigned">Assigned</option>
              <option value="repaired">Repaired</option>
              <option value="closed">Closed</option>
            </select>
          </div>

          {/* Wards list */}
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="filter-ward" className="form-label">Municipal Ward</label>
            <select
              id="filter-ward"
              name="ward"
              className="form-select"
              value={wardId}
              onChange={(e) => {
                setWardId(e.target.value);
                setPage(0);
              }}
            >
              <option value="">All Wards</option>
              {wards.map((w) => (
                <option key={w.wardId} value={w.wardId}>
                  {w.wardName}
                </option>
              ))}
            </select>
          </div>

          {/* Date range filters */}
          <div className="form-group" style={{ marginBottom: 0 }}>
            <span className="form-label">Date Range</span>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input
                id="filter-date-from"
                name="dateFrom"
                aria-label="Start Date"
                type="date"
                className="form-input"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setPage(0);
                }}
                style={{ padding: '8px 10px', fontSize: 12 }}
              />
              <span style={{ color: '#A9B8A5', fontSize: 12 }}>to</span>
              <input
                id="filter-date-to"
                name="dateTo"
                aria-label="End Date"
                type="date"
                className="form-input"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setPage(0);
                }}
                style={{ padding: '8px 10px', fontSize: 12 }}
              />
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Reports Table Card */}
      <GlassCard style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Street Address</th>
                <th>Municipal Ward</th>
                <th>Severity</th>
                <th>Status</th>
                <th>Citizen Reporter</th>
                <th>Date Logged</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '40px 0' }}>
                    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12 }}>
                      <div className="spinner-border" style={{
                        width: 20, height: 20,
                        border: '2px solid rgba(140, 176, 102, 0.2)',
                        borderTopColor: '#8CB066',
                        borderRadius: '50%',
                        animation: 'spin 1s linear infinite'
                      }} />
                      <span>Loading road records…</span>
                    </div>
                  </td>
                </tr>
              ) : reports.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '40px 0', color: '#738370' }}>
                    No reports match the active filters.
                  </td>
                </tr>
              ) : (
                reports.map((report) => (
                  <tr 
                    key={report.reportId} 
                    onClick={() => handleRowClick(report.reportId)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleRowClick(report.reportId);
                      }
                    }}
                    tabIndex={0}
                    role="button"
                    aria-label={`View details of incident SR-2026-${report.reportId} at ${report.streetName}`}
                    className="clickable-row"
                  >
                    <td style={{ fontWeight: 700, color: '#8CB066' }}>SR-{report.reportId}</td>
                    <td style={{ fontWeight: 600 }}>
                      {report.streetName}
                      {report.isDuplicate && (
                        <span 
                          style={{ 
                            marginLeft: 8, 
                            padding: '2px 6px', 
                            background: 'rgba(236, 214, 173, 0.15)', 
                            color: '#ECD6AD', 
                            borderRadius: 4, 
                            fontSize: 10,
                            fontWeight: 700,
                            border: '1px solid rgba(236, 214, 173, 0.3)'
                          }}
                        >
                          DUPLICATE
                        </span>
                      )}
                    </td>
                    <td>{report.wardName}</td>
                    <td>
                      <SeverityBadge severity={report.severity} />
                    </td>
                    <td>
                      <StatusPill status={report.status} />
                    </td>
                    <td style={{ color: '#A9B8A5' }}>{report.citizenName}</td>
                    <td style={{ color: '#A9B8A5', fontSize: 13 }}>
                      {format(new Date(report.createdAt), 'dd MMM yyyy HH:mm')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Table Pagination Controller */}
        {totalPages > 1 && (
          <div
            style={{
              padding: '16px 24px',
              borderTop: '1px solid rgba(140, 176, 102, 0.08)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}
          >
            <div style={{ fontSize: 13, color: '#A9B8A5' }}>
              Showing Page <strong style={{ color: '#ECD6AD' }}>{page + 1}</strong> of{' '}
              <strong style={{ color: '#ECD6AD' }}>{totalPages}</strong> ({totalElements} total entries)
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0}
                style={{ padding: '6px 10px' }}
              >
                <ChevronLeft size={16} /> Previous
              </button>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                disabled={page === totalPages - 1}
                style={{ padding: '6px 10px' }}
              >
                Next <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </GlassCard>
    </PageWrapper>
  );
}
