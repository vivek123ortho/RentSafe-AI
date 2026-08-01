import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { FiMenu, FiX, FiHome, FiSearch, FiPlusCircle, FiGrid, FiUser, FiLogOut, FiMap } from "react-icons/fi";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import NotificationBell from "./NotificationBell";

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Phase 8.6: shrink/tighten the navbar once the page has scrolled a bit —
  // purely visual (padding/top-offset), no behavioral change.
  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const isOwnerOrAdmin = user?.role === "owner" || user?.role === "admin";

  const navLinks = [
    { to: "/", label: "Home", icon: FiHome, show: true },
    { to: "/properties", label: "Browse Properties", icon: FiSearch, show: true },
    { to: "/area-guide", label: "Area Guide", icon: FiMap, show: true },
    { to: "/properties/new", label: "Add Property", icon: FiPlusCircle, show: isAuthenticated && isOwnerOrAdmin },
    { to: "/dashboard", label: "Dashboard", icon: FiGrid, show: isAuthenticated },
    { to: "/profile", label: "Profile", icon: FiUser, show: isAuthenticated },
  ].filter((link) => link.show);

  const handleLogout = async () => {
    try {
      await logout();
      toast.success("Logged out");
      setMobileOpen(false);
      navigate("/login");
    } catch {
      toast.error("Logout failed");
    }
  };

  const isActive = (path) => location.pathname === path;

  return (
    <div className={`sticky z-50 px-4 sm:px-6 transition-all duration-300 ${scrolled ? "top-2" : "top-4"}`}>
      <nav
        className={`glass-card max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-between transition-all duration-300 ${
          scrolled ? "py-2 shadow-premium" : "py-3"
        }`}
      >
        {/* Logo */}
        <Link
          to="/"
          className="flex items-center gap-2 text-xl font-bold flex-shrink-0 group"
          onClick={() => setMobileOpen(false)}
        >
          <img src="/icon.svg" alt="" className="w-7 h-7 transition-transform duration-300 group-hover:scale-110" />
          RentSafe <span className="text-gradient-brand">AI</span>
        </Link>

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-1">
          {navLinks.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} className="relative px-3 py-2 rounded-lg text-sm font-medium">
              {isActive(to) && (
                <motion.span
                  layoutId="nav-active-pill"
                  className="absolute inset-0 bg-primary-500 rounded-lg"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
              <span
                className={`relative z-10 flex items-center gap-1.5 transition-colors ${
                  isActive(to)
                    ? "text-white"
                    : "text-gray-600 dark:text-gray-300 hover:text-primary-500"
                }`}
              >
                <Icon size={15} /> {label}
              </span>
            </Link>
          ))}
        </div>

        {/* Desktop right side */}
        <div className="hidden md:flex items-center gap-2">
          {isAuthenticated ? (
            <>
              <NotificationBell />
              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium text-red-500 hover:bg-red-500/10 active:scale-95 transition-all"
              >
                <FiLogOut size={15} /> Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="px-4 py-2 rounded-lg text-sm font-medium text-primary-500 hover:bg-primary-500/10 transition">
                Log In
              </Link>
              <Link to="/signup" className="btn-brand !py-2.5 !px-5 text-sm">
                Sign Up
              </Link>
            </>
          )}
        </div>

        {/* Mobile hamburger */}
        <button
          className="md:hidden p-2 rounded-lg hover:bg-white/40 dark:hover:bg-black/20 active:scale-95 transition-all"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <FiX size={22} /> : <FiMenu size={22} />}
        </button>
      </nav>

      {/* Mobile dropdown menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="glass-card max-w-6xl mx-auto mt-2 p-3 md:hidden flex flex-col gap-1"
          >
            {navLinks.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium transition-all active:scale-[0.98] ${
                  isActive(to)
                    ? "bg-primary-500 text-white"
                    : "text-gray-600 dark:text-gray-300 hover:bg-white/40 dark:hover:bg-black/20"
                }`}
              >
                <Icon size={16} /> {label}
              </Link>
            ))}

            <div className="h-px bg-gray-200 dark:bg-gray-700 my-1" />

            {isAuthenticated ? (
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium text-red-500 hover:bg-red-500/10 transition text-left"
              >
                <FiLogOut size={16} /> Logout
              </button>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium text-primary-500 hover:bg-primary-500/10 transition"
                >
                  Log In
                </Link>
                <Link
                  to="/signup"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium bg-gradient-to-r from-primary-500 to-secondary-500 text-white"
                >
                  Sign Up
                </Link>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Navbar;
