import { useLocation, Link } from 'react-router-dom';
import { Bell, Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import './Navbar.css';

const routeTitles = {
  '/dashboard': 'Dashboard',
  '/reports': 'Reports',
  '/analytics': 'Analytics',
  '/workers': 'Workers',
  '/complaints': 'Complaints',
  '/settings': 'Settings',
};

export default function Navbar({ sidebarCollapsed }) {
  const location = useLocation();
  const { user } = useAuth();

  const getPageTitle = () => {
    const path = location.pathname;
    if (path.startsWith('/reports/')) return 'Report Detail';
    return routeTitles[path] || 'Dashboard';
  };

  const getBreadcrumbs = () => {
    const path = location.pathname;
    const crumbs = [{ label: 'Home', path: '/dashboard' }];

    if (path.startsWith('/reports/')) {
      crumbs.push({ label: 'Reports', path: '/reports' });
      const id = path.split('/').pop();
      crumbs.push({ label: `Report #${id}`, path: path });
    } else if (path !== '/dashboard') {
      crumbs.push({ label: getPageTitle(), path: path });
    }

    return crumbs;
  };

  const getInitials = (name) => {
    if (!name) return 'AD';
    return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  };

  const breadcrumbs = getBreadcrumbs();

  return (
    <header className={`navbar ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      <div className="navbar-left">
        <div>
          <div className="navbar-title">{getPageTitle()}</div>
          <div className="navbar-breadcrumb">
            {breadcrumbs.map((crumb, i) => (
              <span key={crumb.path} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                {i > 0 && <span className="navbar-breadcrumb-sep">/</span>}
                {i === breadcrumbs.length - 1 ? (
                  <span className="current">{crumb.label}</span>
                ) : (
                  <Link to={crumb.path}>{crumb.label}</Link>
                )}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="navbar-right">
        <div className="navbar-search">
          <Search size={16} className="navbar-search-icon" aria-hidden="true" />
          <input 
            id="navbar-search-input"
            name="search"
            type="text" 
            placeholder="Search reports…" 
            aria-label="Search reports"
          />
        </div>

        <button className="navbar-icon-btn" title="Notifications" aria-label="Notifications">
          <Bell size={20} aria-hidden="true" />
          <span className="navbar-notif-count">3</span>
        </button>

        <div className="navbar-avatar" title={user?.name || 'Admin'}>
          {getInitials(user?.name)}
        </div>
      </div>
    </header>
  );
}
