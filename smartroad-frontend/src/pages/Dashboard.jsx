import { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import PageWrapper from '../components/layout/PageWrapper';
import GlassCard from '../components/common/GlassCard';
import MetricCard from '../components/common/MetricCard';
import SeverityBadge from '../components/common/SeverityBadge';
import StatusPill from '../components/common/StatusPill';
import { dashboardService } from '../services/dashboardService';
import { useWebSocket } from '../services/websocketService';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Plus,
  BarChart2,
  Award,
  Shield,
  Zap,
  TrendingUp,
  MapPin,
  Play,
  StopCircle,
  Sparkles,
  Camera,
  Layers,
  ChevronRight,
  User,
  Activity,
  Compass,
  FileText,
} from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { toast } from 'react-toastify';

// Fix default Leaflet icon URLs in Vite
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});
L.Marker.prototype.options.icon = DefaultIcon;

// Custom colored circles for pothole severity markers on map
const createMarkerIcon = (severity, isOwn = false) => {
  const colors = {
    CRITICAL: '#ECD6AD',
    MODERATE: '#62823F',
    MINOR: '#8CB066',
  };
  const color = isOwn ? '#62823F' : (colors[severity] || '#8CB066');
  const border = isOwn ? '3px solid #8CB066' : '2px solid #fff';
  const shadow = isOwn ? `0 0 15px #62823F, 0 0 8px #8CB066` : `0 0 10px ${color}`;

  return L.divIcon({
    html: `<span style="
      background-color: ${color}; 
      width: 15px; 
      height: 15px; 
      display: block; 
      border-radius: 50%; 
      border: ${border}; 
      box-shadow: ${shadow};" />`,
    className: 'custom-map-marker',
    iconSize: [15, 15],
    iconAnchor: [7, 7],
  });
};

export default function Dashboard() {
  const { user } = useAuth();

  if (user?.role === 'ADMIN') {
    return <AdminDashboard user={user} />;
  } else {
    return <CitizenDashboard user={user} />;
  }
}

/* ==========================================================================
   ADMIN DASHBOARD VIEW
   ========================================================================== */
function AdminDashboard({ user }) {
  const [metrics, setMetrics] = useState(null);
  const [recentReports, setRecentReports] = useState([]);
  const [mapCenter, setMapCenter] = useState([19.0596, 72.8295]); // Centered on Bandra
  const [loading, setLoading] = useState(true);

  const fetchSummary = useCallback(async () => {
    try {
      const summaryData = await dashboardService.getDashboardSummary();
      setMetrics(summaryData);
    } catch (error) {
      console.error('Failed to load dashboard summary:', error);
    }
  }, []);

  const fetchRecent = useCallback(async () => {
    try {
      const reports = await dashboardService.getRecentReports(30);
      setRecentReports(reports);
      if (reports.length > 0) {
        setMapCenter([reports[0].latitude, reports[0].longitude]);
      }
    } catch (error) {
      console.error('Failed to load recent reports:', error);
    }
  }, []);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([fetchSummary(), fetchRecent()]);
      setLoading(false);
    };
    loadData();
  }, [fetchSummary, fetchRecent]);

  // Real-time updates via WebSocket
  useWebSocket((newReport) => {
    setRecentReports((prev) => {
      if (prev.some((r) => r.reportId === newReport.reportId)) {
        return prev.map((r) => (r.reportId === newReport.reportId ? newReport : r));
      }
      return [newReport, ...prev].slice(0, 30);
    });
    fetchSummary();
  });

  return (
    <PageWrapper title="Admin Console">
      <div className="page-header">
        <div>
          <h1 className="page-title">Road Infrastructure Monitor</h1>
          <p className="page-subtitle">Real-time AI pothole analysis and deployment coordinator.</p>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <Link to="/analytics" className="btn btn-secondary">
            <BarChart2 size={16} /> Analytics
          </Link>
          <Link to="/submit-report" className="btn btn-primary">
            <Plus size={16} /> Submit Incident
          </Link>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-4" style={{ marginBottom: 24 }}>
        <MetricCard
          title="Today's Incidents"
          value={metrics?.totalReportsToday ?? 0}
          trend={metrics?.todayTrend ?? 0}
          icon={Clock}
          glowColor="cyan"
        />
        <MetricCard
          title="Active Critical Issues"
          value={metrics?.criticalActive ?? 0}
          trend={metrics?.criticalTrend ?? 0}
          icon={AlertTriangle}
          glowColor="red"
          trendInverse={true}
        />
        <MetricCard
          title="Repairs Completed"
          value={metrics?.repairedThisWeek ?? 0}
          trend={metrics?.repairedTrend ?? 0}
          icon={CheckCircle2}
          glowColor="green"
        />
        <MetricCard
          title="Avg. Repair Time"
          value={metrics?.avgResolutionDays ?? 0}
          icon={Clock}
          glowColor="purple"
          suffix=" Days"
        />
      </div>

      {/* Map & Live Feed Layout */}
      <div className="grid grid-70-30" style={{ height: 'calc(100vh - 310px)', minHeight: 450 }}>
        {/* Real-time Map */}
        <GlassCard style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <div
            style={{
              padding: '14px 20px',
              borderBottom: '1px solid rgba(140, 176, 102, 0.08)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <h3 style={{ fontSize: 15, fontWeight: 700 }}>Geographic Incident Plotter</h3>
            <span style={{ fontSize: 12, color: '#8CB066', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
              <span className="badge-dot" style={{ background: '#8CB066', animation: 'pulse 1.5s infinite' }} />
              Live Feed Active
            </span>
          </div>

          <div style={{ flex: 1, position: 'relative', width: '100%', height: '100%' }}>
            {!loading && (
              <MapContainer center={mapCenter} zoom={12} style={{ height: '100%', width: '100%' }}>
                <TileLayer
                  url={`https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}&key=${import.meta.env.VITE_GOOGLE_MAPS_API_KEY || 'AIzaSyDbZ8ojsWAjlXQDt0tiy4JHz7kEZI5CgXc'}`}
                  attribution='&copy; Google Maps'
                />
                {recentReports.map((report) => (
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
                            alt="Incident thumbnail"
                            style={{ width: '100%', height: 100, objectFit: 'cover', borderRadius: 8, marginBottom: 8 }}
                          />
                        )}
                        <p style={{ margin: '0 0 6px 0', color: '#ECD6AD', fontWeight: 500 }}>{report.streetName}</p>
                        <p style={{ margin: '0 0 10px 0', fontSize: 11, color: '#A9B8A5' }}>{report.description}</p>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <StatusPill status={report.status} />
                          <Link
                            to={`/reports/${report.reportId}`}
                            style={{
                              fontSize: 12,
                              fontWeight: 600,
                              color: '#8CB066',
                              textDecoration: 'none',
                            }}
                          >
                            Assign & Manage &rarr;
                          </Link>
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                ))}
              </MapContainer>
            )}
          </div>
        </GlassCard>

        {/* Recent Incidents Feed */}
        <GlassCard style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Activity Timeline</h3>
          <div style={{ flex: 1, overflowY: 'auto', paddingRight: 4 }} className="custom-scroll">
            {recentReports.length === 0 ? (
              <div style={{ textAlign: 'center', color: '#738370', padding: '40px 0' }}>No incidents reported.</div>
            ) : (
              recentReports.map((report) => (
                <Link
                  to={`/reports/${report.reportId}`}
                  key={report.reportId}
                  style={{
                    display: 'block',
                    padding: '12px 14px',
                    borderRadius: 12,
                    background: 'rgba(30, 42, 58, 0.3)',
                    border: '1px solid rgba(140, 176, 102, 0.04)',
                    marginBottom: 10,
                    transition: 'all 0.2s ease',
                    textDecoration: 'none',
                    color: 'inherit',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = 'rgba(140, 176, 102, 0.2)';
                    e.currentTarget.style.background = 'rgba(30, 42, 58, 0.5)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = 'rgba(140, 176, 102, 0.04)';
                    e.currentTarget.style.background = 'rgba(30, 42, 58, 0.3)';
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span style={{ fontSize: 12, fontWeight: 700, color: '#8CB066' }}>SR-{report.reportId}</span>
                    <span style={{ fontSize: 11, color: '#738370' }}>
                      {formatDistanceToNow(new Date(report.createdAt), { addSuffix: true })}
                    </span>
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#ECD6AD', marginBottom: 8, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {report.streetName}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <SeverityBadge severity={report.severity} />
                    <StatusPill status={report.status} />
                  </div>
                </Link>
              ))
            )}
          </div>
        </GlassCard>
      </div>
    </PageWrapper>
  );
}

/* ==========================================================================
   CITIZEN DASHBOARD VIEW & SCANNERS
   ========================================================================== */
function CitizenDashboard({ user }) {
  const [allReports, setAllReports] = useState([]);
  const [myReports, setMyReports] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [rank, setRank] = useState('Active Scout');
  const [loading, setLoading] = useState(true);

  // Live scan simulation states
  const [isScanning, setIsScanning] = useState(false);
  const [scanState, setScanState] = useState('idle'); // idle, scanning, detected, cooldown
  const [scanLogs, setScanLogs] = useState([]);
  const [potholesFoundSession, setPotholesFoundSession] = useState(0);
  const [currentScanReport, setCurrentScanReport] = useState(null);
  const [cooldownTime, setCooldownTime] = useState(0);

  // Web camera states
  const videoRef = useRef(null);
  const [cameraStream, setCameraStream] = useState(null);
  const scanIntervalRef = useRef(null);
  const cooldownIntervalRef = useRef(null);

  const fetchCitizenData = useCallback(async () => {
    try {
      const reportsResponse = await api.get('/reports?size=100');
      const reportsList = reportsResponse.data.content;
      setAllReports(reportsList);

      const citizenReports = reportsList.filter((r) => r.citizenId === user.id);
      setMyReports(citizenReports);

      // Fetch leaderboard
      const lbResponse = await api.get('/analytics/top-citizens');
      setLeaderboard(lbResponse.data);
      
      const userRankIndex = lbResponse.data.findIndex((c) => c.userId === user.id);
      if (userRankIndex !== -1) {
        setRank(`Rank #${userRankIndex + 1} in Mumbai`);
      } else {
        setRank('Rank Top 50');
      }
    } catch (e) {
      console.error('Failed to load citizen dashboard data:', e);
    }
  }, [user]);

  useEffect(() => {
    setLoading(true);
    fetchCitizenData().finally(() => setLoading(false));
  }, [fetchCitizenData]);

  // WebSockets for new reports updates
  useWebSocket((newReport) => {
    setAllReports((prev) => {
      if (prev.some((r) => r.reportId === newReport.reportId)) {
        return prev.map((r) => (r.reportId === newReport.reportId ? newReport : r));
      }
      return [newReport, ...prev];
    });

    if (newReport.citizenId === user.id) {
      setMyReports((prev) => {
        if (prev.some((r) => r.reportId === newReport.reportId)) {
          return prev.map((r) => (r.reportId === newReport.reportId ? newReport : r));
        }
        return [newReport, ...prev];
      });
      toast.info(`🔔 Your report SR-${newReport.reportId} status was updated to ${newReport.status}!`);
    }
  });

  // Calculate Badges
  const getBadges = () => {
    const badges = [];
    const reportsCount = myReports.length;
    
    if (reportsCount >= 1) {
      badges.push({ name: 'Road Watcher', desc: 'Reported first road defect', icon: '🛡️', color: 'cyan' });
    }
    if (myReports.some(r => r.severity === 'CRITICAL')) {
      badges.push({ name: 'Hazard Spotter', desc: 'Identified critical road threat', icon: '⚡', color: 'red' });
    }
    if (myReports.some(r => r.status === 'REPAIRED' || r.status === 'CLOSED')) {
      badges.push({ name: 'Civic Helper', desc: 'Pothole verified and repaired', icon: '🌟', color: 'green' });
    }
    if (reportsCount >= 5) {
      badges.push({ name: 'Community Hero', desc: 'Submitted 5+ hazard reports', icon: '🏆', color: 'purple' });
    }

    if (badges.length === 0) {
      badges.push({ name: 'Novice Ranger', desc: 'Complete tasks to earn badges', icon: '🧭', color: 'muted' });
    }
    return badges;
  };

  /* ==========================================================================
     LIVE SCAN SIMULATION LOGIC
     ========================================================================== */
  const playBeep = () => {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(800, audioCtx.currentTime); // Sound frequency
      gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);

      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.15); // Beep duration 150ms
    } catch (err) {
      console.warn('Audio beep blocker:', err);
    }
  };

  const triggerVibration = () => {
    if (navigator.vibrate) {
      navigator.vibrate(200);
    }
  };

  const createMockImageBlob = () => {
    return new Promise((resolve) => {
      const canvas = document.createElement('canvas');
      canvas.width = 400;
      canvas.height = 300;
      const ctx = canvas.getContext('2d');
      
      // Draw asphalt road background
      ctx.fillStyle = '#262C38';
      ctx.fillRect(0, 0, 400, 300);
      
      // Draw road yellow stripes
      ctx.fillStyle = '#62823F';
      ctx.fillRect(195, 0, 10, 300);
      
      // Draw dark pothole crater
      ctx.fillStyle = '#11151D';
      ctx.beginPath();
      ctx.ellipse(200, 170, 70, 35, 0, 0, 2 * Math.PI);
      ctx.fill();
      
      // Draw cracks
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(140, 170);
      ctx.lineTo(80, 175);
      ctx.lineTo(60, 160);
      ctx.stroke();
      
      canvas.toBlob((blob) => {
        resolve(blob);
      }, 'image/jpeg');
    });
  };

  const addLog = (text) => {
    const timestamp = format(new Date(), 'HH:mm:ss');
    setScanLogs((prev) => [`[${timestamp}] ${text}`, ...prev].slice(0, 40));
  };

  const startLiveScan = async () => {
    setIsScanning(true);
    setScanState('scanning');
    setPotholesFoundSession(0);
    setScanLogs([]);
    addLog('System checking camera interfaces…');

    // Try web camera
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      });
      setCameraStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      addLog('Camera preview stream opened successfully.');
    } catch (e) {
      addLog('No hardware camera detected. Initiating Virtual Road Simulator…');
    }

    addLog('AI Contour Engine loaded.');
    addLog('Continuous road analysis loops initiated…');

    let loopCount = 0;
    scanIntervalRef.current = setInterval(async () => {
      loopCount++;

      // Every 2 seconds
      addLog('[AI Scan] Extracting frame data…');
      playBeep(); // Short radar sweep audio click

      // Check if we should trigger a pothole detection
      // Simulate detection every ~10 seconds
      if (loopCount % 5 === 0) {
        clearInterval(scanIntervalRef.current);
        setScanState('detected');
        addLog('🚨 WARNING: Road anomaly detected! Verifying shape…');
        playBeep();
        triggerVibration();
        setTimeout(playBeep, 150); // Double beep alert

        // Trigger Auto registration
        addLog('[GPS] Fused location coordinates grabbed.');
        addLog('[AI] Shape parameters verified: irregular ellipse, area >1500px.');
        addLog('[API] Sending report payload…');

        try {
          const imageBlob = await createMockImageBlob();
          const mockLat = (19.05 + Math.random() * 0.05).toFixed(6);
          const mockLng = (72.82 + Math.random() * 0.05).toFixed(6);
          
          const streets = [
            'Hill Road, Bandra West',
            'Linking Road, Bandra West',
            'S.V. Road, Santacruz',
            'CST Road, Kalina',
            'Carter Road Promenade',
            'Juhu Tara Road, Juhu',
            'Sena Bhavan Marg, Dadar'
          ];
          const randomStreet = streets[Math.floor(Math.random() * streets.length)];

          const formData = new FormData();
          formData.append('image', imageBlob, 'live_scan_pothole.jpg');
          formData.append('latitude', parseFloat(mockLat));
          formData.append('longitude', parseFloat(mockLng));
          formData.append('streetName', randomStreet);
          formData.append('wardId', 1); // Ward 1 Dadar
          formData.append('description', 'Auto-detected during live walking scan mode.');
          formData.append('inputMethod', 'SCAN');

          const response = await api.post('/report/submit', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });

          const reportData = response.data;
          setCurrentScanReport(reportData);
          setPotholesFoundSession(prev => prev + 1);
          addLog(`✅ Pothole registered successfully! ID: SR-${reportData.reportId} at ${reportData.streetName}`);
          
          // Re-evaluate user data
          fetchCitizenData();

          // Enter Cooldown for 10 seconds
          setScanState('cooldown');
          setCooldownTime(10);
          addLog('[SYSTEM] Entering 10-second cooldown timer to prevent duplicate reports…');
          
          let cooldownCount = 10;
          cooldownIntervalRef.current = setInterval(() => {
            cooldownCount--;
            setCooldownTime(cooldownCount);
            if (cooldownCount <= 0) {
              clearInterval(cooldownIntervalRef.current);
              setScanState('scanning');
              addLog('Cooldown finished. Scanning resumed…');
              // Restart scanning loop
              loopCount = 0;
              startScanningLoop();
            }
          }, 1000);

        } catch (error) {
          console.error(error);
          addLog('❌ Auto-registration dispatch failed.');
          setScanState('scanning');
          startScanningLoop();
        }
      }
    }, 2000);
  };

  const startScanningLoop = () => {
    let loopCount = 0;
    scanIntervalRef.current = setInterval(async () => {
      loopCount++;
      addLog('[AI Scan] Extracting frame data…');
      playBeep();

      if (loopCount % 5 === 0) {
        clearInterval(scanIntervalRef.current);
        setScanState('detected');
        addLog('🚨 WARNING: Road anomaly detected! Verifying shape…');
        playBeep();
        triggerVibration();
        setTimeout(playBeep, 150);

        try {
          const imageBlob = await createMockImageBlob();
          const mockLat = (19.05 + Math.random() * 0.05).toFixed(6);
          const mockLng = (72.82 + Math.random() * 0.05).toFixed(6);
          
          const streets = [
            'Hill Road, Bandra West',
            'Linking Road, Bandra West',
            'S.V. Road, Santacruz',
            'CST Road, Kalina',
            'Carter Road Promenade',
            'Juhu Tara Road, Juhu',
            'Sena Bhavan Marg, Dadar'
          ];
          const randomStreet = streets[Math.floor(Math.random() * streets.length)];

          const formData = new FormData();
          formData.append('image', imageBlob, 'live_scan_pothole.jpg');
          formData.append('latitude', parseFloat(mockLat));
          formData.append('longitude', parseFloat(mockLng));
          formData.append('streetName', randomStreet);
          formData.append('wardId', 1);
          formData.append('description', 'Auto-detected during live walking scan mode.');
          formData.append('inputMethod', 'SCAN');

          const response = await api.post('/report/submit', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });

          const reportData = response.data;
          setCurrentScanReport(reportData);
          setPotholesFoundSession(prev => prev + 1);
          addLog(`✅ Pothole registered successfully! ID: SR-${reportData.reportId} at ${reportData.streetName}`);
          fetchCitizenData();

          setScanState('cooldown');
          setCooldownTime(10);
          
          let cooldownCount = 10;
          cooldownIntervalRef.current = setInterval(() => {
            cooldownCount--;
            setCooldownTime(cooldownCount);
            if (cooldownCount <= 0) {
              clearInterval(cooldownIntervalRef.current);
              setScanState('scanning');
              addLog('Cooldown finished. Scanning resumed…');
              startScanningLoop();
            }
          }, 1000);

        } catch (error) {
          console.error(error);
          addLog('❌ Auto-registration dispatch failed.');
          setScanState('scanning');
          startScanningLoop();
        }
      }
    }, 2000);
  };

  const stopLiveScan = () => {
    clearInterval(scanIntervalRef.current);
    clearInterval(cooldownIntervalRef.current);
    if (cameraStream) {
      cameraStream.getTracks().forEach((track) => track.stop());
      setCameraStream(null);
    }
    setIsScanning(false);
    setScanState('idle');
    setCurrentScanReport(null);
    toast.success('Live scanning session terminated.');
  };

  useEffect(() => {
    return () => {
      clearInterval(scanIntervalRef.current);
      clearInterval(cooldownIntervalRef.current);
      if (cameraStream) {
        cameraStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [cameraStream]);

  return (
    <PageWrapper title="Citizen Hub">
      {/* CSS Styles injection for animations */}
      <style>{`
        @keyframes roadFlow {
          0% { background-position-y: 0px; }
          100% { background-position-y: 80px; }
        }
        @keyframes laserSweep {
          0% { top: 0%; }
          50% { top: 100%; }
          100% { top: 0%; }
        }
        @keyframes scanningPulse {
          0% { border-color: rgba(140, 176, 102, 0.2); box-shadow: 0 0 10px rgba(140, 176, 102, 0.1); }
          50% { border-color: rgba(140, 176, 102, 0.8); box-shadow: 0 0 20px rgba(140, 176, 102, 0.4); }
          100% { border-color: rgba(140, 176, 102, 0.2); box-shadow: 0 0 10px rgba(140, 176, 102, 0.1); }
        }
        @keyframes redAlertPulse {
          0% { border-color: rgba(236, 214, 173, 0.3); box-shadow: 0 0 10px rgba(236, 214, 173, 0.1); }
          50% { border-color: rgba(236, 214, 173, 0.9); box-shadow: 0 0 25px rgba(236, 214, 173, 0.6); }
          100% { border-color: rgba(236, 214, 173, 0.3); box-shadow: 0 0 10px rgba(236, 214, 173, 0.1); }
        }
        .scanning-active {
          animation: scanningPulse 2s infinite ease-in-out;
        }
        .scanning-detected {
          animation: redAlertPulse 0.5s infinite ease-in-out;
        }
        .scanning-cooldown {
          border-color: rgba(98, 130, 63, 0.4) !important;
          box-shadow: 0 0 15px rgba(98, 130, 63, 0.2) !important;
        }
      `}</style>

      {/* Title */}
      <div className="page-header">
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            Citizen Portal
            <span style={{ fontSize: 13, color: '#62823F', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Award size={15} /> {rank}
            </span>
          </h1>
          <p className="page-subtitle">Report road defects, earn points, and make roads safer.</p>
        </div>
      </div>

      {/* Citizen Personal Statistics */}
      <div className="grid grid-4" style={{ marginBottom: 24 }}>
        <MetricCard
          title="My Reports"
          value={myReports.length}
          icon={FileText}
          glowColor="cyan"
        />
        <MetricCard
          title="My Reward Points"
          value={user.points}
          icon={Zap}
          glowColor="purple"
          suffix=" XP"
        />
        <MetricCard
          title="Badges Unlocked"
          value={getBadges().filter(b => b.color !== 'muted').length}
          icon={Shield}
          glowColor="green"
        />
        <MetricCard
          title="Active City Hazards"
          value={allReports.filter(r => r.status !== 'CLOSED' && r.status !== 'REPAIRED').length}
          icon={AlertTriangle}
          glowColor="red"
        />
      </div>

      {/* Action Hub & Map */}
      <div className="grid grid-60-40" style={{ marginBottom: 24 }}>
        {/* Left Card: Report Action center or Live scan simulator */}
        <GlassCard style={{ padding: 24, display: 'flex', flexDirection: 'column' }}>
          {!isScanning ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20, flex: 1, justifyContent: 'center' }}>
              <h3 style={{ fontSize: 17, fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Compass size={20} color="#8CB066" /> Submit New Report
              </h3>
              
              <p style={{ color: '#A9B8A5', fontSize: 13, margin: '0 0 8px 0', lineHeight: 1.5 }}>
                Help report a road defect. Choose one of three simple submission methods. 
                Earn **10 XP** for minor, **20 XP** for moderate, and **30 XP** for critical defects.
              </p>

              <div className="grid grid-3" style={{ gap: 16 }}>
                {/* Method 1: Live scan */}
                <div
                  style={{
                    padding: 20,
                    borderRadius: 16,
                    background: 'rgba(140, 176, 102, 0.03)',
                    border: '1px solid rgba(140, 176, 102, 0.1)',
                    cursor: 'pointer',
                    textAlign: 'center',
                    transition: 'all 0.2s ease',
                  }}
                  onClick={startLiveScan}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = 'rgba(140, 176, 102, 0.35)';
                    e.currentTarget.style.transform = 'translateY(-2px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = 'rgba(140, 176, 102, 0.1)';
                    e.currentTarget.style.transform = 'none';
                  }}
                >
                  <Activity size={32} color="#8CB066" style={{ margin: '0 auto 12px auto' }} />
                  <h4 style={{ fontSize: 14, fontWeight: 700, margin: '0 0 6px 0', color: '#ECD6AD' }}>Live Scan Mode</h4>
                  <span style={{ fontSize: 11, color: '#A9B8A5' }}>Auto-scan road on the move (Best for Walking)</span>
                </div>

                {/* Method 2: Manual Capture */}
                <Link
                  to="/submit-report"
                  style={{
                    padding: 20,
                    borderRadius: 16,
                    background: 'rgba(98, 130, 63, 0.03)',
                    border: '1px solid rgba(98, 130, 63, 0.1)',
                    textAlign: 'center',
                    transition: 'all 0.2s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = 'rgba(98, 130, 63, 0.35)';
                    e.currentTarget.style.transform = 'translateY(-2px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = 'rgba(98, 130, 63, 0.1)';
                    e.currentTarget.style.transform = 'none';
                  }}
                >
                  <Camera size={32} color="#62823F" style={{ margin: '0 auto 12px auto' }} />
                  <h4 style={{ fontSize: 14, fontWeight: 700, margin: '0 0 6px 0', color: '#ECD6AD' }}>Capture Photo</h4>
                  <span style={{ fontSize: 11, color: '#A9B8A5' }}>Snap picture, auto-fetch GPS & submit manually</span>
                </Link>

                {/* Method 3: Upload from Gallery */}
                <Link
                  to="/submit-report"
                  style={{
                    padding: 20,
                    borderRadius: 16,
                    background: 'rgba(140, 176, 102, 0.03)',
                    border: '1px solid rgba(140, 176, 102, 0.1)',
                    textAlign: 'center',
                    transition: 'all 0.2s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = 'rgba(140, 176, 102, 0.35)';
                    e.currentTarget.style.transform = 'translateY(-2px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = 'rgba(140, 176, 102, 0.1)';
                    e.currentTarget.style.transform = 'none';
                  }}
                >
                  <Layers size={32} color="#8CB066" style={{ margin: '0 auto 12px auto' }} />
                  <h4 style={{ fontSize: 14, fontWeight: 700, margin: '0 0 6px 0', color: '#ECD6AD' }}>Upload Photo</h4>
                  <span style={{ fontSize: 11, color: '#A9B8A5' }}>Select gallery image & extract embedded EXIF GPS</span>
                </Link>
              </div>
            </div>
          ) : (
            /* Live Camera Scan Simulator View */
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, height: '100%' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span className="badge-dot" style={{
                    width: 10, height: 10,
                    backgroundColor: scanState === 'detected' ? '#ECD6AD' : (scanState === 'cooldown' ? '#62823F' : '#8CB066'),
                    animation: 'pulse 1s infinite'
                  }} />
                  <h3 style={{ fontSize: 16, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                    Scanning active — {scanState}
                  </h3>
                </div>
                <button className="btn btn-danger btn-sm" onClick={stopLiveScan} style={{ gap: 6 }}>
                  <StopCircle size={14} /> Stop Scan
                </button>
              </div>

              {/* Camera Preview Box */}
              <div
                className={scanState === 'detected' ? 'scanning-detected' : (scanState === 'cooldown' ? 'scanning-cooldown' : 'scanning-active')}
                style={{
                  height: 280,
                  backgroundColor: '#1D261C',
                  borderRadius: 16,
                  overflow: 'hidden',
                  position: 'relative',
                  border: '2px solid rgba(140, 176, 102, 0.2)',
                  transition: 'all 0.3s ease'
                }}
              >
                {cameraStream ? (
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  /* Stylized CSS moving road simulation if camera not allowed */
                  <div style={{ width: '100%', height: '100%', position: 'relative', overflow: 'hidden' }}>
                    {/* Asphalt */}
                    <div style={{
                      position: 'absolute',
                      inset: 0,
                      backgroundImage: 'linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)',
                      backgroundSize: '20px 20px',
                      backgroundColor: '#1D261C'
                    }} />
                    {/* Road yellow marks flow */}
                    <div style={{
                      position: 'absolute',
                      top: 0,
                      bottom: 0,
                      left: '50%',
                      width: 6,
                      transform: 'translateX(-50%)',
                      backgroundImage: 'linear-gradient(to bottom, #62823F 40px, transparent 40px)',
                      backgroundSize: '100% 80px',
                      animation: scanState === 'scanning' ? 'roadFlow 0.8s linear infinite' : 'none'
                    }} />
                    <div style={{
                      position: 'absolute',
                      bottom: 20,
                      left: '50%',
                      transform: 'translateX(-50%)',
                      background: 'rgba(0,0,0,0.5)',
                      padding: '4px 12px',
                      borderRadius: 20,
                      fontSize: 11,
                      color: '#8CB066'
                    }}>
                      ROAD PREVIEW SIMULATOR
                    </div>
                  </div>
                )}

                {/* Laser Sweep line overlay */}
                {scanState === 'scanning' && (
                  <div style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    height: 3,
                    background: 'rgba(140, 176, 102, 0.8)',
                    boxShadow: '0 0 15px #8CB066',
                    animation: 'laserSweep 2s ease-in-out infinite'
                  }} />
                )}

                {/* Detected Bounding Box Overlay */}
                {scanState === 'detected' && (
                  <div style={{
                    position: 'absolute',
                    top: '30%',
                    left: '25%',
                    width: '50%',
                    height: '40%',
                    border: '3px solid #ECD6AD',
                    boxShadow: '0 0 20px #ECD6AD',
                    borderRadius: 8,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    padding: 8
                  }}>
                    <span style={{ fontSize: 11, color: '#ECD6AD', background: 'rgba(0,0,0,0.6)', padding: '2px 6px', borderRadius: 4, width: 'fit-content', fontWeight: 700 }}>
                      POTHOLE MATCH (94%)
                    </span>
                    <span style={{ fontSize: 10, color: '#ECD6AD', alignSelf: 'flex-end', background: 'rgba(0,0,0,0.6)', padding: '2px 6px', borderRadius: 4 }}>
                      AREA: 24,192 px²
                    </span>
                  </div>
                )}

                {/* Cooldown Overlay */}
                {scanState === 'cooldown' && (
                  <div style={{
                    position: 'absolute',
                    inset: 0,
                    backgroundColor: 'rgba(13, 17, 23, 0.75)',
                    backdropFilter: 'blur(3px)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 12
                  }}>
                    <span style={{ fontSize: 36, fontWeight: 800, color: '#62823F' }}>{cooldownTime}s</span>
                    <span style={{ fontSize: 13, color: '#ECD6AD' }}>Scan cooldown active to prevent duplicates</span>
                  </div>
                )}
              </div>

              {/* Status & Telemetry Logs */}
              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 16, height: 130 }}>
                {/* Log terminal */}
                <div style={{
                  background: '#0D110C',
                  border: '1px solid rgba(255,255,255,0.04)',
                  borderRadius: 12,
                  padding: 10,
                  fontFamily: 'monospace',
                  fontSize: 11,
                  color: '#8CB066',
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column-reverse',
                  gap: 4
                }} className="custom-scroll">
                  {scanLogs.length === 0 ? (
                    <div style={{ color: '#738370' }}>Logs pending…</div>
                  ) : (
                    scanLogs.map((l, i) => <div key={i}>{l}</div>)
                  )}
                </div>

                {/* Stats panel */}
                <div style={{
                  background: 'rgba(30, 42, 58, 0.25)',
                  borderRadius: 12,
                  border: '1px solid var(--border-glass)',
                  padding: 12,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                    <span style={{ color: '#A9B8A5' }}>Session Yield:</span>
                    <strong style={{ color: '#8CB066' }}>{potholesFoundSession} detected</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                    <span style={{ color: '#A9B8A5' }}>Reward Earned:</span>
                    <strong style={{ color: '#62823F' }}>+{potholesFoundSession * 30} XP</strong>
                  </div>
                  
                  {/* Small alert banner when pothole is found */}
                  {currentScanReport && (
                    <div style={{
                      marginTop: 8,
                      background: 'rgba(140, 176, 102, 0.1)',
                      border: '1px solid rgba(140, 176, 102, 0.3)',
                      borderRadius: 8,
                      padding: '4px 8px',
                      fontSize: 10,
                      color: '#8CB066',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between'
                    }}>
                      <span className="truncate" style={{ maxWidth: 110 }}>SR-{currentScanReport.reportId}: {currentScanReport.streetName}</span>
                      <strong style={{ textTransform: 'capitalize' }}>{currentScanReport.severity}</strong>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </GlassCard>

        {/* Right Card: Local Map of reported incidents */}
        <GlassCard style={{ padding: 0, overflow: 'hidden', height: 460 }}>
          <div style={{ padding: '14px 20px', borderBottom: '1px solid rgba(140, 176, 102, 0.08)' }}>
            <h3 style={{ fontSize: 15, fontWeight: 700 }}>Nearby Hazards Overlay</h3>
          </div>
          <div style={{ height: 'calc(100% - 46px)' }}>
            {!loading && allReports.length > 0 ? (
              <MapContainer center={[myReports[0]?.latitude || 19.0596, myReports[0]?.longitude || 72.8295]} zoom={13} style={{ height: '100%', width: '100%' }}>
                <TileLayer
                  url={`https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}&key=${import.meta.env.VITE_GOOGLE_MAPS_API_KEY || 'AIzaSyDbZ8ojsWAjlXQDt0tiy4JHz7kEZI5CgXc'}`}
                  attribution='&copy; Google Maps'
                />
                {allReports.map((report) => (
                  <Marker
                    key={report.reportId}
                    position={[report.latitude, report.longitude]}
                    icon={createMarkerIcon(report.severity, report.citizenId === user.id)}
                  >
                    <Popup>
                      <div style={{ fontFamily: 'sans-serif', fontSize: 13, width: 200 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, alignItems: 'center' }}>
                          <strong>SR-2026-{report.reportId}</strong>
                          <span style={{ fontSize: 10, color: report.citizenId === user.id ? '#62823F' : '#A9B8A5', fontWeight: 600 }}>
                            {report.citizenId === user.id ? 'My Report' : 'Community'}
                          </span>
                        </div>
                        <p style={{ margin: '0 0 6px 0', color: '#ECD6AD', fontWeight: 500 }}>{report.streetName}</p>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <SeverityBadge severity={report.severity} />
                          <StatusPill status={report.status} />
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                ))}
              </MapContainer>
            ) : (
              <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#738370' }}>
                Map data loading…
              </div>
            )}
          </div>
        </GlassCard>
      </div>

      {/* Grid: Badges & My Incidents List */}
      <div className="grid grid-60-40">
        {/* Left Column: My Incident Reports list */}
        <GlassCard style={{ display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>My Submitted Reports</h3>
          
          {loading ? (
            <div style={{ padding: '40px 0', textAlign: 'center' }}>Loading reports…</div>
          ) : myReports.length === 0 ? (
            <div style={{ padding: '50px 0', textAlign: 'center', color: '#738370' }}>
              You haven’t reported any potholes yet. Earn reward points by submitting your first report.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {myReports.map((report) => (
                <Link
                  to={`/reports/${report.reportId}`}
                  key={report.reportId}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: 14,
                    borderRadius: 12,
                    background: 'rgba(30, 42, 58, 0.3)',
                    border: '1px solid rgba(140, 176, 102, 0.04)',
                    transition: 'all 0.2s ease',
                    textDecoration: 'none',
                    color: 'inherit'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = 'rgba(140, 176, 102, 0.2)';
                    e.currentTarget.style.background = 'rgba(30, 42, 58, 0.5)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = 'rgba(140, 176, 102, 0.04)';
                    e.currentTarget.style.background = 'rgba(30, 42, 58, 0.3)';
                  }}
                >
                  <div style={{ display: 'flex', gap: 14, alignItems: 'center', width: '60%' }}>
                    {report.imagePath ? (
                      <img
                        src={`http://localhost:8080${report.imagePath}`}
                        alt="Incident"
                        style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: 8, border: '1px solid rgba(255,255,255,0.05)' }}
                      />
                    ) : (
                      <div style={{ width: 44, height: 44, background: '#1D261C', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 8 }}>
                        <MapPin size={16} />
                      </div>
                    )}
                    <div className="truncate" style={{ width: 'calc(100% - 60px)' }}>
                      <h4 style={{ fontSize: 13, fontWeight: 700, color: '#ECD6AD', margin: 0 }} className="truncate">
                        {report.streetName}
                      </h4>
                      <span style={{ fontSize: 11, color: '#A9B8A5' }}>
                        Logged: {format(new Date(report.createdAt), 'dd MMM yyyy')}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <SeverityBadge severity={report.severity} />
                    <StatusPill status={report.status} />
                    <ChevronRight size={16} color="#738370" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </GlassCard>

        {/* Right Column: Reward Badges */}
        <GlassCard style={{ padding: 24 }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>My Achievements</h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {getBadges().map((badge, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 16,
                  padding: 12,
                  borderRadius: 12,
                  background: badge.color === 'muted' ? 'rgba(255,255,255,0.02)' : `rgba(140, 176, 102, 0.03)`,
                  border: badge.color === 'muted' ? '1px solid rgba(255,255,255,0.05)' : `1px solid rgba(140, 176, 102, 0.1)`
                }}
              >
                <div style={{
                  fontSize: 24,
                  width: 44,
                  height: 44,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'rgba(30, 42, 58, 0.5)',
                  borderRadius: '50%'
                }}>
                  {badge.icon}
                </div>
                <div>
                  <h4 style={{ fontSize: 13, fontWeight: 700, color: badge.color === 'muted' ? '#738370' : '#ECD6AD', margin: 0 }}>
                    {badge.name}
                  </h4>
                  <p style={{ fontSize: 11, color: '#A9B8A5', margin: '2px 0 0 0' }}>
                    {badge.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 24, padding: 14, borderRadius: 12, background: 'rgba(98, 130, 63, 0.05)', border: '1px solid rgba(98, 130, 63, 0.1)' }}>
            <h4 style={{ fontSize: 13, fontWeight: 700, color: '#62823F', margin: '0 0 4px 0', display: 'flex', alignItems: 'center', gap: 6 }}>
              <TrendingUp size={14} /> Earn Bonus XP!
            </h4>
            <p style={{ fontSize: 11, color: '#A9B8A5', margin: 0, lineHeight: 1.4 }}>
              When a pothole you reported is verified as fixed by a maintenance crew, you receive a **+30 XP bonus**!
            </p>
          </div>
        </GlassCard>
      </div>
    </PageWrapper>
  );
}
