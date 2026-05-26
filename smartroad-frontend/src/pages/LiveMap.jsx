import { useState, useEffect, useCallback } from 'react';
import PageWrapper from '../components/layout/PageWrapper';
import GlassCard from '../components/common/GlassCard';
import SeverityBadge from '../components/common/SeverityBadge';
import StatusPill from '../components/common/StatusPill';
import { MapContainer, TileLayer, Marker, Popup, Circle, Polyline } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import api from '../services/api';
import {
  Layers,
  Download,
  Filter,
  Search,
  AlertTriangle,
  Heart,
  TrendingUp,
  MapPin,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'react-toastify';

export default function LiveMap() {
  const [reports, setReports] = useState([]);
  const [roadHealth, setRoadHealth] = useState([]);
  const [riskZones, setRiskZones] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [severityFilter, setSeverityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [wardFilter, setWardFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [wards, setWards] = useState([]);

  // Layers Toggles
  const [showPotholes, setShowPotholes] = useState(true);
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [showRoadHealth, setShowRoadHealth] = useState(false);
  const [showRiskZones, setShowRiskZones] = useState(false);

  const [mapCenter] = useState([19.0596, 72.8295]); // Mumbai Bandra
  const [exporting, setExporting] = useState(false);

  const loadMapData = useCallback(async () => {
    try {
      const [repRes, healthRes, riskRes, wardsRes] = await Promise.all([
        api.get('/reports?size=100'),
        api.get('/map/road-health'),
        api.get('/map/risk-zones'),
        api.get('/wards'),
      ]);
      setReports(repRes.data.content);
      setRoadHealth(healthRes.data);
      setRiskZones(riskRes.data);
      setWards(wardsRes.data);
    } catch (e) {
      console.error('Failed to load GIS data:', e);
      toast.error('Failed to load map data layers.');
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    loadMapData().finally(() => setLoading(false));
  }, [loadMapData]);

  // Filtered reports
  const getFilteredReports = () => {
    return reports.filter((r) => {
      const matchSeverity = !severityFilter || r.severity === severityFilter;
      const matchStatus = !statusFilter || r.status === statusFilter;
      const matchWard = !wardFilter || r.wardId.toString() === wardFilter;
      const matchSearch =
        !searchQuery || r.streetName.toLowerCase().includes(searchQuery.toLowerCase());
      return matchSeverity && matchStatus && matchWard && matchSearch;
    });
  };

  const filteredReports = getFilteredReports();

  // Color circle icons for severity
  const createMarkerIcon = (severity) => {
    const colors = {
      CRITICAL: '#ECD6AD',
      MODERATE: '#62823F',
      MINOR: '#8CB066',
    };
    const color = colors[severity] || '#8CB066';
    return L.divIcon({
      html: `<span style="background-color: ${color}; width: 14px; height: 14px; display: block; border-radius: 50%; border: 2px solid #fff; box-shadow: 0 0 10px ${color};" />`,
      className: 'custom-map-marker',
      iconSize: [14, 14],
      iconAnchor: [7, 7],
    });
  };

  // Road Health Overlay Color Codes
  const getHealthColor = (score) => {
    if (score >= 80) return '#8CB066'; // Good
    if (score >= 60) return '#62823F'; // Moderate
    return '#ECD6AD'; // Poor/Critical
  };

  // Simulate Map Screenshot Export
  const handleExportMap = () => {
    setExporting(true);
    toast.info('Rendering high-resolution GIS viewport…');
    setTimeout(() => {
      setExporting(false);
      toast.success('GIS map overlay exported successfully as smartroad_map_export.png!');
      // Trigger download simulation
      const link = document.createElement('a');
      link.href = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600"><rect width="800" height="600" fill="%230D1117"/><text x="20" y="40" fill="%2300D4FF" font-family="sans-serif" font-size="20" font-weight="bold">SmartRoad GIS Map Export</text></svg>';
      link.download = `smartroad_gis_export_${Date.now()}.png`;
      link.click();
    }, 2000);
  };

  return (
    <PageWrapper title="GIS Map Portal">
      <div className="page-header" style={{ marginBottom: 16 }}>
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            GIS Monitoring Center
            <span style={{ fontSize: 13, color: '#8CB066', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span className="badge-dot" style={{ background: '#8CB066', animation: 'pulse 1.5s infinite' }} />
              Active GIS
            </span>
          </h1>
          <p className="page-subtitle">Interactive map layers for city road defect density and predictive modeling.</p>
        </div>
        <button className="btn btn-primary" onClick={handleExportMap} disabled={exporting}>
          <Download size={16} aria-hidden="true" /> {exporting ? 'Exporting…' : 'Export Screenshot'}
        </button>
      </div>

      <div className="grid grid-70-30" style={{ height: 'calc(100vh - 210px)', minHeight: 500 }}>
        {/* Fullscreen Map Viewer */}
        <GlassCard style={{ padding: 0, overflow: 'hidden', position: 'relative' }}>
          {loading ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
              <div style={{ width: 40, height: 40, border: '3px solid rgba(140, 176, 102, 0.2)', borderTopColor: '#8CB066', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
            </div>
          ) : (
            <MapContainer center={mapCenter} zoom={13} style={{ height: '100%', width: '100%' }}>
              <TileLayer
                url={`https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}&key=${import.meta.env.VITE_GOOGLE_MAPS_API_KEY || 'AIzaSyDbZ8ojsWAjlXQDt0tiy4JHz7kEZI5CgXc'}`}
                attribution='&copy; Google Maps'
              />

              {/* Potholes Layer */}
              {showPotholes &&
                filteredReports.map((report) => (
                  <Marker
                    key={report.reportId}
                    position={[report.latitude, report.longitude]}
                    icon={createMarkerIcon(report.severity)}
                  >
                    <Popup>
                      <div style={{ fontFamily: 'sans-serif', fontSize: 13, width: 220 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, alignItems: 'center' }}>
                          <strong>SR-2026-{report.reportId}</strong>
                          <SeverityBadge severity={report.severity} />
                        </div>
                        {report.imagePath && (
                          <img
                            src={`http://localhost:8080${report.imagePath}`}
                            alt="Pothole"
                            style={{ width: '100%', height: 100, objectFit: 'cover', borderRadius: 8, marginBottom: 8 }}
                          />
                        )}
                        <p style={{ margin: '0 0 6px 0', color: '#ECD6AD', fontWeight: 500 }}>{report.streetName}</p>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <StatusPill status={report.status} />
                          <Link to={`/reports/${report.reportId}`} style={{ fontSize: 12, fontWeight: 600, color: '#8CB066' }}>
                            Inspect &rarr;
                          </Link>
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                ))}

              {/* Heatmap Layer (Simulated via overlay circles with soft glow) */}
              {showHeatmap &&
                reports.map((report) => (
                  <Circle
                    key={`heat-${report.reportId}`}
                    center={[report.latitude, report.longitude]}
                    radius={160}
                    pathOptions={{
                      fillColor: report.severity === 'CRITICAL' ? '#ECD6AD' : '#62823F',
                      fillOpacity: 0.12,
                      stroke: false,
                    }}
                  />
                ))}

              {/* Road Health Layer */}
              {showRoadHealth &&
                roadHealth.map((health) => {
                  // Find a report corresponding to this street to draw segments
                  const rep = reports.find((r) => r.streetName === health.streetName);
                  if (!rep) return null;
                  
                  return (
                    <Circle
                      key={`health-${health.segmentId}`}
                      center={[rep.latitude - 0.002, rep.longitude - 0.002]}
                      radius={120}
                      pathOptions={{
                        color: getHealthColor(health.healthScore),
                        fillColor: getHealthColor(health.healthScore),
                        fillOpacity: 0.35,
                        weight: 3,
                      }}
                    >
                      <Popup>
                        <div style={{ fontSize: 13, fontFamily: 'sans-serif' }}>
                          <strong>Road Health Audit</strong>
                          <p style={{ margin: '4px 0 0 0' }}>{health.streetName}</p>
                          <p style={{ margin: '4px 0 0 0' }}>
                            Score: <strong style={{ color: getHealthColor(health.healthScore) }}>{health.healthScore} / 100</strong>
                          </p>
                          <p style={{ margin: '2px 0 0 0' }}>Active defects: {health.activePotholes}</p>
                        </div>
                      </Popup>
                    </Circle>
                  );
                })}

              {/* Risk Zones Layer */}
              {showRiskZones &&
                riskZones.map((zone) => (
                  <Circle
                    key={`zone-${zone.zoneId}`}
                    center={[zone.latitude, zone.longitude]}
                    radius={220}
                    pathOptions={{
                      color: '#62823F',
                      dashArray: '8, 8',
                      fillColor: '#62823F',
                      fillOpacity: 0.08,
                      weight: 2,
                    }}
                  >
                    <Popup>
                      <div style={{ fontSize: 13, fontFamily: 'sans-serif', width: 220 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                          <strong style={{ color: '#62823F', display: 'flex', alignItems: 'center', gap: 4 }}>
                            <TrendingUp size={14} /> Risk Zone
                          </strong>
                          <span>{zone.confidenceScore}% Acc</span>
                        </div>
                        <p style={{ margin: '4px 0', color: '#ECD6AD' }}>{zone.streetName}</p>
                        <p style={{ margin: '0 0 6px 0', fontSize: 11, color: '#A9B8A5' }}>{zone.reason}</p>
                        <span style={{ fontSize: 11, color: '#62823F', fontWeight: 600 }}>
                          Forecast: {zone.predictedPotholes} predicted potholes
                        </span>
                      </div>
                    </Popup>
                  </Circle>
                ))}
            </MapContainer>
          )}

          {/* Floating Map Layers Selection Panel */}
          <div
            style={{
              position: 'absolute',
              top: 16,
              right: 16,
              zIndex: 1000,
              width: 190,
              background: 'rgba(22, 27, 39, 0.95)',
              border: '1px solid rgba(140, 176, 102, 0.2)',
              borderRadius: 12,
              padding: 14,
              boxShadow: '0 4px 20px rgba(0,0,0,0.5)',
              backdropFilter: 'blur(8px)',
            }}
          >
            <h4 style={{ fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, margin: '0 0 12px 0', color: '#8CB066' }}>
              <Layers size={14} /> Map Layers
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 12 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                <input type="checkbox" checked={showPotholes} onChange={() => setShowPotholes(!showPotholes)} />
                Potholes Pins
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                <input type="checkbox" checked={showHeatmap} onChange={() => setShowHeatmap(!showHeatmap)} />
                defect Heatmap
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                <input type="checkbox" checked={showRoadHealth} onChange={() => setShowRoadHealth(!showRoadHealth)} />
                Road Health Score
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                <input type="checkbox" checked={showRiskZones} onChange={() => setShowRiskZones(!showRiskZones)} />
                AI predicted Zones
              </label>
            </div>
          </div>
        </GlassCard>

        {/* Right Sidebar Control & Filter Panel */}
        <GlassCard style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 20 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, margin: 0 }}>
            <Filter size={18} color="#8CB066" /> GIS Controls
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Search */}
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="gis-search-address" className="form-label">Search Street Address</label>
              <div style={{ position: 'relative' }}>
                <input
                  id="gis-search-address"
                  name="searchAddress"
                  type="text"
                  className="form-input"
                  placeholder="e.g. Hill Road…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{ paddingLeft: 36 }}
                  autoComplete="street-address"
                />
                <Search size={14} aria-hidden="true" style={{ position: 'absolute', left: 12, top: 15, color: '#738370' }} />
              </div>
            </div>

            {/* Severity */}
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="gis-filter-severity" className="form-label">Filter Severity</label>
              <select 
                id="gis-filter-severity"
                name="severity"
                className="form-select" 
                value={severityFilter} 
                onChange={(e) => setSeverityFilter(e.target.value)}
                autoComplete="off"
              >
                <option value="">All Severities</option>
                <option value="CRITICAL">Critical Only</option>
                <option value="MODERATE">Moderate Only</option>
                <option value="MINOR">Minor Only</option>
              </select>
            </div>

            {/* Status */}
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="gis-filter-status" className="form-label">Filter Status</label>
              <select 
                id="gis-filter-status"
                name="status"
                className="form-select" 
                value={statusFilter} 
                onChange={(e) => setStatusFilter(e.target.value)}
                autoComplete="off"
              >
                <option value="">All Statuses</option>
                <option value="REPORTED">Reported</option>
                <option value="ASSIGNED">Assigned</option>
                <option value="REPAIRED">Repaired</option>
                <option value="CLOSED">Closed</option>
              </select>
            </div>

            {/* Ward */}
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="gis-filter-ward" className="form-label">Filter Ward Zone</label>
              <select 
                id="gis-filter-ward"
                name="ward"
                className="form-select" 
                value={wardFilter} 
                onChange={(e) => setWardFilter(e.target.value)}
                autoComplete="off"
              >
                <option value="">All Wards</option>
                {wards.map((w) => (
                  <option key={w.wardId} value={w.wardId}>
                    {w.wardName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="divider" />

          {/* Quick stats on filtered pins */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 1, justifyContent: 'flex-end' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span style={{ color: '#A9B8A5' }}>Filtered Defects:</span>
              <strong style={{ color: '#8CB066' }}>{filteredReports.length}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span style={{ color: '#A9B8A5' }}>Critical Active:</span>
              <strong style={{ color: '#ECD6AD' }}>
                {filteredReports.filter((r) => r.severity === 'CRITICAL' && r.status === 'REPORTED').length}
              </strong>
            </div>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setSeverityFilter('');
                setStatusFilter('');
                setWardFilter('');
                setSearchQuery('');
              }}
              style={{ width: '100%', height: 38, gap: 6, marginTop: 10 }}
            >
              <RefreshCw size={12} /> Reset GIS Filters
            </button>
          </div>
        </GlassCard>
      </div>
    </PageWrapper>
  );
}
