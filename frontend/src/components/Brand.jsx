import { Link } from "react-router-dom";
import { Layers2 } from "lucide-react";
export const Brand = ({ light = false }) => (
  <Link
    to="/"
    className={`brand ${light ? "brand-light" : ""}`}
    aria-label="DealInbox home"
  >
    <span className="brand-mark">
      <Layers2 size={22} strokeWidth={2.3} />
    </span>
    <span>
      deal<span className="brand-second">inbox</span>
      <span className="brand-period">.</span>
    </span>
  </Link>
);
