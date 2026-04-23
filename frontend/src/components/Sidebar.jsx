import React, { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { Activity, Edit3, Moon, Calendar, Target, LogOut, HeartPulse, Menu, X } from 'lucide-react';
import api from '../utils/api';

const Sidebar = ({ user, onLogout }) => {
  const [streak, setStreak] = useState(0);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (user) {
      api.get('/analytics/streak').then(res => setStreak(res.data.current_streak)).catch(() => {});
    }
  }, [user]);

  const navItemClass = ({ isActive }) => 
    `flex items-center gap-3 px-4 py-3 rounded-lg transition-colors font-medium ${
      isActive ? 'bg-[#112240] text-[#64ffda]' : 'text-gray-300 hover:bg-[#112240] hover:text-white'
    }`;

  const getScoreColor = (score) => {
    if (score >= 70) return 'bg-[#27ae60]';
    if (score >= 40) return 'bg-[#f59e0b]';
    return 'bg-[#e74c3c]';
  };

  const navLinks = [
    { to: "/dashboard", icon: Activity, label: "Dashboard" },
    { to: "/log", icon: Edit3, label: "Log Today" },
    { to: "/sleep", icon: Moon, label: "Sleep Analysis" },
    { to: "/history", icon: Calendar, label: "My History" },
    { to: "/goals", icon: Target, label: "Goals" }
  ];

  return (
    <>
      <button 
        className="md:hidden fixed top-4 left-4 z-50 p-2 bg-[#0a192f] text-white rounded-md"
        onClick={() => setIsOpen(!isOpen)}
      >
        {isOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      <aside className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#0a192f] text-white flex flex-col transition-transform duration-300 ease-in-out md:translate-x-0 md:static ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-6 border-b border-[#112240]">
          <h1 className="text-2xl font-bold flex items-center gap-2 text-white">
            <HeartPulse className="text-[#64ffda]" />
            LifeTrack AI
          </h1>
        </div>

        {user && (
          <div className="p-6 border-b border-[#112240] flex items-center gap-4">
            <div className={`relative w-12 h-12 rounded-full flex items-center justify-center font-bold text-xl text-white ${getScoreColor(user.health_score || 80)}`}>
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="font-semibold text-base truncate">{user.name}</p>
            </div>
          </div>
        )}

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navLinks.map((link) => (
            <NavLink key={link.to} to={link.to} className={navItemClass} onClick={() => setIsOpen(false)}>
              <link.icon size={20} />
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-[#112240] space-y-4">
          <div className="bg-[#112240] p-3 rounded-lg text-center">
             <div className="text-xl font-bold text-[#f39c12] uppercase tracking-wider">{streak} Day Streak</div>
             <div className="text-xs text-gray-400 mt-1">Last logged: {streak > 0 ? 'Recently' : 'No logs'}</div>
          </div>
          <button 
            onClick={onLogout} 
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-gray-300 hover:bg-[#112240] hover:text-[#e74c3c] transition-colors font-medium"
          >
            <LogOut size={20} />
            Logout
          </button>
        </div>
      </aside>
      
      {/* Mobile overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-30 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}
    </>
  );
};

export default Sidebar;
