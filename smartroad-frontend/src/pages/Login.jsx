import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Phone, Lock, Zap, User } from 'lucide-react';
import { toast } from 'react-toastify';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('admin');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!mobile || !password) {
      toast.error('Please enter mobile number and password');
      return;
    }

    setLoading(true);
    const result = await login(mobile, password, role);
    setLoading(false);

    if (result.success) {
      toast.success(`Welcome back, ${role === 'admin' ? 'Administrator' : role === 'worker' ? 'Field Worker' : 'Citizen'}!`);
      if (role === 'worker') {
        navigate('/field-worker');
      } else {
        navigate('/dashboard');
      }
    } else {
      toast.error(result.message || 'Login failed. Please verify your credentials.');
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'radial-gradient(ellipse at bottom, #2B3B2A 0%, #141B13 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <div
        className="glass-card"
        style={{
          maxWidth: 420,
          width: '100%',
          padding: '40px 30px',
          boxShadow: '0 8px 32px 0 rgba(140, 176, 102, 0.08), 0 0 30px rgba(98, 130, 63, 0.05)',
          border: '1px solid rgba(140, 176, 102, 0.15)',
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 16,
              background: 'linear-gradient(135deg, #8CB066, #62823F)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 20px rgba(140, 176, 102, 0.3)',
              marginBottom: 16,
            }}
          >
            <Zap size={28} color="#fff" />
          </div>
          <h2 style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-0.5px' }}>
            Smart<span style={{ color: '#8CB066' }}>Road</span>
          </h2>
          <p style={{ color: '#A9B8A5', fontSize: 13, marginTop: 6 }}>
            AI-Powered Pothole Detection & Asset Manager
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="login-role" className="form-label">Select Testing Profile</label>
            <div style={{ position: 'relative' }}>
              <User
                size={16}
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: 14,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#A9B8A5',
                }}
              />
              <select
                id="login-role"
                name="role"
                className="form-select"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                style={{ paddingLeft: 42 }}
                autoComplete="off"
              >
                <option value="admin">Administrator Dashboard</option>
                <option value="worker">Field Worker Portal</option>
                <option value="citizen">Citizen Reporter</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="login-mobile" className="form-label">Registered Mobile Number</label>
            <div style={{ position: 'relative' }}>
              <Phone
                size={16}
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: 14,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#A9B8A5',
                }}
              />
              <input
                id="login-mobile"
                name="mobile"
                type="tel"
                inputMode="tel"
                className="form-input"
                placeholder="Enter mobile number"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                style={{ paddingLeft: 42 }}
                autoComplete="tel"
                spellCheck={false}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="login-password" className="form-label">Password</label>
            <div style={{ position: 'relative' }}>
              <Lock
                size={16}
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: 14,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#A9B8A5',
                }}
              />
              <input
                id="login-password"
                name="password"
                type="password"
                className="form-input"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ paddingLeft: 42 }}
                autoComplete="current-password"
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading}
            style={{ width: '100%', marginTop: 10, height: 46 }}
          >
            {loading ? 'Authenticating…' : 'Sign In'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: 24, fontSize: 13, color: '#A9B8A5' }}>
          Don’t have an account?{' '}
          <Link to="/register" style={{ fontWeight: 600, color: '#8CB066' }}>
            Register here
          </Link>
        </div>

        {/* Demo Credentials Quickfill */}
        <div style={{ marginTop: 24, paddingTop: 20, borderTop: '1px solid rgba(255, 255, 255, 0.08)' }}>
          <label className="form-label" style={{ textAlign: 'center', marginBottom: 10, display: 'block' }}>Quick Demo Profiles</label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setMobile('9876543210');
                setPassword('password');
                setRole('admin');
                toast.info('Pre-filled: Administrator profile');
              }}
              style={{ justifyContent: 'flex-start', paddingLeft: 12, height: 36 }}
            >
              💼 <strong style={{ marginLeft: 4, marginRight: 6 }}>Admin:</strong> 9876543210
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setMobile('9999988888');
                setPassword('password');
                setRole('worker');
                toast.info('Pre-filled: Field Worker profile');
              }}
              style={{ justifyContent: 'flex-start', paddingLeft: 12, height: 36 }}
            >
              🛠️ <strong style={{ marginLeft: 4, marginRight: 6 }}>Worker:</strong> 9999988888
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setMobile('8888888888');
                setPassword('password');
                setRole('citizen');
                toast.info('Pre-filled: Citizen Reporter profile');
              }}
              style={{ justifyContent: 'flex-start', paddingLeft: 12, height: 36 }}
            >
              👤 <strong style={{ marginLeft: 4, marginRight: 6 }}>Citizen:</strong> 8888888888
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
