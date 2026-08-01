import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import StudentDashboard from "./StudentDashboard";
import OwnerDashboard from "./OwnerDashboard";
import AdminDashboard from "./AdminDashboard";

/**
 * Thin role router — keeps a shared welcome header/logout consistent across
 * roles, and renders the appropriate full dashboard below it. This keeps
 * the existing "/dashboard" route and ProtectedRoute wiring in App.jsx
 * completely unchanged.
 */
const Dashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    toast.success("Logged out");
    navigate("/login");
  };

  const renderRoleDashboard = () => {
    if (user?.role === "admin") return <AdminDashboard />;
    if (user?.role === "owner") return <OwnerDashboard />;
    return <StudentDashboard />;
  };

  return (
    <div className="min-h-screen p-4 sm:p-6 max-w-6xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <div className="glass-card p-6 mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold">Welcome, {user?.name} 👋</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {user?.email} · <span className="capitalize">{user?.role}</span>
            </p>
          </div>
          <button onClick={handleLogout} className="btn-gradient !py-2 !px-4 text-sm self-start sm:self-auto">
            Log Out
          </button>
        </div>

        {renderRoleDashboard()}
      </motion.div>
    </div>
  );
};

export default Dashboard;
