import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import {
  FiBarChart2, FiUsers, FiHome, FiStar, FiFlag, FiCheckCircle, FiXCircle,
} from "react-icons/fi";
import { MdVerified } from "react-icons/md";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { Bar } from "react-chartjs-2";
import { analyticsService } from "../services/analyticsService";
import { adminService } from "../services/adminService";
import DashboardTabs from "../components/DashboardTabs";

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const StatCard = ({ icon: Icon, label, value }) => (
  <div className="glass-card p-4 text-center card-hover">
    <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center mx-auto mb-2.5">
      <Icon className="text-white" size={16} />
    </div>
    <p className="text-2xl font-bold">{value}</p>
    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{label}</p>
  </div>
);

const AdminDashboard = () => {
  const [tab, setTab] = useState("analytics");
  const [analytics, setAnalytics] = useState(null);
  const [users, setUsers] = useState([]);
  const [properties, setProperties] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const tabs = [
    { key: "analytics", label: "Analytics", icon: FiBarChart2 },
    { key: "users", label: "Users", icon: FiUsers },
    { key: "properties", label: "Properties", icon: FiHome },
    { key: "reviews", label: "Reviews", icon: FiStar },
  ];

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [analyticsRes, usersRes, propertiesRes, reviewsRes] = await Promise.all([
        analyticsService.getAdminAnalytics(),
        adminService.getUsers({ limit: 10 }),
        adminService.getProperties({ limit: 10 }),
        adminService.getReviews({ limit: 10 }),
      ]);
      setAnalytics(analyticsRes);
      setUsers(usersRes.users);
      setProperties(propertiesRes.properties);
      setReviews(reviewsRes.reviews);
    } catch (err) {
      toast.error(!err.response ? "Network error — check your connection" : "Failed to load admin data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const handleToggleUserStatus = async (user) => {
    try {
      await adminService.updateUserStatus(user._id, !user.isActive);
      toast.success(`User ${!user.isActive ? "activated" : "deactivated"}`);
      setUsers((prev) => prev.map((u) => (u._id === user._id ? { ...u, isActive: !u.isActive } : u)));
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update user");
    }
  };

  const handleToggleVerify = async (property) => {
    try {
      const res = await adminService.toggleVerifyProperty(property._id);
      toast.success(res.message);
      setProperties((prev) =>
        prev.map((p) => (p._id === property._id ? { ...p, isVerified: res.property.isVerified } : p))
      );
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update property");
    }
  };

  const handleDeleteReview = async (id) => {
    try {
      await adminService.deleteReview(id);
      toast.success("Review removed");
      setReviews((prev) => prev.filter((r) => r._id !== id));
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to remove review");
    }
  };

  const handleUnhideReview = async (id) => {
    try {
      const res = await adminService.unhideReview(id);
      toast.success("Review restored");
      setReviews((prev) => prev.map((r) => (r._id === id ? res.review : r)));
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to restore review");
    }
  };

  if (loading) {
    return (
      <div className="space-y-3">
        <div className="skeleton h-20 w-full" />
        <div className="skeleton h-20 w-full" />
      </div>
    );
  }

  const monthlyListingsChart = analytics && {
    labels: analytics.monthlyListings.map((m) => m.label),
    datasets: [{ label: "New Listings", data: analytics.monthlyListings.map((m) => m.count), backgroundColor: "#3366ff", borderRadius: 6 }],
  };

  const popularCitiesChart = analytics && {
    labels: analytics.popularCities.map((c) => c.city),
    datasets: [{ label: "Listings", data: analytics.popularCities.map((c) => c.count), backgroundColor: "#10b981", borderRadius: 6 }],
  };

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <DashboardTabs tabs={tabs} active={tab} onChange={setTab} />

      {tab === "analytics" && analytics && (
        <div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
            <StatCard icon={FiUsers} label="Total Users" value={analytics.summary.totalUsers} />
            <StatCard icon={FiHome} label="Properties" value={analytics.summary.totalProperties} />
            <StatCard icon={FiCheckCircle} label="Active Listings" value={analytics.summary.activeProperties} />
            <StatCard icon={FiFlag} label="High-Risk Scam Checks" value={analytics.summary.highRiskScamChecks} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="glass-card p-5">
              <h3 className="font-semibold mb-4">Monthly Listings (last 6 months)</h3>
              <div style={{ height: 220 }}>
                <Bar
                  data={monthlyListingsChart}
                  options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }}
                />
              </div>
            </div>
            <div className="glass-card p-5">
              <h3 className="font-semibold mb-4">Popular Cities</h3>
              <div style={{ height: 220 }}>
                <Bar
                  data={popularCitiesChart}
                  options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }}
                />
              </div>
            </div>
          </div>

          {analytics.avgRentByCity.length > 0 && (
            <div className="glass-card p-5 mt-6">
              <h3 className="font-semibold mb-3">Average Rent by City</h3>
              <div className="flex flex-wrap gap-3">
                {analytics.avgRentByCity.map((c) => (
                  <div key={c.city} className="px-4 py-2 rounded-xl bg-white/40 dark:bg-black/20 text-sm">
                    <span className="font-medium">{c.city}</span>: ₹{c.avgRent.toLocaleString()}/mo
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === "users" && (
        <div className="glass-card p-5 overflow-x-auto">
          <table className="table-premium">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id}>
                  <td className="font-medium">{u.name}</td>
                  <td className="truncate max-w-[180px] text-gray-500 dark:text-gray-400">{u.email}</td>
                  <td className="capitalize">{u.role}</td>
                  <td>
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${u.isActive ? "bg-accent-100 text-accent-700 dark:bg-accent-500/10 dark:text-accent-400" : "bg-red-100 text-red-700 dark:bg-red-500/10 dark:text-red-400"}`}>
                      {u.isActive ? "Active" : "Deactivated"}
                    </span>
                  </td>
                  <td>
                    <button
                      onClick={() => handleToggleUserStatus(u)}
                      className="btn-outline !text-xs !py-1 !px-3"
                    >
                      {u.isActive ? "Deactivate" : "Activate"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "properties" && (
        <div className="glass-card p-5 overflow-x-auto">
          <table className="table-premium">
            <thead>
              <tr>
                <th>Title</th>
                <th>Owner</th>
                <th>Status</th>
                <th>Verification</th>
              </tr>
            </thead>
            <tbody>
              {properties.map((p) => (
                <tr key={p._id}>
                  <td className="truncate max-w-[200px] font-medium">{p.title}</td>
                  <td className="text-gray-500 dark:text-gray-400">{p.owner?.name}</td>
                  <td>
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${p.isActive ? "bg-accent-100 text-accent-700 dark:bg-accent-500/10 dark:text-accent-400" : "bg-gray-100 text-gray-500 dark:bg-gray-500/10"}`}>
                      {p.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td>
                    <button
                      onClick={() => handleToggleVerify(p)}
                      className={`text-xs px-3 py-1.5 rounded-lg border flex items-center gap-1 font-medium transition-colors ${p.isVerified ? "border-accent-500 text-accent-600 bg-accent-50 dark:bg-accent-500/10" : "border-gray-300 dark:border-gray-700 hover:border-primary-400 hover:text-primary-500"}`}
                    >
                      <MdVerified size={13} /> {p.isVerified ? "Verified" : "Verify"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "reviews" && (
        <div className="space-y-3">
          {reviews.length === 0 ? (
            <div className="glass-card p-8 text-center text-sm text-gray-500 dark:text-gray-400">No reviews found.</div>
          ) : (
            reviews.map((r) => (
              <div key={r._id} className="glass-card p-4">
                <div className="flex items-start justify-between mb-1">
                  <div>
                    <p className="font-medium text-sm">{r.user?.name}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">on {r.property?.title}</p>
                  </div>
                  {r.reportCount > 0 && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-700 dark:bg-red-500/10 dark:text-red-400 flex items-center gap-1">
                      <FiFlag size={11} /> {r.reportCount} report{r.reportCount !== 1 ? "s" : ""}
                    </span>
                  )}
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-300 mb-2">{r.comment}</p>
                <div className="flex gap-2">
                  {r.isHidden ? (
                    <button
                      onClick={() => handleUnhideReview(r._id)}
                      className="text-xs px-3 py-1 rounded-lg border border-green-500 text-green-600 flex items-center gap-1"
                    >
                      <FiCheckCircle size={12} /> Restore
                    </button>
                  ) : (
                    <button
                      onClick={() => handleDeleteReview(r._id)}
                      className="text-xs px-3 py-1 rounded-lg border border-red-300 text-red-500 flex items-center gap-1"
                    >
                      <FiXCircle size={12} /> Remove
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </motion.div>
  );
};

export default AdminDashboard;
