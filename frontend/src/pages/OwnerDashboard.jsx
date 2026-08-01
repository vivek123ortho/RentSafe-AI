import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { FiCalendar, FiClock, FiMapPin, FiBarChart2, FiHome, FiEye, FiStar } from "react-icons/fi";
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
import { bookingService } from "../services/bookingService";
import { analyticsService } from "../services/analyticsService";
import DashboardTabs from "../components/DashboardTabs";

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const STATUS_STYLES = {
  pending: "bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
  confirmed: "bg-green-100 text-green-700 dark:bg-green-500/10 dark:text-green-400",
  cancelled: "bg-red-100 text-red-700 dark:bg-red-500/10 dark:text-red-400",
  completed: "bg-gray-100 text-gray-600 dark:bg-gray-500/10 dark:text-gray-400",
};

const StatCard = ({ icon: Icon, label, value }) => (
  <div className="glass-card p-4 text-center card-hover">
    <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center mx-auto mb-2.5">
      <Icon className="text-white" size={16} />
    </div>
    <p className="text-2xl font-bold">{value}</p>
    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{label}</p>
  </div>
);

const OwnerDashboard = () => {
  const [tab, setTab] = useState("bookings");
  const [bookings, setBookings] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  const tabs = [
    { key: "bookings", label: "Visit Requests", icon: FiCalendar },
    { key: "analytics", label: "Analytics", icon: FiBarChart2 },
  ];

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [bookingsRes, analyticsRes] = await Promise.all([
        bookingService.getOwnerBookings(),
        analyticsService.getOwnerAnalytics(),
      ]);
      setBookings(bookingsRes.bookings);
      setAnalytics(analyticsRes);
    } catch (err) {
      toast.error(!err.response ? "Network error — check your connection" : "Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const handleUpdateStatus = async (id, status) => {
    try {
      await bookingService.updateStatus(id, status);
      toast.success(`Booking ${status}`);
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update booking");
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

  const chartData = analytics && {
    labels: ["Pending", "Confirmed", "Cancelled", "Completed"],
    datasets: [
      {
        label: "Visit Requests",
        data: [
          analytics.summary.bookingsByStatus.pending,
          analytics.summary.bookingsByStatus.confirmed,
          analytics.summary.bookingsByStatus.cancelled,
          analytics.summary.bookingsByStatus.completed,
        ],
        backgroundColor: ["#f59e0b", "#10b981", "#ef4444", "#6b7280"],
        borderRadius: 6,
      },
    ],
  };

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <DashboardTabs tabs={tabs} active={tab} onChange={setTab} />

      {tab === "bookings" && (
        <div className="space-y-3">
          {bookings.length === 0 ? (
            <div className="glass-card p-8 text-center text-sm text-gray-500 dark:text-gray-400">
              No visit requests yet.
            </div>
          ) : (
            bookings.map((booking) => (
              <div
                key={booking._id}
                className="glass-card p-4 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-4"
              >
                <img
                  src={booking.property?.images?.[0]?.url || "https://placehold.co/100x100?text=No+Image"}
                  alt=""
                  className="w-16 h-16 rounded-lg object-cover flex-shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <Link to={`/properties/${booking.property?._id}`} className="font-medium hover:underline truncate block">
                    {booking.property?.title}
                  </Link>
                  <p className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                    <FiMapPin size={12} /> {booking.property?.area}, {booking.property?.city}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Requested by: {booking.student?.name}</p>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <span className="flex items-center gap-1 text-gray-500 dark:text-gray-400">
                    <FiCalendar size={13} /> {new Date(booking.visitDate).toLocaleDateString()}
                  </span>
                  <span className="flex items-center gap-1 text-gray-500 dark:text-gray-400">
                    <FiClock size={13} /> {booking.visitTime}
                  </span>
                </div>
                <span className={`text-xs font-medium px-2.5 py-1 rounded-full capitalize ${STATUS_STYLES[booking.status]}`}>
                  {booking.status}
                </span>
                {booking.status === "pending" && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleUpdateStatus(booking._id, "confirmed")}
                      className="text-xs px-3 py-1.5 rounded-lg bg-primary-500 text-white font-medium"
                    >
                      Confirm
                    </button>
                    <button
                      onClick={() => handleUpdateStatus(booking._id, "cancelled")}
                      className="text-xs px-3 py-1.5 rounded-lg border border-gray-300 dark:border-gray-700 font-medium"
                    >
                      Decline
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === "analytics" && analytics && (
        <div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-6">
            <StatCard icon={FiHome} label="Properties" value={analytics.summary.totalProperties} />
            <StatCard icon={FiEye} label="Total Views" value={analytics.summary.totalViews} />
            <StatCard icon={FiCalendar} label="Bookings" value={analytics.summary.totalBookings} />
            <StatCard icon={FiStar} label="Reviews" value={analytics.summary.totalReviews} />
            <StatCard icon={FiStar} label="Avg Rating" value={analytics.summary.averageRating || "—"} />
          </div>

          <div className="glass-card p-5 mb-6">
            <h3 className="font-semibold mb-4">Visit Requests by Status</h3>
            <div style={{ height: 240 }}>
              <Bar
                data={chartData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false } },
                  scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } },
                }}
              />
            </div>
          </div>

          <div className="glass-card p-5">
            <h3 className="font-semibold mb-4">Property Performance</h3>
            {analytics.perProperty.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-gray-400">No properties listed yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="table-premium">
                  <thead>
                    <tr>
                      <th>Property</th>
                      <th>Views</th>
                      <th>Bookings</th>
                      <th>Reviews</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.perProperty.map((p) => (
                      <tr key={p.propertyId}>
                        <td>
                          <Link to={`/properties/${p.propertyId}`} className="hover:underline hover:text-primary-500 truncate block max-w-[200px] font-medium">
                            {p.title}
                          </Link>
                        </td>
                        <td>{p.views}</td>
                        <td>{p.bookingCount}</td>
                        <td>{p.reviewCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
};

export default OwnerDashboard;
