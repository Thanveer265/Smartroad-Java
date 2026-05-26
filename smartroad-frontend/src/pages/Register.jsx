import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Phone, Lock, Zap, User, Mail, MapPin } from 'lucide-react';
import api from '../services/api';
import { toast } from 'react-toastify';

const fallbackWards = [
  { wardId: 1, wardName: 'Ward 1 (A-Ward)' },
  { wardId: 2, wardName: 'Ward 2 (B-Ward)' },
  { wardId: 3, wardName: 'Ward 3 (C-Ward)' },
  { wardId: 4, wardName: 'Ward 4 (D-Ward)' },
  { wardId: 5, wardName: 'Ward 5 (H-West)' },
  { wardId: 6, wardName: 'Ward 6 (K-West)' }
];

export default function Register() {
  const { login } = useAuth();
  const navigate = useNavigate();
  
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('citizen');
  const [wardId, setWardId] = useState('');
  const [wards, setWards] = useState(fallbackWards);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchWards = async () => {
      try {
        const response = await api.get('/wards');
        if (response.data && response.data.length > 0) {
          setWards(response.data);
          setWardId(response.data[0].wardId.toString());
        }
      } catch (error) {
        console.warn('Could not fetch wards from API, using fallback list');
        setWardId(fallbackWards[0].wardId.toString());
      }
    };
    fetchWards();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !mobile || !password) {
      toast.error('Please enter name, mobile number, and password');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        name,
        mobile,
        email: email || null,
        password,
        role: role.toUpperCase(),
        wardId: wardId ? parseInt(wardId) : null
      };

      const response = await api.post('/auth/register', payload);
      const { token, user: userData } = response.data;
      
      // Auto login
      localStorage.setItem('smartroad_token', token);
      localStorage.setItem('smartroad_user', JSON.stringify(userData));
      
      toast.success('Registration successful! Welcome to SmartRoad.');
      
      // Force reload page to initialize auth state in context
      window.location.href = role === 'worker' ? '/field-worker' : '/dashboard';
    } catch (error) {
      const msg = error.response?.data?.message || 'Registration failed. Try again.';
      toast.error(msg);
    } finally {
      setLoading(false);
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
        padding: '30px 20px',
      }}
    >
      <div
        className="glass-card"
        style={{
          maxWidth: 460,
          width: '100%',
          padding: '35px 30px',
          boxShadow: '0 8px 32px 0 rgba(140, 176, 102, 0.08), 0 0 30px rgba(98, 130, 63, 0.05)',
          border: '1px solid rgba(140, 176, 102, 0.15)',
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 14,
              background: 'linear-gradient(135deg, #8CB066, #62823F)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 15px rgba(140, 176, 102, 0.25)',
              marginBottom: 12,
            }}
          >
            <Zap size={24} color="#fff" />
          </div>
          <h2 style={{ fontSize: 22, fontWeight: 800 }}>Create Account</h2>
          <p style={{ color: '#A9B8A5', fontSize: 13, marginTop: 4 }}>
            Join SmartRoad to report and track civic repairs
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="grid grid-2" style={{ gap: 12, marginBottom: 0 }}>
            <div className="form-group">
              <label htmlFor="register-name" className="form-label">Full Name</label>
              <div style={{ position: 'relative' }}>
                <User
                  size={14}
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: 12,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: '#A9B8A5',
                  }}
                />
                <input
                  id="register-name"
                  name="name"
                  type="text"
                  className="form-input"
                  placeholder="Your Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  style={{ paddingLeft: 36, height: 40 }}
                  autoComplete="name"
                  spellCheck={false}
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="register-role" className="form-label">Role</label>
              <select
                id="register-role"
                name="role"
                className="form-select"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                style={{ height: 40, paddingRight: 24 }}
                autoComplete="off"
              >
                <option value="citizen">Citizen</option>
                <option value="worker">Field Worker</option>
                <option value="admin">Administrator</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="register-mobile" className="form-label">Mobile Number</label>
            <div style={{ position: 'relative' }}>
              <Phone
                size={14}
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#A9B8A5',
                }}
              />
              <input
                id="register-mobile"
                name="mobile"
                type="tel"
                inputMode="tel"
                className="form-input"
                placeholder="10-digit mobile number"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                style={{ paddingLeft: 36, height: 40 }}
                autoComplete="tel"
                spellCheck={false}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="register-email" className="form-label">Email Address (Optional)</label>
            <div style={{ position: 'relative' }}>
              <Mail
                size={14}
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#A9B8A5',
                }}
              />
              <input
                id="register-email"
                name="email"
                type="email"
                className="form-input"
                placeholder="email@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{ paddingLeft: 36, height: 40 }}
                autoComplete="email"
                spellCheck={false}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="register-password" className="form-label">Password</label>
            <div style={{ position: 'relative' }}>
              <Lock
                size={14}
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#A9B8A5',
                }}
              />
              <input
                id="register-password"
                name="password"
                type="password"
                className="form-input"
                placeholder="Create password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ paddingLeft: 36, height: 40 }}
                autoComplete="new-password"
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="register-ward" className="form-label">Assigned Municipal Ward</label>
            <div style={{ position: 'relative' }}>
              <MapPin
                size={14}
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#A9B8A5',
                }}
              />
              <select
                id="register-ward"
                name="ward"
                className="form-select"
                value={wardId}
                onChange={(e) => setWardId(e.target.value)}
                style={{ paddingLeft: 36, height: 40 }}
                autoComplete="off"
              >
                {wards.map((w) => (
                  <option key={w.wardId} value={w.wardId}>
                    {w.wardName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading}
            style={{ width: '100%', marginTop: 15, height: 44 }}
          >
            {loading ? 'Creating Account…' : 'Register'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: 20, fontSize: 13, color: '#A9B8A5' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ fontWeight: 600, color: '#8CB066' }}>
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
