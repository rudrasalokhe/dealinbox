import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Inbox,
  TrendingUp,
  Wallet,
  Target,
  Copy,
  Check,
  ExternalLink,
  Sparkles,
  Plus,
  Clock,
  ChevronRight,
  CircleCheck,
  Activity,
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
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [analyzer, setAnalyzer] = useState(false);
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
          setError(
            "Your workspace could not be loaded. Please refresh to try again.",
          );
      });
    return () => controller.abort();
  }, []);
  const collabUrl = `${window.location.origin}/@${user?.username}`;
  if (error)
    return (
      <div className="empty-state">
        <Inbox />
        <h2>Let’s try that again.</h2>
        <p>{error}</p>
        <button
          className="button button-primary"
          onClick={() => window.location.reload()}
        >
          Reload workspace
        </button>
      </div>
    );
  if (!data)
    return (
      <div className="workspace-loading" role="status">
        <div className="spinner" />
        <p>Getting your studio ready...</p>
      </div>
    );
  const stats = data.stats || {};
  const metrics = [
    [
      "Total deal value",
      money(stats.total_val),
      "Across your collaborations",
      Wallet,
      "blue",
    ],
    [
      "New opportunities",
      stats.new_count || 0,
      "Ready for your first look",
      Inbox,
      "green",
    ],
    [
      "Win rate",
      `${stats.conversion || 0}%`,
      `${stats.accepted || 0} collaborations accepted`,
      Target,
      "purple",
    ],
    [
      "Average deal value",
      money(stats.avg_value),
      "Value per accepted deal",
      TrendingUp,
      "amber",
    ],
  ];
  return (
    <div className="overview-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">YOUR CREATIVE BUSINESS, IN FLOW</p>
          <h1>
            Good to see you, {(user?.name || "Creator").split(" ")[0]}
            <span className="heading-dot">.</span>
          </h1>
          <p>Here’s what?s happening in your creator studio today.</p>
        </div>
        <button
          className="button button-primary"
          onClick={() => setAnalyzer(true)}
        >
          <Plus size={17} /> Analyze a new brief
        </button>
      </div>
      <section className="welcome-banner">
        <div>
          <span className="banner-label">
            <Sparkles size={15} /> LESS ADMIN. MORE CREATING.
          </span>
          <h2>
            Your talent deserves
            <br />a better deal.
          </h2>
          <p>
            One place to turn brand conversations into your next big
            collaboration.
          </p>
          <Link to="/enquiries" className="button button-light">
            Open your deal inbox <Inbox size={16} />
          </Link>
        </div>
        <div className="banner-art" aria-hidden="true">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="floating-deal">
            <span className="deal-icon">
              <CircleCheck size={25} />
            </span>
            <div>
              <small>YOUR NEXT CHAPTER</small>
              <strong>Made for bigger things.</strong>
              <span>Creative work. Clear opportunities.</span>
            </div>
          </div>
          <div className="tiny-card">
            <Sparkles size={17} /> Your studio, supercharged
          </div>
        </div>
      </section>
      <section className="metric-grid" aria-label="Business overview">
        {metrics.map(([label, value, detail, Icon, color]) => (
          <article className="metric-card" key={label}>
            <div className="metric-top">
              <span>{label}</span>
              <span className={`metric-icon ${color}`}>
                <Icon size={19} />
              </span>
            </div>
            <strong>{value}</strong>
            <p>{detail}</p>
          </article>
        ))}
      </section>
      <div className="overview-columns">
        <div className="overview-primary">
          <section className="studio-panel">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">KEEP THINGS MOVING</span>
                <h2>Your deal pipeline</h2>
              </div>
              <Link to="/enquiries" className="text-link">
                View all deals <ChevronRight size={15} />
              </Link>
            </div>
            <div className="pipeline-grid">
              {(data.pipeline || []).map((stage, i) => (
                <Link
                  to="/enquiries"
                  className="pipeline-stage"
                  key={stage.key}
                >
                  <span className={`stage-dot stage-${i}`} />
                  <span>{stage.label}</span>
                  <strong>{stage.count}</strong>
                </Link>
              ))}
            </div>
          </section>
          <section className="studio-panel">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">THE LATEST IN YOUR INBOX</span>
                <h2>Recent opportunities</h2>
              </div>
              <Link to="/enquiries" className="text-link">
                View inbox <ChevronRight size={15} />
              </Link>
            </div>
            {data.recent?.length ? (
              <div className="deal-list">
                {data.recent.map((deal, i) => (
                  <Link
                    className="deal-row"
                    key={deal.id}
                    to={`/enquiries/${deal.id}`}
                  >
                    <span className={`brand-avatar avatar-${i % 4}`}>
                      {(deal.brand_name || "B")[0]}
                    </span>
                    <div className="deal-name">
                      <strong>
                        {deal.brand_name || "Brand collaboration"}
                      </strong>
                      <small>
                        {deal.platform} · {deal.created_at_fmt}
                      </small>
                    </div>
                    <span className="deal-budget">{deal.budget}</span>
                    <span className={`status-label status-${deal.status}`}>
                      {deal.status_label}
                    </span>
                    <ChevronRight size={17} />
                  </Link>
                ))}
              </div>
            ) : (
              <div className="empty-state compact">
                <Inbox size={32} />
                <h3>Your next opportunity starts here.</h3>
                <p>
                  Share your collab page so brands can send a brief straight to
                  your inbox.
                </p>
                <a
                  href={`/@${user.username}`}
                  className="button button-secondary"
                >
                  View your collab page
                </a>
              </div>
            )}
          </section>
          <section className="studio-panel">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">A LITTLE MOMENTUM, EVERY DAY</span>
                <h2>Studio activity</h2>
              </div>
              <Activity size={20} />
            </div>
            <div className="activity-list">
              {data.activity?.length ? (
                data.activity.slice(0, 4).map((item, i) => (
                  <div key={i}>
                    <span className="activity-mark">
                      <Clock size={15} />
                    </span>
                    <p>
                      <strong>{item.action}</strong>
                      <small>{item.created_at_fmt}</small>
                    </p>
                  </div>
                ))
              ) : (
                <p className="muted">
                  Your collaboration activity will appear here.
                </p>
              )}
            </div>
          </section>
        </div>
        <aside className="overview-secondary">
          <section className="collab-share-card">
            <span className="share-symbol">
              <ExternalLink size={21} />
            </span>
            <p className="eyebrow">ONE LINK. EVERY OPPORTUNITY.</p>
            <h2>Your door is open.</h2>
            <p>A dedicated home for brands that want to work with you.</p>
            <div className="share-url">
              {window.location.host}/@{user.username}
            </div>
            <button
              className="button button-primary"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(collabUrl);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                } catch {
                  setError(
                    "Could not copy the link. You can copy it from your profile settings.",
                  );
                }
              }}
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
              {copied ? "Link copied" : "Copy collab link"}
            </button>
            <a
              href={`/@${user.username}`}
              target="_blank"
              rel="noreferrer"
              className="text-link"
            >
              Preview your page <ExternalLink size={14} />
            </a>
          </section>
          <section className="studio-panel profile-checklist">
            <div className="panel-heading">
              <h2>Make it yours</h2>
              <span className="completion-badge">
                {stats.profile_completion_pct || 0}%
              </span>
            </div>
            <div className="completion-track">
              <span
                style={{ width: `${stats.profile_completion_pct || 0}%` }}
              />
            </div>
            <p className="muted">
              A complete profile makes a strong first impression.
            </p>
            {(data.checklist || []).map((item) => (
              <Link
                className={`checklist-item ${item.done ? "done" : ""}`}
                to={item.link}
                key={item.title}
              >
                <CircleCheck size={18} />
                <span>{item.title}</span>
                <ChevronRight size={15} />
              </Link>
            ))}
          </section>
          {!!data.pending_tasks?.length && (
            <section className="studio-panel">
              <div className="panel-heading">
                <h2>Coming up</h2>
                <Clock size={18} />
              </div>
              {data.pending_tasks.map((task) => (
                <Link
                  className="task-row"
                  to={`/enquiries/${task.id}`}
                  key={task.id}
                >
                  <strong>{task.brand_name}</strong>
                  <small>{task.reminder_due_fmt}</small>
                </Link>
              ))}
            </section>
          )}
        </aside>
      </div>
      <AiBriefAnalyzerModal
        isOpen={analyzer}
        onClose={() => setAnalyzer(false)}
      />
    </div>
  );
};
