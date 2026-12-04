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
} from "lucide-react";
import { Brand } from "./Brand";
const groups = [
  {
    label: "WORKSPACE",
    links: [
      ["/dashboard", "Overview", LayoutGrid],
      ["/enquiries", "Deal inbox", Inbox],
      ["/heatmap", "Priority radar", Flame],
      ["/analytics", "Earnings & insights", ChartNoAxesCombined],
    ],
  },
  {
    label: "YOUR STUDIO",
    links: [
      ["/positioning", "Creator positioning", Compass],
      ["/settings", "Profile & settings", Settings2],
    ],
  },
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
        <div className="sidebar-brand">
          <Brand light />
          <button
            className="mobile-close"
            onClick={onClose}
            aria-label="Close navigation"
          >
            <X size={20} />
          </button>
        </div>
        <div className="workspace-switch">
          <span className="workspace-avatar">{(user.name || "C")[0]}</span>
          <div>
            <strong>{user.name || "My creator studio"}</strong>
            <small>Personal workspace</small>
          </div>
          <span className="workspace-plan">
            {user.plan === "pro" ? "PRO" : "FREE"}
          </span>
        </div>
        <nav aria-label="Workspace navigation">
          {groups.map((group) => (
            <div className="nav-group" key={group.label}>
              <p>{group.label}</p>
              {group.links.map(([to, label, Icon]) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `studio-nav-link ${isActive ? "active" : ""}`
                  }
                >
                  <Icon size={19} />
                  <span>{label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="studio-upgrade">
            <Sparkles size={21} />
            <h3>A little more possibility.</h3>
            <p>Give your creator business room to grow.</p>
            <NavLink to="/upgrade" onClick={onClose}>
              {user.plan === "pro"
                ? "Manage your plan"
                : "Explore DealInbox Pro"}
            </NavLink>
          </div>
          <a
            className="studio-nav-link"
            href={`/@${user.username}`}
            target="_blank"
            rel="noreferrer"
          >
            <ExternalLink size={18} /> Your collab page
          </a>
          <button
            className="studio-nav-link logout"
            onClick={async () => {
              await logout();
              navigate("/login");
            }}
          >
            <LogOut size={18} /> Sign out
          </button>
          <div className="sidebar-footnote">
            A better home for your brand deals.
          </div>
        </div>
      </aside>
    </>
  );
};
