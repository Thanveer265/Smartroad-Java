import { useState, useEffect, useCallback } from 'react';
import PageWrapper from '../components/layout/PageWrapper';
import GlassCard from '../components/common/GlassCard';
import api from '../services/api';
import {
  TrendingUp,
  CloudRain,
  Calendar,
  AlertTriangle,
  Send,
  CheckCircle2,
  RefreshCw,
  Clock,
  Sparkles,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { format } from 'date-fns';

export default function RiskZones() {
  const [riskZones, setRiskZones] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [selectedZone, setSelectedZone] = useState(null);
  const [selectedWorkerId, setSelectedWorkerId] = useState('');
  const [loading, setLoading] = useState(true);
  const [scheduling, setScheduling] = useState(false);

  const fetchRiskData = useCallback(async () => {
    try {
      const [zonesRes, workersRes] = await Promise.all([
        api.get('/map/risk-zones'),
        api.get('/workers'),
      ]);
      setRiskZones(zonesRes.data);
      setWorkers(workersRes.data);
      if (zonesRes.data.length > 0) {
        setSelectedZone(zonesRes.data[0]);
      }
    } catch (e) {
      console.error('Failed to load risk prediction data:', e);
      toast.error('Failed to load risk models.');
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchRiskData().finally(() => setLoading(false));
  }, [fetchRiskData]);

  const handleScheduleInspection = async (e) => {
    e.preventDefault();
    if (!selectedZone) return;
    if (!selectedWorkerId) {
      toast.warning('Please select a field worker to assign the inspection.');
      return;
    }

    setScheduling(true);
    // Simulate creating a preventive inspection task in the reports table
    try {
      // We will create a low-severity mock report to represent an inspection ticket
      const formData = new FormData();
      
      // Creating a canvas mock blank image for the inspection ticket
      const canvas = document.createElement('canvas');
      canvas.width = 100;
      canvas.height = 100;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#62823F';
      ctx.fillRect(0,0,100,100);
      
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg'));
      
      formData.append('image', blob, 'preventive_inspection.jpg');
      formData.append('latitude', selectedZone.latitude);
      formData.append('longitude', selectedZone.longitude);
      formData.append('streetName', `[PREVENTIVE INSPECTION] ${selectedZone.streetName}`);
      formData.append('wardId', selectedZone.ward.wardId);
      formData.append('description', `Scheduled preventive road scan based on AI prediction (Confidence: ${selectedZone.confidenceScore}%). Reason: ${selectedZone.reason}`);
      formData.append('inputMethod', 'SCAN');

      // Submit
      const submitRes = await api.post('/report/submit', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      // Assign the worker
      await api.put(`/reports/${submitRes.data.reportId}/assign`, {
        workerId: parseInt(selectedWorkerId)
      });

      toast.success(`Preventive inspection task SR-${submitRes.data.reportId} successfully scheduled and dispatched!`);
      setSelectedWorkerId('');
      fetchRiskData();
    } catch (err) {
      console.error(err);
      toast.error('Failed to schedule preventive inspection.');
    } finally {
      setScheduling(false);
    }
  };

  return (
    <PageWrapper title="AI Risk Predictions">
      <div className="page-header">
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            AI Predictive Maintenance
            <span style={{ fontSize: 13, color: '#62823F', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={15} /> Predictive Active
            </span>
          </h1>
          <p className="page-subtitle">Predictive analytics overlay based on moisture forecasts, cargo loads, and pavement age algorithms.</p>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={fetchRiskData} disabled={loading} style={{ padding: '8px 12px' }}>
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      <div className="grid grid-60-40" style={{ height: 'calc(100vh - 210px)', minHeight: 500 }}>
        {/* Left Side: Predicted Risk Zones List */}
        <GlassCard style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: 20 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
            <TrendingUp size={18} color="#62823F" /> Future Incident Risk Zones
          </h3>

          <div style={{ flex: 1, overflowY: 'auto' }} className="custom-scroll">
            {loading ? (
              <div style={{ padding: '50px 0', textAlign: 'center' }}>Loading predictive modeling…</div>
            ) : riskZones.length === 0 ? (
              <div style={{ padding: '50px 0', textAlign: 'center', color: '#738370' }}>
                No active risk zones identified. Pavement structural integrity remains stable.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {riskZones.map((zone) => {
                  const isSelected = selectedZone?.zoneId === zone.zoneId;
                  return (
                    <div
                      key={zone.zoneId}
                      style={{
                        padding: 16,
                        borderRadius: 12,
                        background: isSelected ? 'rgba(98, 130, 63, 0.08)' : 'rgba(30, 42, 58, 0.3)',
                        border: isSelected ? '1px solid rgba(98, 130, 63, 0.4)' : '1px solid rgba(140, 176, 102, 0.04)',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                      onClick={() => setSelectedZone(zone)}
                    >
                      <div style={{ width: '70%' }}>
                        <h4 style={{ fontSize: 14, fontWeight: 700, color: '#ECD6AD', margin: '0 0 6px 0' }}>
                          {zone.streetName}
                        </h4>
                        <p style={{ fontSize: 11, color: '#A9B8A5', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {zone.reason}
                        </p>
                        <span style={{ fontSize: 11, color: '#62823F', display: 'flex', alignItems: 'center', gap: 4, marginTop: 6 }}>
                          <Clock size={10} /> Predicted potholes: {zone.predictedPotholes}
                        </span>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <span style={{ fontSize: 20, fontWeight: 800, color: zone.confidenceScore >= 80 ? '#ECD6AD' : '#62823F' }}>
                          {zone.confidenceScore}%
                        </span>
                        <div style={{ fontSize: 9, color: '#A9B8A5', marginTop: 2 }}>CONFIDENCE</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </GlassCard>

        {/* Right Side: Risk Zone details & Schedulers */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {selectedZone && (
            <>
              {/* Prediction details */}
              <GlassCard style={{ padding: 24 }}>
                <h3 style={{ fontSize: 15, fontWeight: 700, color: '#62823F', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <AlertTriangle size={18} /> Risk Zone details
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13 }}>
                  <div>
                    <span style={{ color: '#A9B8A5' }}>Target Segment:</span>
                    <div style={{ fontWeight: 700, color: '#ECD6AD', marginTop: 2 }}>{selectedZone.streetName}</div>
                  </div>
                  <div>
                    <span style={{ color: '#A9B8A5' }}>Municipal Ward:</span>
                    <div style={{ fontWeight: 600, color: '#ECD6AD', marginTop: 2 }}>{selectedZone.ward.wardName}</div>
                  </div>
                  <div>
                    <span style={{ color: '#A9B8A5' }}>Reasoning Matrix:</span>
                    <p style={{ color: '#ECD6AD', marginTop: 4, lineHeight: 1.5, background: 'rgba(30, 42, 58, 0.4)', padding: 12, borderRadius: 8 }}>
                      {selectedZone.reason}
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginTop: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#8CB066' }}>
                      <CloudRain size={16} />
                      <span>Rainfall Index: High</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#8CB066' }}>
                      <Calendar size={16} />
                      <span>Horizon: 30 Days</span>
                    </div>
                  </div>
                </div>
              </GlassCard>

              {/* Schedule preventive inspection */}
              <GlassCard style={{ padding: 24, flex: 1 }}>
                <h3 style={{ fontSize: 15, fontWeight: 700, color: '#8CB066', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Send size={18} /> Schedule Dispatch Ticket
                </h3>
                <p style={{ fontSize: 12, color: '#A9B8A5', lineHeight: 1.5, marginBottom: 16 }}>
                  Dispatch a maintenance crew to perform a physical pavement scan of this zone and install preventive asphalt patches.
                </p>

                <form onSubmit={handleScheduleInspection}>
                  <div className="form-group">
                    <label htmlFor="select-risk-worker" className="form-label">Select Field Worker</label>
                    <select
                      id="select-risk-worker"
                      name="workerId"
                      className="form-select"
                      value={selectedWorkerId}
                      onChange={(e) => setSelectedWorkerId(e.target.value)}
                      required
                      autoComplete="off"
                    >
                      <option value="">Choose field worker…</option>
                      {workers.map((w) => (
                        <option key={w.userId} value={w.userId}>
                          {w.name} ({w.wardName}) - Active Tasks: {w.activeTasks}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="submit"
                    className="btn btn-success"
                    style={{ width: '100%', height: 42, marginTop: 8 }}
                    disabled={scheduling || !selectedWorkerId}
                  >
                    {scheduling ? 'Scheduling task…' : 'Schedule Inspection'}
                  </button>
                </form>
              </GlassCard>
            </>
          )}
        </div>
      </div>
    </PageWrapper>
  );
}
