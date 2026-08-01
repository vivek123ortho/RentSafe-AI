import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { FiMail, FiShield, FiInstagram, FiLinkedin, FiGithub, FiSend } from "react-icons/fi";

const FOOTER_LINKS = {
  Product: [
    { label: "Browse Properties", to: "/properties" },
    { label: "Area Guide", to: "/area-guide" },
    { label: "List a Property", to: "/properties/new" },
    { label: "AI Features", to: "/#ai-features" },
  ],
  Company: [
    { label: "About", to: "/" },
    { label: "Sign Up", to: "/signup" },
    { label: "Log In", to: "/login" },
  ],
  Support: [
    { label: "FAQ", to: "/#faq" },
    { label: "Contact", to: "mailto:YOUR_EMAIL" },
  ],
  Trust: [
    { label: "AI Scam Detection", to: "/properties" },
    { label: "Verified Listings", to: "/properties" },
  ],
};

const SOCIAL_LINKS = [
  {
    icon: FiLinkedin,
    href: "https://www.linkedin.com/in/vivek-pundkar-871896333?utm_source=share_via&utm_content=profile&utm_medium=member_android",
    label: "LinkedIn",
  },
  {
    icon: FiGithub,
    href: "https://github.com/vivek123ortho",
    label: "GitHub",
  },
  {
    icon: FiInstagram,
    href: "https://www.instagram.com/vivekpundkar_20/",
    label: "Instagram",
  },
];

const Footer = () => {
  const [email, setEmail] = useState("");

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    toast.success("Thanks for subscribing! 🎉");
    setEmail("");
  };

  return (
    <footer className="mt-24 border-t border-gray-100 dark:border-gray-800 bg-white/40 dark:bg-black/10">
      <div className="section-container !py-16">
        {/* Newsletter */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.4 }}
          className="glass-card p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-5 mb-14 shadow-premium"
        >
          <div>
            <p className="font-semibold mb-1">Stay in the loop</p>
            <p className="text-sm text-ink-500 dark:text-gray-400">
              New listings, AI feature updates, and rental safety tips — no spam.
            </p>
          </div>
          <form onSubmit={handleSubscribe} className="flex gap-2 w-full sm:w-auto">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="input-field !w-full sm:!w-64"
            />
            <button type="submit" className="btn-brand !px-4 flex-shrink-0" aria-label="Subscribe">
              <FiSend size={16} />
            </button>
          </form>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 mb-10">
          <div className="col-span-2 md:col-span-1">
            <Link to="/" className="flex items-center gap-2 text-lg font-bold mb-3">
              <img src="/icon.svg" alt="" className="w-7 h-7" />
              RentSafe <span className="text-gradient-brand">AI</span>
            </Link>
            <p className="text-sm text-ink-500 dark:text-gray-400 flex items-center gap-1.5 mb-4">
              <FiShield size={14} className="text-ai-500" />
              Find Safe Rentals. Avoid Scams.
            </p>
            <div className="flex items-center gap-3">
              {SOCIAL_LINKS.map(({ icon: Icon, href, label }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-gray-400 hover:text-primary-500 hover:bg-primary-50 dark:hover:bg-primary-500/10 hover:scale-110 hover:shadow-md transition-all duration-200"
                >
                  <Icon size={14} />
                </a>
              ))}
            </div>
          </div>

          {Object.entries(FOOTER_LINKS).map(([heading, links]) => (
            <div key={heading}>
              <p className="text-sm font-semibold mb-3">{heading}</p>
              <ul className="space-y-2.5">
                {links.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.to}
                      className="text-sm text-ink-500 dark:text-gray-400 hover:text-primary-500 transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-gray-100 dark:border-gray-800">
          <p className="text-xs text-gray-400">
            © {new Date().getFullYear()} RentSafe AI. All rights reserved.
          </p>
          <a
            href="mailto:YOUR_EMAIL"
            className="text-xs text-gray-400 hover:text-primary-500 transition-colors flex items-center gap-1.5"
          >
            <FiMail size={13} /> YOUR_EMAIL
          </a>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
