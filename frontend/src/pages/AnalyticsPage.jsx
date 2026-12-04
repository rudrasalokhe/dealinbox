import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Wallet,
  Target,
  TrendingUp,
  Inbox,
  Download,
  ChartNoAxesCombined,
  Lightbulb,
} from "lucide-react";
const currency = (n) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n || 0);
export const AnalyticsPage = () => {
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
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
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, []);
  if (error)
    return (
      <div className="empty-state">
        <ChartNoAxesCombined />
        <h2>Your insights could not be loaded.</h2>
        <p>Refresh the page to try again.</p>
      </div>
    );
  if (!data)
    return (
      <div className="workspace-loading" role="status">
        <div className="spinner" />
        <p>Bringing your business into focus...</p>
      </div>
    );
  const stats = data.stats || {};
  const maxCount = Math.max(...(data.pipeline || []).map((s) => s.count), 1);
  const totalPlatforms = (data.top_platforms || []).reduce(
    (n, p) => n + p.count,
    0,
  );
  const metrics = [
    [
      "Total deal value",
      currency(stats.total_val),
      "Across your collaborations",
      Wallet,
      "blue",
    ],
    [
      "Conversion rate",
      `${stats.conversion || 0}%`,
      `${stats.accepted || 0} accepted collaborations`,
      Target,
      "green",
    ],
    [
      "Average deal value",
      currency(stats.avg_value),
      "Per accepted collaboration",
      TrendingUp,
      "purple",
    ],
    [
      "Total opportunities",
      stats.total || 0,
      "Every brief, in one place",
      Inbox,
      "amber",
    ],
  ];
  return (
    <div className="analytics-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">A CLEARER PICTURE OF YOUR PROGRESS</p>
          <h1>
            Earnings & insights<span className="heading-dot">.</span>
          </h1>
          <p>Get to know the business behind your creativity.</p>
        </div>
        <a href="/enquiries/export" className="button button-secondary">
          <Download size={16} /> Export your deals
        </a>
      </div>
      <section className="metric-grid" aria-label="Collaboration metrics">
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
      <div className="insights-grid">
        <section className="studio-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">FROM FIRST HELLO TO SIGNED DEAL</p>
              <h2>Your pipeline, in perspective</h2>
            </div>
            <span className="completion-badge">{stats.total || 0} total</span>
          </div>
          <div className="insight-bars">
            {(data.pipeline || []).map((stage, i) => (
              <div className="insight-bar-row" key={stage.key}>
                <div>
                  <span>{stage.label}</span>
                  <strong>{stage.count}</strong>
                </div>
                <div className="insight-track">
                  <span
                    className={`insight-fill fill-${i}`}
                    style={{ width: `${(stage.count / maxCount) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="chart-caption">
            Number of enquiries at each stage of your collaboration workflow.
          </p>
        </section>
        <section className="studio-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">WHERE OPPORTUNITIES FIND YOU</p>
              <h2>Your platform mix</h2>
            </div>
            <ChartNoAxesCombined size={20} />
          </div>
          <div className="platform-mix">
            {totalPlatforms ? (
              data.top_platforms.map((platform, i) => (
                <div className="platform-row" key={platform.name}>
                  <span className={`platform-initial avatar-${i}`}>
                    {platform.name[0]}
                  </span>
                  <div>
                    <strong>{platform.name}</strong>
                    <small>
                      {platform.count}{" "}
                      {platform.count === 1 ? "enquiry" : "enquiries"}
                    </small>
                  </div>
                  <span>
                    {Math.round((platform.count / totalPlatforms) * 100)}%
                  </span>
                </div>
              ))
            ) : (
              <div className="empty-state compact">
                <Inbox />
                <h3>Your audience opens doors.</h3>
                <p>Platform insights appear as brand briefs arrive.</p>
              </div>
            )}
          </div>
          <p className="chart-caption">
            Share of enquiries across your top platforms.
          </p>
        </section>
      </div>
      <section className="insight-callout">
        <span className="feature-icon blue">
          <Lightbulb size={23} />
        </span>
        <div>
          <span className="eyebrow">A LITTLE PERSPECTIVE</span>
          <h2>Keep your momentum.</h2>
          {(data.insights || []).map((text) => (
            <p key={text}>{text}</p>
          ))}
        </div>
        <Link to="/enquiries" className="button button-secondary">
          Review your inbox
        </Link>
      </section>
    </div>
  );
};
