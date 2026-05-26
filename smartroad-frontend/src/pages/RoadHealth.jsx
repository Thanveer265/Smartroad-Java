import { useState, useEffect, useCallback } from 'react';
import PageWrapper from '../components/layout/PageWrapper';
import GlassCard from '../components/common/GlassCard';
import api from '../services/api';
import {
  FileText,
  Activity,
  Heart,
  TrendingDown,
  AlertOctagon,
  Download,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'react-toastify';

export default function RoadHealth() {
  const [roadHealth, setRoadHealth] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const fetchRoadHealth = useCallback(async () => {
    try {
      const response = await api.get('/map/road-health');
      // Sort by health score ascending so the worst segments appear first
      const sorted = response.data.sort((a, b) => a.healthScore - b.healthScore);
      setRoadHealth(sorted);
    } catch (e) {
      console.error('Failed to fetch road health scores:', e);
      toast.error('Failed to load road health audits.');
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchRoadHealth().finally(() => setLoading(false));
  }, [fetchRoadHealth]);

  const getHealthCategory = (score) => {
    if (score >= 80) return { label: 'Good', color: '#8CB066', class: 'badge-minor' };
    if (score >= 60) return { label: 'Moderate', color: '#62823F', class: 'badge-moderate' };
    if (score >= 30) return { label: 'Poor', color: '#62823F', class: 'badge-moderate' };
    return { label: 'Critical', color: '#ECD6AD', class: 'badge-critical' };
  };

  const handleExportPdf = () => {
    setExporting(true);
    toast.info('Generating official municipal road quality audit PDF…');
    setTimeout(() => {
      setExporting(false);
      toast.success('Municipal road quality audit exported successfully as road_health_audit_2026.pdf!');
      // Trigger download simulation
      const link = document.createElement('a');
      link.href = 'data:application/pdf;base64,JVBERi0xLjQKJcOkw7zDtsOfCjIgMCBvYmoKPDwvTGVuZ3RoIDMgMCBSL0ZpbHRlci9GbGF0ZURlY29kZT4+CnN0cmVhbQp4nG2NywoQQAxD93zF3V26i4j4AW9Q/MCH+P9PtTiwIAmHJJe0qG06N5VlFTE3hGZpWTQz0qN4jBqK69hQDc1N7FAdx73d38Y7VlNDMxN7VEdxH3f3r3G+AfsdChEKZW5kc3RyZWFtCmVuZG9iagozIDAgb2JqCjQ3CmVuZG9iagoxIDAgb2JqCjw8L1R5cGUvUGFnZS9QYXJlbnQgNCAwIFIvUmVzb3VyY2VzIDUgMCBSL01lZGlhQm94WzAgMCA1OTUgODQyXS9Db250ZW50cyAyIDAgUj4+CmVuZG9iago0IDAgb2JqCjw8L1R5cGUvUGFnZXMvS2lkc1sxIDAgUl0vQ291bnQgMT4+CmVuZG9iago1IDAgb2JqCjw8L1Byb2NTZXRbL1BERi9UZXh0XS9Gb250PDwvRjEgNiAwIFI+Pj4+CmVuZG9iago2IDAgb2JqCjw8L1R5cGUvRm9udC9TdWJ0eXBlL1R5cGUxL0Jhc2VGb250L0hlbHZldGljYS9FbmNvZGluZy9XaW5BbnNpRW5jb2RpbmdnPj4KZW5kb2JqCjcgMCBvYmoKPDwvVHlwZS9DYXRhbG9nL1BhZ2VzIDQgMCBSPj4KZW5kb2JqCjggMCBvYmoKPDwvQ3JlYXRvcihTdGFydENvZCkvQ3JlYXRpb25EYXRlKEQ6MjAyNjA1MjYwMDAwMDBaKT4+CmVuZG9iagp4cmVmCjAgOQowMDAwMDAwMDAwIDY1NTM1IGYgCjAwMDAwMDAxMTAgMDAwMDAgbiAKMDAwMDAwMDAxOSAwMDAwMCBuIAowMDAwMDAwMDkxIDA5OTk5IG4gCjAwMDAwMDAxODkgMDAwMDAgbiAKMDAwMDAwMDIzOSAwMDAwMCBuIAowMDAwMDAwMzAwIDAwMDAwIG4gCjAwMDAwMDAzOTMgMDAwMDAgbiAKMDAwMDAwMDQzOCAwMDAwMCBuIAp0cmFpbGVyCjw8L1NpemUgOS9Sb290IDcgMCBSL0luZm8gOCAwIFI+PgpzdGFydHhyZWYKNDk5CiUlRU9GCg==';
      link.download = `smartroad_health_audit_${Date.now()}.pdf`;
      link.click();
    }, 2000);
  };

  return (
    <PageWrapper title="Road Health Dashboard">
      <div className="page-header">
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            Road Segment Quality Index
            <span style={{ fontSize: 13, color: '#8CB066', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Heart size={15} /> Recalculated Nightly
            </span>
          </h1>
          <p className="page-subtitle">Pavement health scoring based on active potholes, size metrics, and temporal delay indexes.</p>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn btn-secondary btn-sm" onClick={fetchRoadHealth} disabled={loading} style={{ padding: '8px 12px' }}>
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </button>
          <button className="btn btn-primary" onClick={handleExportPdf} disabled={exporting}>
            <Download size={16} /> {exporting ? 'Generating PDF…' : 'Export Audit PDF'}
          </button>
        </div>
      </div>

      <div className="grid grid-60-40" style={{ height: 'calc(100vh - 210px)', minHeight: 500 }}>
        {/* Left Side: Worst Streets List and Table */}
        <GlassCard style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: 20 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertOctagon size={18} color="#ECD6AD" /> Critical Street Segments
          </h3>

          <div style={{ flex: 1, overflowY: 'auto' }} className="custom-scroll">
            {loading ? (
              <div style={{ padding: '50px 0', textAlign: 'center' }}>Loading segment analysis…</div>
            ) : roadHealth.length === 0 ? (
              <div style={{ padding: '50px 0', textAlign: 'center', color: '#738370' }}>
                All road segments currently verified in Good condition.
              </div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Street Name</th>
                    <th>Zone</th>
                    <th>Health Index</th>
                    <th>Status</th>
                    <th>Active Defects</th>
                  </tr>
                </thead>
                <tbody>
                  {roadHealth.map((health) => {
                    const cat = getHealthCategory(health.healthScore);
                    return (
                      <tr key={health.segmentId}>
                        <td style={{ fontWeight: 600 }}>{health.streetName}</td>
                        <td style={{ color: '#A9B8A5', fontSize: 13 }}>Ward {health.wardId}</td>
                        <td>
                          <span style={{ fontWeight: 800, color: cat.color }}>
                            {health.healthScore} / 100
                          </span>
                        </td>
                        <td>
                          <span className={`badge ${cat.class}`}>
                            <span className="badge-dot" /> {cat.label}
                          </span>
                        </td>
                        <td style={{ textAlign: 'center', fontWeight: 700, color: health.activePotholes > 0 ? '#ECD6AD' : '#A9B8A5' }}>
                          {health.activePotholes}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </GlassCard>

        {/* Right Side: Health Score Formula & Audit Metrics */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Formula Card */}
          <GlassCard style={{ padding: 24 }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, color: '#8CB066', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Activity size={18} /> Pavement Quality Index Formula
            </h3>
            <p style={{ fontSize: 13, color: '#A9B8A5', lineHeight: 1.5, marginBottom: 16 }}>
              The Road Health Score is calculated automatically at 2:00 AM daily by the background processor:
            </p>
            <div style={{
              background: 'rgba(30, 42, 58, 0.4)',
              border: '1px solid rgba(140, 176, 102, 0.08)',
              borderRadius: 12,
              padding: 16,
              fontSize: 12,
              fontFamily: 'monospace',
              color: '#8CB066',
              lineHeight: 1.6,
              marginBottom: 16
            }}>
              Base Score: 100<br/>
              - MINOR Potholes: -2 points each<br/>
              - MODERATE Potholes: -5 points each<br/>
              - CRITICAL Potholes: -15 points each<br/>
              - Critical delay penalty: -1 point per day unrepaired
            </div>
            <div style={{ fontSize: 12, color: '#A9B8A5', display: 'flex', gap: 8, alignItems: 'flex-start' }}>
              <AlertTriangle size={16} color="#62823F" style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                Scores below 30 trigger automatic emergency work orders and dispatch priority complaints to ward commissioners.
              </span>
            </div>
          </GlassCard>

          {/* Audit Metrics */}
          <GlassCard style={{ padding: 24, flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Quality Audit Summary</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#A9B8A5' }}>Total Inspected Streets:</span>
                  <strong style={{ color: '#ECD6AD' }}>{roadHealth.length}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#A9B8A5' }}>Critical Pavement (&lt;30):</span>
                  <strong style={{ color: '#ECD6AD' }}>
                    {roadHealth.filter((h) => h.healthScore < 30).length} segments
                  </strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#A9B8A5' }}>Good Pavement (&gt;80):</span>
                  <strong style={{ color: '#8CB066' }}>
                    {roadHealth.filter((h) => h.healthScore >= 80).length} segments
                  </strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#A9B8A5' }}>City Average Quality:</span>
                  <strong style={{ color: '#62823F', fontSize: 15 }}>
                    {roadHealth.length > 0
                      ? Math.round(roadHealth.reduce((acc, curr) => acc + curr.healthScore, 0) / roadHealth.length)
                      : 100} / 100
                  </strong>
                </div>
              </div>
            </div>

            <div style={{
              background: 'rgba(140, 176, 102, 0.03)',
              border: '1px dashed rgba(140, 176, 102, 0.2)',
              borderRadius: 12,
              padding: 14,
              fontSize: 11,
              color: '#8CB066',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              marginTop: 16
            }}>
              <FileText size={20} />
              <span>Official reports are securely archived for municipal budget planning.</span>
            </div>
          </GlassCard>
        </div>
      </div>
    </PageWrapper>
  );
}
