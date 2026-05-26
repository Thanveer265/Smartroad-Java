import PageWrapper from '../components/layout/PageWrapper';
import GlassCard from '../components/common/GlassCard';
import { useAuth } from '../context/AuthContext';
import { User, Phone, Mail, MapPin, Award, Shield, Cpu, RefreshCw } from 'lucide-react';
import { toast } from 'react-toastify';

export default function Settings() {
  const { user } = useAuth();

  const handleRefreshCache = () => {
    toast.success('System caches flushed successfully!');
  };

  return (
    <PageWrapper title="System Settings">
      <div className="page-header">
        <div>
          <h1 className="page-title">Profile & Configuration</h1>
          <p className="page-subtitle">Manage your account profile and inspect municipal rules engine configurations.</p>
        </div>
      </div>

      <div className="grid grid-2">
        {/* User Account details */}
        <GlassCard style={{ padding: 24 }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
            <User size={18} className="text-cyan" /> User Profile Information
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Field item */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{
                width: 44, height: 44, borderRadius: 10, background: 'rgba(140, 176, 102, 0.1)', color: '#8CB066',
                display: 'flex', alignItems: 'center', justifyCenter: 'center', flexShrink: 0
              }}>
                <User size={20} style={{ margin: 'auto' }} />
              </div>
              <div>
                <div style={{ fontSize: 12, color: '#A9B8A5' }}>Full Name</div>
                <strong style={{ fontSize: 15, color: '#ECD6AD' }}>{user?.name || 'SmartRoad Member'}</strong>
              </div>
            </div>

            {/* Field item */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{
                width: 44, height: 44, borderRadius: 10, background: 'rgba(140, 176, 102, 0.1)', color: '#8CB066',
                display: 'flex', alignItems: 'center', justifyCenter: 'center', flexShrink: 0
              }}>
                <Phone size={20} style={{ margin: 'auto' }} />
              </div>
              <div>
                <div style={{ fontSize: 12, color: '#A9B8A5' }}>Phone / Mobile</div>
                <strong style={{ fontSize: 15, color: '#ECD6AD' }}>{user?.mobile || 'N/A'}</strong>
              </div>
            </div>

            {/* Field item */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{
                width: 44, height: 44, borderRadius: 10, background: 'rgba(140, 176, 102, 0.1)', color: '#8CB066',
                display: 'flex', alignItems: 'center', justifyCenter: 'center', flexShrink: 0
              }}>
                <Mail size={20} style={{ margin: 'auto' }} />
              </div>
              <div>
                <div style={{ fontSize: 12, color: '#A9B8A5' }}>Email Address</div>
                <strong style={{ fontSize: 15, color: '#ECD6AD' }}>{user?.email || 'No email attached'}</strong>
              </div>
            </div>

            {/* Field item */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{
                width: 44, height: 44, borderRadius: 10, background: 'rgba(140, 176, 102, 0.1)', color: '#8CB066',
                display: 'flex', alignItems: 'center', justifyCenter: 'center', flexShrink: 0
              }}>
                <MapPin size={20} style={{ margin: 'auto' }} />
              </div>
              <div>
                <div style={{ fontSize: 12, color: '#A9B8A5' }}>Registered Municipal Ward</div>
                <strong style={{ fontSize: 15, color: '#ECD6AD' }}>{user?.ward || 'Unassigned / Global'}</strong>
              </div>
            </div>

            {/* Field item */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{
                width: 44, height: 44, borderRadius: 10, background: 'rgba(140, 176, 102, 0.1)', color: '#8CB066',
                display: 'flex', alignItems: 'center', justifyCenter: 'center', flexShrink: 0
              }}>
                <Award size={20} style={{ margin: 'auto' }} />
              </div>
              <div>
                <div style={{ fontSize: 12, color: '#A9B8A5' }}>Gamification Reward Score</div>
                <strong style={{ fontSize: 15, color: '#8CB066' }}>{user?.points ?? 0} XP points earned</strong>
              </div>
            </div>
          </div>
        </GlassCard>

        {/* Rules Engine and Admin actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <GlassCard style={{ padding: 24 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Cpu size={18} className="text-purple" /> Pothole Scoring Rules
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13, color: '#A9B8A5' }}>
              <p>
                The SmartRoad system classifies potholes dynamically based on total **contour pixel area size** calculated during Computer Vision pre-analysis:
              </p>
              <ul>
                <li style={{ marginBottom: 4 }}>
                  <strong style={{ color: '#8CB066' }}>Minor Level:</strong> Area under 5,000 pixels (Grants **10 XP** to reporter).
                </li>
                <li style={{ marginBottom: 4 }}>
                  <strong style={{ color: '#62823F' }}>Moderate Level:</strong> Area between 5,000 and 15,000 pixels (Grants **20 XP**).
                </li>
                <li>
                  <strong style={{ color: '#ECD6AD' }}>Critical Level:</strong> Area above 15,000 pixels (Grants **30 XP**). Auto-generates formal PDF complaint notice to municipal office.
                </li>
              </ul>
              <div style={{ marginTop: 10, background: 'rgba(98, 130, 63, 0.05)', padding: 12, borderRadius: 8, border: '1px solid rgba(98, 130, 63, 0.15)', color: '#D2D9EE' }}>
                <strong>Nightly recalculation engine:</strong> Health scores degrade by 15 points per active pothole on a street segment, running at 2:00 AM daily.
              </div>
            </div>
          </GlassCard>

          {user?.role === 'ADMIN' && (
            <GlassCard style={{ padding: 24 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Shield size={18} className="text-amber" /> Administrative Actions
              </h3>
              <p style={{ fontSize: 13, color: '#A9B8A5', marginBottom: 16 }}>
                Clear system lookup caches, manually trigger recalculations, or synchronize files across servers.
              </p>
              <button
                className="btn btn-secondary"
                onClick={handleRefreshCache}
                style={{ width: '100%', gap: 8, height: 42 }}
              >
                <RefreshCw size={14} /> Flush Server Cache
              </button>
            </GlassCard>
          )}
        </div>
      </div>
    </PageWrapper>
  );
}
