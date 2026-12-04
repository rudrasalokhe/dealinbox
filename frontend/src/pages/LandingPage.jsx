import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Inbox,
  Sparkles,
  ShieldCheck,
  ChartNoAxesCombined,
  Layers2,
  Check,
  Play,
  Menu,
  X,
  Mail,
  CheckCircle2,
  Link2,
  FileCheck2,
  CircleCheck,
  ChevronDown,
  Film,
  Camera,
  Video,
} from "lucide-react";
import { Brand } from "../components/Brand";
import { useAuth } from "../context/AuthContext";
const features = [
  [
    Inbox,
    "An inbox with a purpose.",
    "Every brand brief, budget, and deliverable in one place. Give opportunities the attention they deserve.",
    "blue",
  ],
  [
    Sparkles,
    "Your unfair advantage.",
    "Turn messy briefs into clear deliverables, informed rates, and confident replies with your AI deal copilot.",
    "purple",
  ],
  [
    ShieldCheck,
    "Know what you’re signing.",
    "Spot risky usage rights and payment terms before they become problems. Create with more peace of mind.",
    "green",
  ],
  [
    ChartNoAxesCombined,
    "See the bigger picture.",
    "Understand your pipeline, track deal value, and make your next business move with a little more clarity.",
    "amber",
  ],
];
const faqs = [
  [
    "Who is DealInbox for?",
    "Independent creators, influencers, and UGC creators who want a calmer, more professional way to manage brand collaborations.",
  ],
  [
    "How does my collaboration page work?",
    "Create an account to get a personal /@username page. Add it to your bio, and brands can send a structured brief directly to your workspace.",
  ],
  [
    "Can I try it before signing up?",
    "Yes. Open the demo workspace to explore the deal inbox, creator profile, and tools using sample collaborations.",
  ],
  [
    "Does the AI send replies for me?",
    "You stay in control. Use AI to understand briefs and prepare responses, then review the details before sharing anything with a brand.",
  ],
];
export const LandingPage = () => {
  const [menu, setMenu] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState("");
  const { demoLogin } = useAuth();
  const navigate = useNavigate();
  const openDemo = async () => {
    setDemoLoading(true);
    setError("");
    try {
      const result = await demoLogin();
      if (result.success) navigate("/dashboard");
      else setError(result.error);
    } catch {
      setError("Could not open the demo. Please try again.");
    } finally {
      setDemoLoading(false);
    }
  };
  return (
    <div className="marketing-page">
      <header className="marketing-nav">
        <div className="marketing-container nav-inner">
          <Brand />
          <nav
            className={menu ? "marketing-links expanded" : "marketing-links"}
          >
            <a href="#features" onClick={() => setMenu(false)}>
              Why DealInbox
            </a>
            <a href="#how-it-works" onClick={() => setMenu(false)}>
              How it works
            </a>
            <a href="#pricing" onClick={() => setMenu(false)}>
              Pricing
            </a>
          </nav>
          <div className="marketing-nav-actions">
            <Link to="/login" className="nav-login">
              Log in
            </Link>
            <Link to="/signup" className="button button-primary">
              Start your studio
            </Link>
            <button
              className="mobile-menu icon-button"
              aria-label="Toggle navigation"
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <main>
        <section className="marketing-hero marketing-container">
          <div className="hero-copy">
            <div className="hero-kicker">
              <span>
                <Sparkles size={14} />
              </span>{" "}
              A LITTLE LESS CHAOS. A LOT MORE POSSIBILITY.
            </div>
            <h1>
              You make
              <br />
              great content.
              <br />
              <span>
                We’ll make room
                <br />
                for great deals.
              </span>
            </h1>
            <p>
              Meet your creator business’s new home. Bring brand opportunities,
              confident negotiations, and your next big collaboration into one
              clear workspace.
            </p>
            <div className="hero-actions">
              <Link to="/signup" className="button button-primary button-large">
                Create your free workspace
              </Link>
              <button
                className="button button-secondary button-large"
                onClick={openDemo}
                disabled={demoLoading}
              >
                <Play size={15} fill="currentColor" />
                {demoLoading ? "Opening studio..." : "Take a look inside"}
              </button>
            </div>
            {error && (
              <p role="alert" className="form-error">
                {error}
              </p>
            )}
            <div className="hero-reassurance">
              <span>
                <Check size={15} /> Free to get started
              </span>
              <span>
                <Check size={15} /> No credit card needed
              </span>
            </div>
          </div>
          <div
            className="hero-visual"
            aria-label="Illustration of the DealInbox workspace with example collaborations"
          >
            <div className="visual-grid" />
            <div className="hero-workspace">
              <div className="mini-topbar">
                <span className="mini-logo">
                  <Layers2 size={16} /> Your creator studio
                </span>
                <span className="mini-dots">•••</span>
              </div>
              <div className="mini-workspace-body">
                <div className="mini-sidebar">
                  <span className="mini-sidebar-active">
                    <Layers2 size={17} />
                  </span>
                  <Inbox size={17} />
                  <ChartNoAxesCombined size={17} />
                  <Sparkles size={17} />
                </div>
                <div className="mini-main">
                  <span className="eyebrow">MAKE SPACE FOR WHAT’S NEXT</span>
                  <h3>Big ideas. Better deals.</h3>
                  <div className="mini-metrics">
                    <div>
                      <small>Deal pipeline</small>
                      <strong>₹1,24,000</strong>
                      <span>All your opportunities, together.</span>
                    </div>
                    <div>
                      <small>New enquiries</small>
                      <strong>
                        08<span className="mini-increase">Ready to review</span>
                      </strong>
                      <span>Your next great fit is here.</span>
                    </div>
                  </div>
                  <div className="mini-section-heading">
                    Your opportunities <small>Example workspace</small>
                  </div>
                  {[
                    [
                      "N",
                      "Noise",
                      "Product launch · Instagram",
                      "₹35,000",
                      "Reviewing",
                    ],
                    [
                      "M",
                      "Mamaearth",
                      "Summer essentials · Reels",
                      "₹24,000",
                      "New brief",
                    ],
                    [
                      "B",
                      "boAt",
                      "Sound of summer · YouTube",
                      "₹65,000",
                      "Accepted",
                    ],
                  ].map(([initial, brand, desc, rate, state], i) => (
                    <div className="mini-deal" key={brand}>
                      <span className={`brand-avatar avatar-${i}`}>
                        {initial}
                      </span>
                      <div>
                        <strong>{brand}</strong>
                        <small>{desc}</small>
                      </div>
                      <span>{rate}</span>
                      <em className={`mini-status mini-status-${i}`}>
                        {state}
                      </em>
                    </div>
                  ))}
                  <div className="mini-insight">
                    <Sparkles size={17} />
                    <span>
                      A clearer brief. A more confident counter-offer.
                    </span>
                  </div>
                </div>
              </div>
            </div>
            <div className="hero-float float-brief">
              <span className="float-icon">
                <Mail size={21} />
              </span>
              <div>
                <strong>A new possibility just landed.</strong>
                <small>Brand brief received. All in one place.</small>
              </div>
            </div>
            <div className="hero-float float-confirmed">
              <span className="float-icon green">
                <CheckCircle2 size={22} />
              </span>
              <div>
                <strong>Good work. Great partnership.</strong>
                <small>Less back-and-forth. More moving forward.</small>
              </div>
            </div>
            <span className="visual-caption">
              Your work deserves a workspace like this.
            </span>
          </div>
        </section>
        <section className="creator-strip">
          <div className="marketing-container">
            <p>FOR THE BUSINESS BEHIND YOUR CREATIVITY</p>
            <div>
              <span>
                <Camera size={20} /> Content creators
              </span>
              <span>
                <Film size={20} /> UGC storytellers
              </span>
              <span>
                <Video size={20} /> Video makers
              </span>
              <span>
                <Sparkles size={20} /> Independent creatives
              </span>
            </div>
          </div>
        </section>
        <section
          className="marketing-section marketing-container"
          id="features"
        >
          <div className="section-intro">
            <span className="eyebrow">
              YOUR TALENT. YOUR BUSINESS. YOUR SPACE.
            </span>
            <h2>
              Less time in the weeds.
              <br />
              More time in your element.
            </h2>
            <p>
              A thoughtful set of tools for everything that happens between “we
              love your work” and “let’s do this.”
            </p>
          </div>
          <div className="feature-grid">
            {features.map(([Icon, title, body, color]) => (
              <article className="feature-card" key={title}>
                <span className={`feature-icon ${color}`}>
                  <Icon size={24} />
                </span>
                <h3>{title}</h3>
                <p>{body}</p>
              </article>
            ))}
          </div>
        </section>
        <section className="workflow-section" id="how-it-works">
          <div className="marketing-container workflow-layout">
            <div>
              <span className="eyebrow">
                FROM YOUR BIO TO YOUR NEXT BIG THING
              </span>
              <h2>
                One link.
                <br />A whole new workflow.
              </h2>
              <p>
                Give your collaborations a proper home, without adding another
                complicated process to your day.
              </p>
              <Link to="/signup" className="button button-primary button-large">
                Make yourself at home
              </Link>
            </div>
            <div className="workflow-steps">
              {[
                [
                  Link2,
                  "Put your best link forward.",
                  "Set up your creator profile and add your personal collab page to your bio.",
                ],
                [
                  Inbox,
                  "Let the right briefs come to you.",
                  "Brands share their budget, timeline, and deliverables through your dedicated page.",
                ],
                [
                  FileCheck2,
                  "Create a little more momentum.",
                  "Review the opportunity, refine your response, and move from conversation to collaboration.",
                ],
              ].map(([Icon, title, body]) => (
                <div className="workflow-step" key={title}>
                  <span>
                    <Icon size={22} />
                  </span>
                  <div>
                    <h3>{title}</h3>
                    <p>{body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
        <section className="marketing-section marketing-container" id="pricing">
          <div className="section-intro centered">
            <span className="eyebrow">ROOM TO START. ROOM TO GROW.</span>
            <h2>Your next chapter starts here.</h2>
            <p>
              Start with the essentials. Find more room for your business as it
              grows.
            </p>
          </div>
          <div className="pricing-grid">
            <article className="price-card">
              <span className="eyebrow">YOUR FIRST STEP</span>
              <h3>Creator</h3>
              <div className="price">
                Free<span>to get started</span>
              </div>
              <p>A calmer home for your brand conversations.</p>
              <ul>
                {[
                  "Your personal collab page",
                  "Structured brand enquiries",
                  "A clear deal pipeline",
                  "Your creator profile",
                ].map((text) => (
                  <li key={text}>
                    <Check size={18} />
                    {text}
                  </li>
                ))}
              </ul>
              <Link to="/signup" className="button button-secondary">
                Create a free workspace
              </Link>
            </article>
            <article className="price-card featured">
              <span className="price-tag">
                <Sparkles size={14} /> MORE ROOM TO GROW
              </span>
              <span className="eyebrow">YOUR NEXT LEVEL</span>
              <h3>DealInbox Pro</h3>
              <div className="price">
                ₹199<span>/ month</span>
              </div>
              <p>More possibilities for your creator business.</p>
              <ul>
                {[
                  "Everything in your creator workspace",
                  "AI negotiation and brief tools",
                  "Contract risk insights",
                  "Advanced deal intelligence",
                ].map((text) => (
                  <li key={text}>
                    <Check size={18} />
                    {text}
                  </li>
                ))}
              </ul>
              <Link to="/signup" className="button button-primary">
                Explore your possibilities
              </Link>
            </article>
          </div>
        </section>
        <section className="faq-section marketing-container">
          <div>
            <span className="eyebrow">A FEW THINGS YOU MIGHT BE WONDERING</span>
            <h2>
              Good questions.
              <br />
              Clear answers.
            </h2>
          </div>
          <div className="faq-list">
            {faqs.map(([q, a]) => (
              <details key={q}>
                <summary>
                  {q}
                  <ChevronDown size={18} />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
        <section className="final-cta marketing-container">
          <span className="eyebrow">
            MAKE SOMETHING GREAT. BUILD SOMETHING YOURS.
          </span>
          <h2>
            You bring the creativity.
            <br />
            Let’s make the business flow.
          </h2>
          <Link to="/signup" className="button button-light button-large">
            Start your creator studio
          </Link>
          <p>One workspace. A little more headspace.</p>
        </section>
      </main>
      <footer className="marketing-footer marketing-container">
        <Brand />
        <p>For the business behind your creativity.</p>
        <div>
          <Link to="/login">Log in</Link>
          <Link to="/signup">Get started</Link>
          <span>© {new Date().getFullYear()} DealInbox</span>
        </div>
      </footer>
    </div>
  );
};
