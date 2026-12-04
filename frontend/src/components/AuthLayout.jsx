import { ShieldCheck } from "lucide-react";
import { Brand } from "./Brand";
export const AuthLayout = ({ children }) => (
  <div className="auth-layout">
    <aside className="auth-story">
      <Brand light />
      <div className="auth-story-body">
        <span className="eyebrow">A HOME FOR YOUR NEXT CHAPTER</span>
        <h1>
          Make great work.
          <br />
          <span>
            Build a business
            <br />
            that feels like you.
          </span>
        </h1>
        <p>
          Bring your brand collaborations into a calmer, clearer workspace. A
          little less admin. A lot more possibility.
        </p>
        <div className="auth-proof">
          <ShieldCheck size={26} />
          <strong>Your creativity. Your terms.</strong>
          <p>
            From the first brand brief to the final deliverable, keep your
            opportunities in perspective and your business in flow.
          </p>
        </div>
      </div>
      <p className="auth-story-footer">
        For the business behind your creativity.
      </p>
    </aside>
    <main className="auth-form-area">
      <div className="auth-mobile-brand">
        <Brand />
      </div>
      {children}
      <p className="auth-legal">Your creator studio. Thoughtfully organized.</p>
    </main>
  </div>
);
