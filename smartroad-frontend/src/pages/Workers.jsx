import { useState, useEffect } from 'react';
import PageWrapper from '../components/layout/PageWrapper';
import GlassCard from '../components/common/GlassCard';
import api from '../services/api';
import { User, Phone, MapPin, CheckCircle, Clock, Calendar } from 'lucide-react';
import { toast } from 'react-toastify';

export default function Workers() {
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchWorkers = async () => {
      setLoading(true);
      try {
        const response = await api.get('/workers');
        setWorkers(response.data);
      } catch (error) {
        console.error('Failed to fetch workers:', error);
        toast.error('Could not load field crew directory.');
      } finally {
        setLoading(false);
      }
    };
    fetchWorkers();
  }, []);

  const getInitials = (name) => {
    return name ? name.split(' ').map((w) => w[0]).join('').toUpperCase().slice(0, 2) : 'FW';
  };

  return (
    <PageWrapper title="Field Crew Management">
      <div className="page-header">
        <div>
          <h1 className="page-title">Maintenance Field Crew</h1>
          <p className="page-subtitle">Monitor maintenance worker assignments, workloads, and dispatch speeds.</p>
        </div>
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
      ) : workers.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: '#A9B8A5' }}>
          No field workers are currently registered in the database.
        </div>
      ) : (
        <div className="grid grid-3">
          {workers.map((worker) => (
            <GlassCard key={worker.userId} hover={true} style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Header: Avatar, Name, Status */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div style={{
                  width: 50,
                  height: 50,
                  borderRadius: 12,
                  background: 'linear-gradient(135deg, #62823F, #8CB066)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  color: '#fff',
                  fontSize: 16,
                  boxShadow: '0 4px 15px rgba(98, 130, 63, 0.2)'
                }}>
                  {getInitials(worker.name)}
                </div>
                <div style={{ flex: 1, overflow: 'hidden' }}>
                  <h3 style={{ fontSize: 16, fontWeight: 700, color: '#ECD6AD', margin: 0, textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                    {worker.name}
                  </h3>
                  <span style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: 11,
                    fontWeight: 600,
                    color: worker.status === 'Active' ? '#8CB066' : '#A9B8A5',
                    marginTop: 4
                  }}>
                    <span style={{
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      background: worker.status === 'Active' ? '#8CB066' : '#A9B8A5',
                      animation: worker.status === 'Active' ? 'pulse 1.5s infinite' : 'none'
                    }} />
                    {worker.status === 'Active' ? 'On Deployment' : 'Standby Mode'}
                  </span>
                </div>
              </div>

              {/* Metadata */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13, color: '#A9B8A5', borderBottom: '1px solid rgba(140, 176, 102, 0.08)', paddingBottom: 16 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <MapPin size={14} className="text-cyan" /> {worker.wardName}
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Phone size={14} /> {worker.phone}
                </span>
              </div>

              {/* Stats */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div style={{ background: 'rgba(30, 42, 58, 0.3)', borderRadius: 10, padding: 12, textAlign: 'center' }}>
                  <div style={{ fontSize: 11, color: '#A9B8A5', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                    <Clock size={12} className="text-amber" /> Active
                  </div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: '#62823F', marginTop: 4 }}>
                    {worker.activeTasks} Tasks
                  </div>
                </div>
                <div style={{ background: 'rgba(30, 42, 58, 0.3)', borderRadius: 10, padding: 12, textAlign: 'center' }}>
                  <div style={{ fontSize: 11, color: '#A9B8A5', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                    <CheckCircle size={12} className="text-green" /> Resolved
                  </div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: '#8CB066', marginTop: 4 }}>
                    {worker.completedTasks} Tasks
                  </div>
                </div>
              </div>

              {/* Productivity speed footer */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, color: '#738370', background: 'rgba(10, 15, 44, 0.2)', padding: '8px 12px', borderRadius: 8 }}>
                <span>Avg. Dispatch Resolution Speed:</span>
                <strong style={{ color: '#8CB066' }}>{worker.avgDays} Days</strong>
              </div>
            </GlassCard>
          ))}
        </div>
      )}
    </PageWrapper>
  );
}
