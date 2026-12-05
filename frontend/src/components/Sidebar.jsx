import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  LayoutGrid,
  Inbox,
  Flame,
  ChartNoAxesCombined,
  Compass,
  Settings2,
  Sparkles,
  ExternalLink,
  LogOut,
  X,
  Layers2,
} from "lucide-react";
const links = [
  ["/dashboard", "Overview", LayoutGrid],
  ["/enquiries", "Deal inbox", Inbox],
  ["/heatmap", "Priority radar", Flame],
  ["/analytics", "Analytics", ChartNoAxesCombined],
  ["/positioning", "Positioning", Compass],
  ["/settings", "Settings", Settings2],
  ["/upgrade", "Membership", Sparkles],
];
export const Sidebar = ({ open, onClose }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  if (!user) return null;
  return (
    <>
      {open && (
        <button
          className="sidebar-backdrop"
          onClick={onClose}
          aria-label="Close navigation"
        />
      )}
      <aside className={`studio-sidebar ${open ? "is-open" : ""}`}>
        <NavLink
          to="/dashboard"
          className="rail-logo"
          aria-label="DealInbox overview"
        >
          <Layers2 size={23} />
        </NavLink>
        <button
          className="mobile-close icon-button"
          onClick={onClose}
          aria-label="Close navigation"
        >
          <X size={20} />
        </button>
        <nav aria-label="Workspace navigation">
          {links.map(([to, label, Icon]) => (
            <NavLink
              key={to}
              to={to}
              title={label}
              aria-label={label}
              onClick={onClose}
              className={({ isActive }) =>
                `studio-nav-link ${isActive ? "active" : ""}`
              }
            >
              <Icon size={19} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <a
            className="studio-nav-link"
            href={`/@${user.username}`}
            target="_blank"
            rel="noreferrer"
            title="Your public page"
            aria-label="Your public page"
          >
            <ExternalLink size={18} />
            <span>Public page</span>
          </a>
          <button
            className="studio-nav-link"
            title="Sign out"
            aria-label="Sign out"
            onClick={async () => {
              await logout();
              navigate("/login");
            }}
          >
            <LogOut size={18} />
            <span>Sign out</span>
          </button>
          <NavLink to="/settings" className="rail-avatar" title="Your profile">
            {(user.name || "C")[0]}
          </NavLink>
        </div>
      </aside>
    </>
  );
};
