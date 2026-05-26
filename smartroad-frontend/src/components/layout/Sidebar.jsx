import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  FileText,
  BarChart3,
  Users,
  Mail,
  Settings,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Zap,
  PlusCircle,
  Award,
  ListTodo,
  Compass,
  Activity,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import './Sidebar.css';

export default function Sidebar({ collapsed, onToggle }) {
  const { user, logout } = useAuth();

  const getNavItems = () => {
    const role = user?.role || 'CITIZEN';
    switch (role) {
      case 'ADMIN':
        return [
          { label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
          { label: 'Live Map', icon: Compass, path: '/live-map' },
          { label: 'Reports', icon: FileText, path: '/reports' },
          { label: 'Road Health', icon: Activity, path: '/road-health' },
          { label: 'Risk Zones', icon: TrendingUp, path: '/risk-zones' },
          { label: 'Workers', icon: Users, path: '/workers' },
          { label: 'Analytics', icon: BarChart3, path: '/analytics' },
          { label: 'Complaints', icon: Mail, path: '/complaints' },
        ];
      case 'CITIZEN':
        return [
          { label: 'My Hub', icon: LayoutDashboard, path: '/dashboard' },
          { label: 'Report Pothole', icon: PlusCircle, path: '/submit-report' },
          { label: 'All Reports', icon: FileText, path: '/reports' },
          { label: 'Leaderboard & XP', icon: Award, path: '/analytics' },
        ];
      case 'WORKER':
        return [
          { label: 'Dispatch Queue', icon: ListTodo, path: '/field-worker' },
          { label: 'All Reports', icon: FileText, path: '/reports' },
        ];
      default:
        return [];
    }
  };

  const getInitials = (name) => {
    if (!name) return 'AD';
    return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  };

  const navItems = getNavItems();

  return (
    <motion.aside
      className={`sidebar ${collapsed ? 'collapsed' : ''}`}
      initial={false}
      animate={{ width: collapsed ? 70 : 260 }}
      transition={{ duration: 0.3, ease: 'easeInOut' }}
    >
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">
          <Zap size={20} color="#fff" aria-hidden="true" />
        </div>
        <div className="sidebar-logo-text">
          Smart<span>Road</span>
        </div>
      </div>

      {/* Toggle Button */}
      <button 
        className="sidebar-toggle" 
        onClick={onToggle} 
        title={collapsed ? 'Expand' : 'Collapse'}
        aria-label={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
      >
        {collapsed ? <ChevronRight size={14} aria-hidden="true" /> : <ChevronLeft size={14} aria-hidden="true" />}
      </button>

      {/* Navigation */}
      <nav className="sidebar-nav">
        <div className="sidebar-nav-label">Main Menu</div>
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `sidebar-nav-item ${isActive ? 'active' : ''}`
            }
            title={collapsed ? item.label : undefined}
          >
            <item.icon className="nav-icon" size={20} aria-hidden="true" />
            <span className="nav-label">{item.label}</span>
          </NavLink>
        ))}

        <div className="sidebar-nav-label" style={{ marginTop: 16 }}>System</div>
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            `sidebar-nav-item ${isActive ? 'active' : ''}`
          }
          title={collapsed ? 'Settings' : undefined}
        >
          <Settings className="nav-icon" size={20} aria-hidden="true" />
          <span className="nav-label">Settings</span>
        </NavLink>
      </nav>

      {/* User Info */}
      <div className="sidebar-user">
        <div className="sidebar-user-avatar">
          {getInitials(user?.name)}
        </div>
        <div className="sidebar-user-info">
          <div className="sidebar-user-name">{user?.name || 'Admin User'}</div>
          <div className="sidebar-user-role">{user?.role || 'admin'}</div>
        </div>
        <button 
          className="sidebar-logout" 
          onClick={logout} 
          title="Logout"
          aria-label="Logout"
        >
          <LogOut size={18} aria-hidden="true" />
        </button>
      </div>
    </motion.aside>
  );
}
