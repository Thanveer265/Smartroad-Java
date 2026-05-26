import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import PageWrapper from '../components/layout/PageWrapper';
import GlassCard from '../components/common/GlassCard';
import SeverityBadge from '../components/common/SeverityBadge';
import StatusPill from '../components/common/StatusPill';
import { useAuth } from '../context/AuthContext';
import { useWebSocket } from '../services/websocketService';
import api from '../services/api';
import { MapPin, Calendar, Clock, AlertTriangle, Upload, Eye, CheckCircle2, User } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'react-toastify';

export default function FieldWorker() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Expanded Task ID (for details view)
  const [expandedTaskId, setExpandedTaskId] = useState(null);

  // Repair Upload proof states
  const [proofImage, setProofImage] = useState(null);
  const [proofPreview, setProofPreview] = useState(null);
  const [submittingProof, setSubmittingProof] = useState(false);

  const fetchTasks = useCallback(async () => {
    try {
      // Query reports assigned to this worker
      const response = await api.get('/reports?size=100');
      const allReports = response.data.content;
      // Filter reports assigned to current worker that are not completed
      const assigned = allReports.filter(
        (r) => r.assignedWorkerId === user.id && r.status === 'ASSIGNED'
      );
      setTasks(assigned);
    } catch (e) {
      console.error('Failed to load worker tasks:', e);
      toast.error('Could not fetch your assigned tasks.');
    }
  }, [user]);

  useEffect(() => {
    setLoading(true);
    fetchTasks().finally(() => setLoading(false));
  }, [fetchTasks]);

  // Real-time task assignments via WebSocket
  useWebSocket((newReport) => {
    if (newReport.assignedWorkerId === user.id) {
      if (newReport.status === 'ASSIGNED') {
        toast.info(`🔔 New task assigned: SR-${newReport.reportId} at ${newReport.streetName}`);
        setTasks((prev) => {
          if (prev.some((t) => t.reportId === newReport.reportId)) return prev;
          return [newReport, ...prev];
        });
      } else {
        // Remove from list if status changed away from ASSIGNED
        setTasks((prev) => prev.filter((t) => t.reportId !== newReport.reportId));
      }
    }
  });

  const handleProofChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setProofImage(file);
      setProofPreview(URL.createObjectURL(file));
    }
  };

  const handleUploadProof = async (e, reportId) => {
    e.preventDefault();
    if (!proofImage) {
      toast.warning('Please select a proof-of-repair image file.');
      return;
    }

    setSubmittingProof(true);
    try {
      const formData = new FormData();
      formData.append('image', proofImage);

      const response = await api.post(`/reports/${reportId}/repair`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      toast.success('Task marked as repaired! +50 XP points awarded.');
      // Remove completed task from local list
      setTasks((prev) => prev.filter((t) => t.reportId !== reportId));
      setExpandedTaskId(null);
      setProofImage(null);
      setProofPreview(null);
    } catch (error) {
      console.error(error);
      toast.error('Failed to submit repair proof.');
    } finally {
      setSubmittingProof(false);
    }
  };

  const toggleExpand = (id) => {
    setExpandedTaskId(expandedTaskId === id ? null : id);
    setProofImage(null);
    setProofPreview(null);
  };

  return (
    <PageWrapper title="Worker Portal">
      <div className="page-header">
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            Field Dispatch Portal
            <span style={{ fontSize: 13, color: '#8CB066', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span className="badge-dot" style={{ background: '#8CB066', animation: 'pulse 1.5s infinite' }} />
              Task Sync Active
            </span>
          </h1>
          <p className="page-subtitle">Welcome back, {user?.name}. Review your active repair deployments below.</p>
        </div>
        <GlassCard style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', gap: 12, background: 'rgba(30,42,58,0.4)' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
            <span style={{ fontSize: 11, color: '#A9B8A5' }}>Repairs Completed Score</span>
            <strong style={{ color: '#8CB066', fontSize: 14 }}>{user?.points ?? 0} XP</strong>
          </div>
        </GlassCard>
      </div>

      {loading ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '50vh' }}>
          <div style={{
            width: 40,
            height: 40,
            border: '3px solid rgba(140, 176, 102, 0.2)',
            borderTopColor: '#8CB066',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite'
          }} />
        </div>
      ) : tasks.length === 0 ? (
        <GlassCard style={{ padding: '50px 20px', textAlign: 'center', border: '1px dashed var(--border-glass)' }}>
          <CheckCircle2 size={44} color="#8CB066" style={{ marginBottom: 12 }} />
          <h3 style={{ fontSize: 18, fontWeight: 700, color: '#ECD6AD', marginBottom: 6 }}>All Clear! No Active Tasks</h3>
          <p style={{ color: '#A9B8A5', fontSize: 13 }}>
            You have no pending pothole repair assignments in your ward queue.
          </p>
        </GlassCard>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, color: '#62823F' }}>
            Active Deployments ({tasks.length})
          </h3>
          
          {tasks.map((task) => {
            const isExpanded = expandedTaskId === task.reportId;
            return (
              <GlassCard
                key={task.reportId}
                style={{
                  border: isExpanded ? '1px solid rgba(140, 176, 102, 0.35)' : '1px solid var(--border-glass)',
                  padding: 20,
                  transition: 'all 0.3s ease'
                }}
              >
                {/* Task Header Summary Row */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <div style={{ fontWeight: 700, color: '#8CB066', fontSize: 15 }}>
                      SR-{task.reportId}
                    </div>
                    <div>
                      <h4 style={{ fontSize: 15, fontWeight: 700, color: '#ECD6AD', margin: 0 }}>
                        {task.streetName}
                      </h4>
                      <span style={{ fontSize: 12, color: '#A9B8A5', display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                        <Calendar size={12} /> Logged: {format(new Date(task.createdAt), 'dd MMM, HH:mm')}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <SeverityBadge severity={task.severity} />
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => toggleExpand(task.reportId)}
                      style={{ gap: 6 }}
                    >
                      <Eye size={14} /> {isExpanded ? 'Collapse' : 'Inspect'}
                    </button>
                  </div>
                </div>

                {/* Expanded Inspect / Form Area */}
                {isExpanded && (
                  <div style={{
                    marginTop: 20,
                    paddingTop: 20,
                    borderTop: '1px solid rgba(255,255,255,0.05)',
                    display: 'grid',
                    gridTemplateColumns: '1.2fr 1fr',
                    gap: 24
                  }} className="flex-col">
                    
                    {/* Left side details */}
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: '#A9B8A5', marginBottom: 8 }}>
                        Pothole Details & Context
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13, marginBottom: 16 }}>
                        <span style={{ color: '#ECD6AD' }}>
                          <strong>Reporter:</strong> {task.citizenName}
                        </span>
                        <span style={{ color: '#ECD6AD' }}>
                          <strong>GPS Coordinates:</strong> {task.latitude.toFixed(6)}, {task.longitude.toFixed(6)}
                        </span>
                        <span style={{ color: '#ECD6AD' }}>
                          <strong>Description:</strong> {task.description || 'No descriptive comments.'}
                        </span>
                      </div>

                      <div style={{ fontSize: 13, fontWeight: 600, color: '#A9B8A5', marginBottom: 8 }}>
                        AI Computer Vision Frame
                      </div>
                      <img
                        src={`http://localhost:8080${task.imagePath}`}
                        alt="Before Pothole"
                        style={{ width: '100%', maxHeight: 220, objectFit: 'cover', borderRadius: 8, border: '1px solid rgba(255,255,255,0.05)' }}
                      />
                    </div>

                    {/* Right side form */}
                    <div style={{ borderLeft: '1px solid rgba(255,255,255,0.05)', paddingLeft: 24 }} className="no-border-left-mobile">
                      <h4 style={{ fontSize: 14, fontWeight: 700, color: '#8CB066', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <CheckCircle2 size={16} /> Submit Repair Verification
                      </h4>
                      <form onSubmit={(e) => handleUploadProof(e, task.reportId)}>
                        <div className="form-group">
                          <label className="form-label">Upload Proof Photo</label>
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
                                <Upload size={24} color="#8CB066" />
                                <span style={{ fontSize: 12, color: '#A9B8A5' }}>Click to select picture</span>
                              </div>
                            )}
                          </div>
                        </div>

                        <button
                          type="submit"
                          className="btn btn-success"
                          style={{ width: '100%', height: 42 }}
                          disabled={submittingProof || !proofImage}
                        >
                          {submittingProof ? 'Uploading proof…' : 'Mark Completed'}
                        </button>
                      </form>
                    </div>

                  </div>
                )}
              </GlassCard>
            );
          })}
        </div>
      )}
    </PageWrapper>
  );
}
