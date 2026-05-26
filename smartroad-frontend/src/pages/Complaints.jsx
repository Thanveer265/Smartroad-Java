import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import PageWrapper from '../components/layout/PageWrapper';
import GlassCard from '../components/common/GlassCard';
import SeverityBadge from '../components/common/SeverityBadge';
import api from '../services/api';
import { Mail, Download, Clock, AlertTriangle, ExternalLink } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'react-toastify';

export default function Complaints() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchComplaints = async () => {
      setLoading(true);
      try {
        const response = await api.get('/complaints');
        setComplaints(response.data);
      } catch (error) {
        console.error('Failed to fetch complaints:', error);
        toast.error('Could not load municipal complaints log.');
      } finally {
        setLoading(false);
      }
    };
    fetchComplaints();
  }, []);

  const getStatusStyle = (status) => {
    const styles = {
      SENT: { bg: 'rgba(140, 176, 102, 0.12)', color: '#8CB066', border: '1px solid rgba(140, 176, 102, 0.2)' },
      FAILED: { bg: 'rgba(236, 214, 173, 0.12)', color: '#ECD6AD', border: '1px solid rgba(236, 214, 173, 0.2)' },
      PENDING: { bg: 'rgba(98, 130, 63, 0.12)', color: '#62823F', border: '1px solid rgba(98, 130, 63, 0.2)' }
    };
    return styles[status] || { bg: 'rgba(255,255,255,0.05)', color: '#fff', border: 'none' };
  };

  return (
    <PageWrapper title="Municipal Notification Archive">
      <div className="page-header">
        <div>
          <h1 className="page-title">Dispatch Archive</h1>
          <p className="page-subtitle">Log of PDF incident reports automatically emailed to municipal ward administrators.</p>
        </div>
      </div>

      <GlassCard style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Complaint ID</th>
                <th>Incident Link</th>
                <th>Street Address</th>
                <th>Severity</th>
                <th>Target Officer Email</th>
                <th>Date Dispatched</th>
                <th>Delivery Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '40px 0' }}>
                    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12 }}>
                      <div style={{
                        width: 20, height: 20,
                        border: '2px solid rgba(140, 176, 102, 0.2)',
                        borderTopColor: '#8CB066',
                        borderRadius: '50%',
                        animation: 'spin 1s linear infinite'
                      }} />
                      <span>Loading archive records…</span>
                    </div>
                  </td>
                </tr>
              ) : complaints.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '40px 0', color: '#738370' }}>
                    No formal complaint notifications have been logged.
                  </td>
                </tr>
              ) : (
                complaints.map((c) => {
                  const statusStyle = getStatusStyle(c.deliveryStatus);
                  return (
                    <tr key={c.complaintId}>
                      <td style={{ fontWeight: 700, color: '#62823F' }}>COMP-{c.complaintId}</td>
                      <td>
                        <Link to={`/reports/${c.reportId}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 600 }}>
                          SR-{c.reportId} <ExternalLink size={12} />
                        </Link>
                      </td>
                      <td style={{ fontWeight: 600 }}>{c.streetName}</td>
                      <td>
                        <SeverityBadge severity={c.severity} />
                      </td>
                      <td style={{ fontFamily: 'var(--font-mono)', fontSize: 13 }}>{c.sentToEmail}</td>
                      <td style={{ color: '#A9B8A5', fontSize: 13 }}>
                        {format(new Date(c.sentAt), 'dd MMM yyyy HH:mm')}
                      </td>
                      <td>
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '4px 10px',
                          borderRadius: 20,
                          fontSize: 11,
                          fontWeight: 600,
                          ...statusStyle
                        }}>
                          {c.deliveryStatus}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <a
                          href={`http://localhost:8080${c.pdfPath}`}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '6px 12px', fontSize: 12 }}
                        >
                          <Download size={12} /> PDF
                        </a>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </PageWrapper>
  );
}
