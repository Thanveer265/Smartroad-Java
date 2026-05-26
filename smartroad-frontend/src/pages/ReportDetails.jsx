import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import PageWrapper from '../components/layout/PageWrapper';
import GlassCard from '../components/common/GlassCard';
import SeverityBadge from '../components/common/SeverityBadge';
import StatusPill from '../components/common/StatusPill';
import { useAuth } from '../context/AuthContext';
import reportService from '../services/reportService';
import api from '../services/api';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Calendar, User, MapPin, Sparkles, CheckCircle2, ChevronLeft, Upload, Clock } from 'lucide-react';
import { format } from 'date-fns';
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

export default function ReportDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  
  const [report, setReport] = useState(null);
  const [workers, setWorkers] = useState([]);
  const [selectedWorkerId, setSelectedWorkerId] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  // Worker upload proof states
  const [proofImage, setProofImage] = useState(null);
  const [proofPreview, setProofPreview] = useState(null);

  const fetchReport = useCallback(async () => {
    try {
      const data = await reportService.getReport(id);
      setReport(data);
      setSelectedStatus(data.status);
      if (data.assignedWorkerId) {
        setSelectedWorkerId(data.assignedWorkerId.toString());
      }
    } catch (e) {
      console.error('Failed to load report:', e);
      toast.error('Could not fetch report details.');
    }
  }, [id]);

  const fetchWorkers = useCallback(async () => {
    if (user?.role !== 'ADMIN') return;
    try {
      const response = await api.get('/workers');
      setWorkers(response.data);
    } catch (e) {
      console.error('Failed to load workers:', e);
    }
  }, [user]);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([fetchReport(), fetchWorkers()]);
      setLoading(false);
    };
    loadData();
  }, [fetchReport, fetchWorkers]);

  const handleAssignWorker = async () => {
    if (!selectedWorkerId) {
      toast.warning('Please select a field worker.');
      return;
    }
    setUpdating(true);
    try {
      const updated = await reportService.assignWorker(id, parseInt(selectedWorkerId));
      setReport(updated);
      toast.success('Worker assigned successfully.');
    } catch (e) {
      console.error(e);
      toast.error('Failed to assign worker.');
    } finally {
      setUpdating(false);
    }
  };

  const handleStatusUpdate = async () => {
    setUpdating(true);
    try {
      const updated = await reportService.updateStatus(id, selectedStatus);
      setReport(updated);
      toast.success('Status updated successfully.');
    } catch (e) {
      console.error(e);
      toast.error('Failed to update status.');
    } finally {
      setUpdating(false);
    }
  };

  const handleProofChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setProofImage(file);
      setProofPreview(URL.createObjectURL(file));
    }
  };

  const handleUploadProof = async (e) => {
    e.preventDefault();
    if (!proofImage) {
      toast.warning('Please select a proof-of-repair image file.');
      return;
    }

    setUpdating(true);
    try {
      const formData = new FormData();
      formData.append('image', proofImage);

      const response = await api.post(`/reports/${id}/repair`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setReport(response.data);
      setProofImage(null);
      setProofPreview(null);
      toast.success('Repair proof submitted successfully! Status set to REPAIRED.');
    } catch (error) {
      console.error(error);
      const message = error.response?.data?.message || 'Failed to upload repair proof.';
      toast.error(message);
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '80vh' }}>
        <div style={{
          width: 48,
          height: 48,
          border: '3px solid rgba(140, 176, 102, 0.2)',
          borderTopColor: '#8CB066',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite'
        }} />
      </div>
    );
  }

  if (!report) {
    return (
      <PageWrapper title="Report Not Found">
        <div style={{ textAlign: 'center', padding: '100px 0' }}>
          <h2 style={{ marginBottom: 20 }}>The requested incident log does not exist.</h2>
          <Link to="/reports" className="btn btn-primary">
            <ChevronLeft size={16} /> Back to Directory
          </Link>
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper title={`Incident SR-2026-${report.reportId}`}>
      <div className="page-header" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <Link to="/reports" className="btn btn-secondary btn-icon" title="Back to Registry" aria-label="Back to Registry">
            <ChevronLeft size={20} aria-hidden="true" />
          </Link>
          <div>
            <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              Incident SR-2026-{report.reportId}
              <SeverityBadge severity={report.severity} />
              <StatusPill status={report.status} />
              {report.isDuplicate && (
                <span 
                  style={{ 
                    padding: '2px 8px', 
                    background: 'rgba(236, 214, 173, 0.15)', 
                    color: '#ECD6AD', 
                    borderRadius: 4, 
                    fontSize: 12,
                    fontWeight: 700,
                    border: '1px solid rgba(236, 214, 173, 0.3)'
                  }}
                >
                  DUPLICATE
                </span>
              )}
            </h1>
            <p className="page-subtitle">Logged at {report.streetName}</p>
          </div>
        </div>
      </div>

      {report.isDuplicate && (
        <div 
          style={{
            background: 'rgba(236, 214, 173, 0.1)',
            border: '1px solid rgba(236, 214, 173, 0.2)',
            color: '#ECD6AD',
            padding: '12px 16px',
            borderRadius: 8,
            fontSize: 14,
            marginBottom: 20,
            display: 'flex',
            alignItems: 'center',
            gap: 10
          }}
        >
          <Sparkles size={18} />
          <span>
            <strong>Duplicate Alert:</strong> This pothole report has been flagged as a spatial duplicate (within 15 meters of an existing active pothole). Group ID: <strong>{report.duplicateGroupId}</strong>.
          </span>
        </div>
      )}

      {/* Main Grid */}
      <div className="grid grid-60-40">
        
        {/* Left Column: Visual Evidences & Details */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          
          {/* Images Section */}
          <GlassCard style={{ padding: 20 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Visual Evidence Record</h3>
            {report.afterImagePath ? (
              // Side-by-side Before/After slider mock
              <div className="grid grid-2" style={{ gap: 16 }}>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: '#A9B8A5', marginBottom: 6 }}>
                    BEFORE (AI ANNOTATED)
                  </div>
                  <img
                    src={`http://localhost:8080${report.imagePath}`}
                    alt="Pothole Before"
                    style={{ width: '100%', height: 260, objectFit: 'cover', borderRadius: 12, border: '1px solid #ECD6AD' }}
                  />
                </div>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: '#8CB066', marginBottom: 6 }}>
                    AFTER (REPAIRED PROOF)
                  </div>
                  <img
                    src={`http://localhost:8080${report.afterImagePath}`}
                    alt="Pothole After"
                    style={{ width: '100%', height: 260, objectFit: 'cover', borderRadius: 12, border: '1px solid #8CB066' }}
                  />
                </div>
              </div>
            ) : (
              <div>
                <img
                  src={`http://localhost:8080${report.imagePath}`}
                  alt="Incident Visual Evidence"
                  style={{ width: '100%', maxHeight: 420, objectFit: 'cover', borderRadius: 12, border: '1px solid var(--border-glass)' }}
                />
              </div>
            )}
          </GlassCard>

          {/* Details Details */}
          <GlassCard style={{ padding: 20 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Incident Details</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, fontSize: 14 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#A9B8A5' }}>
                  <Calendar size={16} /> Created On:
                  <strong style={{ color: '#ECD6AD' }}>
                    {format(new Date(report.createdAt), 'dd MMM yyyy, HH:mm')}
                  </strong>
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#A9B8A5' }}>
                  <User size={16} /> Reporter:
                  <strong style={{ color: '#ECD6AD' }}>
                    {report.citizenName} (ID: {report.citizenId || 'N/A'})
                  </strong>
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#A9B8A5' }}>
                  <MapPin size={16} /> Address:
                  <strong style={{ color: '#ECD6AD' }}>{report.streetName}</strong>
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#A9B8A5' }}>
                  <Sparkles size={16} /> Input Method:
                  <strong style={{ color: '#ECD6AD' }}>{report.inputMethod}</strong>
                </span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#A9B8A5' }}>
                  <MapPin size={16} /> Ward Zone:
                  <strong style={{ color: '#ECD6AD' }}>{report.wardName}</strong>
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#A9B8A5' }}>
                  <CheckCircle2 size={16} /> Assigned Crew:
                  <strong style={{ color: '#ECD6AD' }}>{report.workerName}</strong>
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#A9B8A5' }}>
                  <Clock size={16} /> Severity Score:
                  <strong style={{ color: '#ECD6AD' }}>{report.severityScore} / 100</strong>
                </span>
                {report.repairedAt && (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#A9B8A5' }}>
                    <CheckCircle2 size={16} /> Repaired At:
                    <strong style={{ color: '#8CB066' }}>
                      {format(new Date(report.repairedAt), 'dd MMM yyyy, HH:mm')}
                    </strong>
                  </span>
                )}
              </div>
            </div>
            
            <div style={{ marginTop: 20 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#A9B8A5', marginBottom: 6 }}>
                Citizen Description
              </div>
              <div style={{
                padding: '12px 16px',
                background: 'rgba(30, 42, 58, 0.4)',
                borderRadius: 8,
                fontSize: 13,
                color: '#ECD6AD',
                lineHeight: 1.5,
              }}>
                {report.description || 'No descriptive comments supplied by citizen.'}
              </div>
            </div>
          </GlassCard>
        </div>

        {/* Right Column: Maps & Admin Tools */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          
          {/* Map Location */}
          <GlassCard style={{ padding: 0, overflow: 'hidden', height: 260 }}>
            <div style={{ padding: '12px 20px', borderBottom: '1px solid rgba(140, 176, 102, 0.08)' }}>
              <h3 style={{ fontSize: 14, fontWeight: 700 }}>Precise Road Coordinates</h3>
            </div>
            <div style={{ height: 'calc(100% - 46px)' }}>
              <MapContainer center={[report.latitude, report.longitude]} zoom={15} style={{ height: '100%', width: '100%' }}>
                <TileLayer
                  url={`https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}&key=${import.meta.env.VITE_GOOGLE_MAPS_API_KEY || 'AIzaSyDbZ8ojsWAjlXQDt0tiy4JHz7kEZI5CgXc'}`}
                  attribution='&copy; Google Maps'
                />
                <Marker position={[report.latitude, report.longitude]}>
                  <Popup>
                    <span>SR-2026-{report.reportId} Location</span>
                  </Popup>
                </Marker>
              </MapContainer>
            </div>
          </GlassCard>

          {/* Admin Operations Console */}
          {user?.role === 'ADMIN' && (
            <GlassCard style={{ padding: 20 }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Administration Controls</h3>
              
              {/* Task Worker Assignment */}
              <div className="form-group">
                <label className="form-label">Assign Field Maintenance Crew</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <select
                    className="form-select"
                    value={selectedWorkerId}
                    onChange={(e) => setSelectedWorkerId(e.target.value)}
                  >
                    <option value="">Choose field worker…</option>
                    {workers.map((w) => (
                      <option key={w.userId} value={w.userId}>
                        {w.name} ({w.wardName}) - Active Tasks: {w.activeTasks}
                      </option>
                    ))}
                  </select>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={handleAssignWorker}
                    disabled={updating}
                  >
                    Assign
                  </button>
                </div>
              </div>

              <div className="divider" />

              {/* General Status Transitions */}
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Update Report Status</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <select
                    className="form-select"
                    value={selectedStatus}
                    onChange={(e) => setSelectedStatus(e.target.value)}
                  >
                    <option value="REPORTED">REPORTED</option>
                    <option value="ASSIGNED">ASSIGNED</option>
                    <option value="REPAIRED">REPAIRED</option>
                    <option value="CLOSED">CLOSED</option>
                  </select>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={handleStatusUpdate}
                    disabled={updating}
                  >
                    Update
                  </button>
                </div>
              </div>
            </GlassCard>
          )}

          {/* Field Worker Action Panel */}
          {user?.role === 'WORKER' && 
           report.assignedWorkerId === user.id && 
           report.status === 'ASSIGNED' && (
            <GlassCard style={{ padding: 20, border: '1px solid rgba(140, 176, 102, 0.25)' }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: '#8CB066', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                <CheckCircle2 size={18} /> Complete Assigned Task
              </h3>
              
              <form onSubmit={handleUploadProof}>
                <div className="form-group">
                  <label className="form-label">Upload Proof-of-Repair Image</label>
                  <div
                    style={{
                      border: '2px dashed rgba(140, 176, 102, 0.3)',
                      borderRadius: 12,
                      padding: '24px 16px',
                      textAlign: 'center',
                      cursor: 'pointer',
                      background: 'rgba(140, 176, 102, 0.02)',
                      position: 'relative'
                    }}
                  >
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleProofChange}
                      style={{
                        position: 'absolute',
                        inset: 0,
                        opacity: 0,
                        cursor: 'pointer'
                      }}
                    />
                    {proofPreview ? (
                      <img
                        src={proofPreview}
                        alt="Proof Preview"
                        style={{ width: '100%', maxHeight: 150, objectFit: 'contain', borderRadius: 8 }}
                      />
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                        <Upload size={28} color="#8CB066" />
                        <span style={{ fontSize: 13, color: '#A9B8A5' }}>Click to select picture</span>
                        <span style={{ fontSize: 11, color: '#738370' }}>JPG, PNG or WEBP formats</span>
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-success"
                  style={{ width: '100%' }}
                  disabled={updating || !proofImage}
                >
                  {updating ? 'Submitting proof…' : 'Mark Task as Repaired'}
                </button>
              </form>
            </GlassCard>
          )}

        </div>
      </div>
    </PageWrapper>
  );
}
