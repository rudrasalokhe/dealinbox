import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Plus,
  ArrowUpRight,
  MoreHorizontal,
  Wallet,
  Inbox,
  TrendingUp,
  Target,
  Copy,
  Check,
  Link2,
  Settings2,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Sparkles,
  Clock,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { AiBriefAnalyzerModal } from "../components/AiBriefAnalyzerModal";
const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value || 0);
export const DashboardPage = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null),
    [error, setError] = useState(""),
    [analyzer, setAnalyzer] = useState(false),
    [copied, setCopied] = useState(false),
    [copyError, setCopyError] = useState("");
  const [month, setMonth] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  );
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/dashboard-data", {
      credentials: "include",
      signal: controller.signal,
    })
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then(setData)
      .catch(() => {
        if (!controller.signal.aborted)
          setError("We could not load your workspace. Please try again.");
      });
    return () => controller.abort();
  }, []);
  if (error)
    return (
      <div className="empty-state">
        <Inbox />
        <h2>Your workspace needs a refresh.</h2>
        <p>{error}</p>
        <button
          className="button button-primary"
          onClick={() => window.location.reload()}
        >
          Try again
        </button>
      </div>
    );
  if (!data)
    return (
      <div className="workspace-loading" role="status">
        <div className="spinner" />
        <p>Opening your workspace…</p>
      </div>
    );
  const stats = data.stats || {};
  const recent = data.recent || [];
  const stages = data.pipeline || [];
  const metrics = [
    [
      "Pipeline value",
      money(stats.total_val),
      Wallet,
      "Across active collaborations",
    ],
    [
      "New opportunities",
      stats.new_count || 0,
      Inbox,
      "Waiting for your first look",
    ],
    [
      "Win rate",
      `${stats.conversion || 0}%`,
      Target,
      "From conversation to collaboration",
    ],
    [
      "Average deal",
      money(stats.avg_value),
      TrendingUp,
      "Per accepted collaboration",
    ],
  ];
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const offset = (month.getDay() + 6) % 7;
  const today = new Date();
  const changeMonth = (step) =>
    setMonth(new Date(month.getFullYear(), month.getMonth() + step, 1));
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/@${user.username}`,
      );
      setCopied(true);
      setCopyError("");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyError("Copy the link below to share your page.");
    }
  };
  return (
    <div className="crm-overview">
      <div className="crm-heading">
        <div>
          <p className="crm-eyebrow">YOUR BUSINESS, BEAUTIFULLY CONNECTED</p>
          <h1>
            Creator
            <br />
            workspace<span>.</span>
          </h1>
        </div>
        <div className="crm-metrics">
          {metrics.map(([label, value, Icon, detail]) => (
            <article className="crm-metric" key={label}>
              <span className="crm-metric-icon">
                <Icon size={17} />
              </span>
              <div>
                <strong>{value}</strong>
                <h2>{label}</h2>
                <small>{detail}</small>
              </div>
            </article>
          ))}
        </div>
      </div>
      <div className="crm-grid">
        <div className="crm-main-column">
          <section className="crm-panel interactions">
            <div className="crm-panel-heading">
              <div>
                <p className="crm-eyebrow">MAKE YOUR NEXT MOVE</p>
                <h2>Opportunity board</h2>
              </div>
              <div className="crm-panel-actions">
                <Link
                  className="crm-round"
                  to="/enquiries"
                  aria-label="View all opportunities"
                  title="View all opportunities"
                >
                  <MoreHorizontal size={18} />
                </Link>
                <button
                  className="crm-round"
                  onClick={() => setAnalyzer(true)}
                  aria-label="Analyze a new brief"
                  title="Analyze a new brief"
                >
                  <Plus size={18} />
                </button>
              </div>
            </div>
            {recent.length ? (
              <div className="crm-deals">
                {recent.map((deal, i) => (
                  <Link
                    className={`crm-deal crm-deal-${i % 6}`}
                    to={`/enquiries/${deal.id}`}
                    key={deal.id}
                  >
                    <div className="crm-deal-top">
                      <span>{deal.created_at_fmt || deal.platform}</span>
                      <span className="crm-deal-open">
                        <ArrowUpRight size={16} />
                      </span>
                    </div>
                    <span className="crm-deal-status">
                      {deal.status_label || deal.status}
                    </span>
                    <h3>{deal.brand_name || "Brand collaboration"}</h3>
                    <p>{deal.platform || "Brand partnership"}</p>
                    <div className="crm-deal-bottom">
                      <strong>{deal.budget || "Budget to discuss"}</strong>
                      <span className="crm-brand-initial">
                        {(deal.brand_name || "B").slice(0, 2)}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="empty-state compact">
                <Inbox size={30} />
                <h3>Room for your next big thing.</h3>
                <p>
                  Share your collaboration page to welcome your first brand
                  brief.
                </p>
                <button className="button button-primary" onClick={copyLink}>
                  Copy your collab link
                </button>
              </div>
            )}
            <div className="crm-board-footer">
              <span>{stats.total || 0} opportunities in your workspace</span>
              <Link to="/enquiries">
                Open deal inbox <ArrowUpRight size={14} />
              </Link>
            </div>
          </section>
          <div className="crm-bottom-grid">
            <section className="crm-panel">
              <div className="crm-panel-heading">
                <h2>Your schedule</h2>
                <CalendarDays size={18} />
              </div>
              <div className="crm-calendar-heading">
                <button
                  className="crm-round"
                  onClick={() => changeMonth(-1)}
                  aria-label="Previous month"
                >
                  <ChevronLeft size={15} />
                </button>
                <strong>
                  {month.toLocaleDateString("en", {
                    month: "long",
                    year: "numeric",
                  })}
                </strong>
                <button
                  className="crm-round"
                  onClick={() => changeMonth(1)}
                  aria-label="Next month"
                >
                  <ChevronRight size={15} />
                </button>
              </div>
              <div className="crm-calendar">
                {["M", "T", "W", "T", "F", "S", "S"].map((day, i) => (
                  <span className="calendar-weekday" key={"day" + i}>
                    {day}
                  </span>
                ))}
                {Array.from({ length: offset }, (_, i) => (
                  <span key={"blank" + i} />
                ))}
                {Array.from({ length: days }, (_, i) => {
                  const day = i + 1;
                  const current =
                    day === today.getDate() &&
                    month.getMonth() === today.getMonth() &&
                    month.getFullYear() === today.getFullYear();
                  return (
                    <span
                      className={`calendar-day ${current ? "is-today" : ""}`}
                      key={day}
                      aria-current={current ? "date" : undefined}
                    >
                      {day}
                    </span>
                  );
                })}
              </div>
              <div className="crm-reminders">
                {data.pending_tasks?.length ? (
                  data.pending_tasks.map((task) => (
                    <Link to={`/enquiries/${task.id}`} key={task.id}>
                      <span className="reminder-dot" />
                      <div>
                        <strong>{task.brand_name}</strong>
                        <small>{task.reminder_due_fmt}</small>
                      </div>
                      <ArrowUpRight size={14} />
                    </Link>
                  ))
                ) : (
                  <p>
                    <Clock size={14} /> No upcoming reminders. A little
                    breathing room.
                  </p>
                )}
              </div>
            </section>
            <section className="crm-panel">
              <div className="crm-panel-heading">
                <h2>Deal funnel</h2>
                <Link
                  className="crm-round"
                  to="/analytics"
                  aria-label="View analytics"
                >
                  <ArrowUpRight size={17} />
                </Link>
              </div>
              <div className="crm-funnel-total">
                <strong>{money(stats.total_val)}</strong>
                <span>Total pipeline value</span>
              </div>
              <div className="crm-funnel">
                {stages.map((stage, i) => (
                  <Link
                    to={`/enquiries?status=${encodeURIComponent(stage.key)}`}
                    key={stage.key}
                    style={{ "--stage-width": `${100 - i * 7}%` }}
                  >
                    <span>
                      <i style={{ background: stage.color || "#98a69c" }} />
                      {stage.label}
                    </span>
                    <strong>{stage.count}</strong>
                  </Link>
                ))}
              </div>
            </section>
          </div>
          <section className="crm-panel crm-activity">
            <div className="crm-panel-heading">
              <h2>A little momentum, every day</h2>
              <span className="crm-eyebrow">RECENT ACTIVITY</span>
            </div>
            {data.activity?.length ? (
              data.activity.slice(0, 4).map((item, i) => (
                <div className="crm-activity-row" key={i}>
                  <span className="crm-round">
                    <Clock size={15} />
                  </span>
                  <p>
                    {item.action}
                    <small>{item.created_at_fmt}</small>
                  </p>
                </div>
              ))
            ) : (
              <p className="crm-muted">
                Your collaboration activity will appear here.
              </p>
            )}
          </section>
        </div>
        <aside className="crm-profile-column">
          <section className="crm-panel crm-profile">
            <div className="crm-profile-top">
              <span className="crm-round">
                <Sparkles size={15} />
              </span>
              <Link
                className="crm-round"
                to="/settings"
                aria-label="Edit your profile"
              >
                <Settings2 size={15} />
              </Link>
            </div>
            <div className="crm-portrait">
              {user.avatar_url ? (
                <img src={user.avatar_url} alt={user.name} />
              ) : (
                <span>
                  {(user.name || "C")
                    .split(" ")
                    .map((s) => s[0])
                    .slice(0, 2)
                    .join("")}
                </span>
              )}
            </div>
            <h2>{user.name || "Your creator studio"}</h2>
            <p>
              {user.niche || "Independent creator"} ·{" "}
              {user.platform || "Brand collaborations"}
            </p>
            <span className="crm-plan">
              {user.plan === "pro" ? "PRO CREATOR" : "CREATOR WORKSPACE"}
            </span>
            <div className="crm-profile-buttons">
              <button
                className="crm-round"
                onClick={copyLink}
                aria-label="Copy collaboration link"
              >
                {copied ? <Check size={15} /> : <Link2 size={15} />}
              </button>
              <Link
                to="/settings"
                className="crm-round"
                aria-label="Profile settings"
              >
                <Settings2 size={15} />
              </Link>
              <a
                className="crm-round"
                href={`/@${user.username}`}
                target="_blank"
                rel="noreferrer"
                aria-label="Open collaboration page"
              >
                <ArrowUpRight size={16} />
              </a>
            </div>
            <p role="status" className="crm-copy-status">
              {copied ? "Collaboration link copied" : copyError}
            </p>
          </section>
          <section className="crm-panel crm-details">
            <div className="crm-panel-heading">
              <h2>Creator information</h2>
              <Link
                className="crm-round"
                to="/settings"
                aria-label="Edit creator information"
              >
                <Settings2 size={15} />
              </Link>
            </div>
            {[
              ["Creator", user.name],
              ["Username", `@${user.username}`],
              ["Email", user.collab_email || user.email],
              ["Platform", user.platform || "Add in settings"],
              ["Niche", user.niche || "Add in settings"],
            ].map(([label, value]) => (
              <div className="crm-detail" key={label}>
                <span>{label}</span>
                <p>{value || "Add in settings"}</p>
              </div>
            ))}
            <div className="crm-detail">
              <span>Profile completion</span>
              <div className="crm-completion">
                <i
                  style={{
                    width: `${Math.min(100, Math.max(0, stats.profile_completion_pct || 0))}%`,
                  }}
                />
              </div>
              <small>{stats.profile_completion_pct || 0}% complete</small>
            </div>
          </section>
          <section className="crm-panel crm-share">
            <span className="crm-eyebrow">ONE LINK. EVERY OPPORTUNITY.</span>
            <h2>
              Your next deal
              <br />
              starts here.
            </h2>
            <p>A dedicated space for brands to send their best ideas.</p>
            <div className="crm-share-url">
              {window.location.host}/@{user.username}
            </div>
            <button className="button button-primary" onClick={copyLink}>
              {copied ? <Check size={15} /> : <Copy size={15} />}{" "}
              {copied ? "Copied!" : "Share your page"}
            </button>
          </section>
          <section className="crm-panel crm-checklist">
            <div className="crm-panel-heading">
              <h2>Make it yours</h2>
              <Sparkles size={16} />
            </div>
            {(data.checklist || []).map((item) => (
              <Link to={item.link} key={item.title}>
                <span className={`crm-check ${item.done ? "done" : ""}`}>
                  {item.done && <Check size={12} />}
                </span>
                {item.title}
              </Link>
            ))}
          </section>
        </aside>
      </div>
      <AiBriefAnalyzerModal
        isOpen={analyzer}
        onClose={() => setAnalyzer(false)}
      />
    </div>
  );
};
