import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutGrid, Briefcase, Flame, TrendingUp, Compass, Settings, Sparkles, ExternalLink, LogOut } from 'lucide-react';

export const Sidebar = ({ newEnquiryCount = 0 }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const initial = user.name ? user.name[0].toUpperCase() : 'R';
  const username = user.username || 'creator';

  return (
    <aside className="w-64 bg-[#F8F8FA] border-r border-neutral-200/80 flex flex-col justify-between p-6 shrink-0 fixed inset-y-0 left-0 z-20">
      <div className="space-y-6">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-rose-500 text-white flex items-center justify-center font-bold text-sm shadow-sm">
            ⚡
          </div>
          <div>
            <span className="font-extrabold text-base tracking-tight block leading-tight text-neutral-900">Dealinbox</span>
            <span className="text-[10px] text-neutral-400 font-semibold tracking-wider uppercase">AI Deal CRM</span>
          </div>
        </div>

        {/* User Profile Card */}
        <div className="flex items-center gap-3 p-2 rounded-2xl bg-white border border-neutral-200/60 shadow-sm">
          <div className="w-10 h-10 rounded-full bg-[#1E3A34] text-white flex items-center justify-center font-bold text-sm shrink-0">
            {initial}
          </div>
          <div className="truncate">
            <p className="text-xs font-bold leading-tight truncate text-neutral-900">{user.name || 'Creator'}</p>
            <p className="text-[11px] text-neutral-400 font-medium truncate">@{username}</p>
          </div>
        </div>

        {/* Navigation: Workspace */}
        <div className="space-y-1">
          <p className="text-[10px] font-bold tracking-wider text-neutral-400 uppercase px-3 mb-2">Workspace</p>
          
          <NavLink
            to="/dashboard"
            className={({ isActive }) =>
              `flex items-center justify-between px-3 py-2.5 rounded-full font-semibold text-xs transition ${
                isActive
                  ? 'bg-[#7FE3B5]/40 text-[#0d4a30]'
                  : 'text-neutral-600 hover:bg-neutral-200/50'
              }`
            }
          >
            <div className="flex items-center gap-3">
              <LayoutGrid className="w-4 h-4" />
              <span>Dashboard</span>
            </div>
          </NavLink>

          <NavLink
            to="/enquiries"
            className={({ isActive }) =>
              `flex items-center justify-between px-3 py-2.5 rounded-full font-semibold text-xs transition ${
                isActive
                  ? 'bg-[#7FE3B5]/40 text-[#0d4a30]'
                  : 'text-neutral-600 hover:bg-neutral-200/50'
              }`
            }
          >
            <div className="flex items-center gap-3">
              <Briefcase className="w-4 h-4" />
              <span>Brand Opportunities</span>
            </div>
            {newEnquiryCount > 0 && (
              <span className="px-1.5 py-0.5 text-[9px] font-bold rounded-full bg-rose-500 text-white">
                {newEnquiryCount}
              </span>
            )}
          </NavLink>

          <NavLink
            to="/heatmap"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-full font-semibold text-xs transition ${
                isActive
                  ? 'bg-[#7FE3B5]/40 text-[#0d4a30]'
                  : 'text-neutral-600 hover:bg-neutral-200/50'
              }`
            }
          >
            <Flame className="w-4 h-4" />
            <span>Urgency Board</span>
          </NavLink>

          <NavLink
            to="/analytics"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-full font-semibold text-xs transition ${
                isActive
                  ? 'bg-[#7FE3B5]/40 text-[#0d4a30]'
                  : 'text-neutral-600 hover:bg-neutral-200/50'
              }`
            }
          >
            <TrendingUp className="w-4 h-4" />
            <span>Earnings Studio</span>
          </NavLink>
        </div>

        {/* Navigation: Growth & Tools */}
        <div className="space-y-1">
          <p className="text-[10px] font-bold tracking-wider text-neutral-400 uppercase px-3 mb-2">Growth & Tools</p>
          
          <NavLink
            to="/positioning"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-full font-semibold text-xs transition ${
                isActive
                  ? 'bg-[#7FE3B5]/40 text-[#0d4a30]'
                  : 'text-neutral-600 hover:bg-neutral-200/50'
              }`
            }
          >
            <Compass className="w-4 h-4" />
            <span>Positioning</span>
          </NavLink>

          <NavLink
            to="/settings"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-full font-semibold text-xs transition ${
                isActive
                  ? 'bg-[#7FE3B5]/40 text-[#0d4a30]'
                  : 'text-neutral-600 hover:bg-neutral-200/50'
              }`
            }
          >
            <Settings className="w-4 h-4" />
            <span>Profile & Settings</span>
          </NavLink>

          {user.plan !== 'pro' ? (
            <NavLink
              to="/upgrade"
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-full bg-[#D4C3FF]/50 text-[#3d1c82] font-semibold text-xs transition hover:bg-[#D4C3FF]/70 ${
                  isActive ? 'ring-2 ring-[#3d1c82]/30' : ''
                }`
              }
            >
              <Sparkles className="w-4 h-4" />
              <span>Upgrade to Pro</span>
            </NavLink>
          ) : (
            <div className="px-3 py-2 rounded-full bg-[#7FE3B5]/30 text-[#0d4a30] text-[11px] font-bold flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#0d4a30]"></span>
              PRO ACTIVE
            </div>
          )}
        </div>
      </div>

      {/* Bottom Actions */}
      <div className="space-y-2 pt-4 border-t border-neutral-200/60">
        <a
          href={`/@${username}`}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-2.5 px-3 py-2 text-neutral-600 hover:text-neutral-900 font-medium text-xs transition rounded-full hover:bg-neutral-100"
        >
          <ExternalLink className="w-4 h-4" />
          <span>Public collab page</span>
        </a>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-rose-500 hover:text-rose-600 font-medium text-xs transition rounded-full hover:bg-rose-50 text-left"
        >
          <LogOut className="w-4 h-4" />
          <span>Log out</span>
        </button>
      </div>
    </aside>
  );
};
