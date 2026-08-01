import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { FiCalendar, FiClock, FiMapPin, FiHeart, FiSearch, FiAlertTriangle } from "react-icons/fi";
import { bookingService } from "../services/bookingService";
import { favoriteService } from "../services/favoriteService";
import { aiHistoryService } from "../services/aiHistoryService";
import { getRecentSearches, clearRecentSearches } from "../utils/recentSearches";
import PropertyCard from "../components/PropertyCard";
import DashboardTabs from "../components/DashboardTabs";

const STATUS_STYLES = {
  pending: "bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
  confirmed: "bg-green-100 text-green-700 dark:bg-green-500/10 dark:text-green-400",
  cancelled: "bg-red-100 text-red-700 dark:bg-red-500/10 dark:text-red-400",
  completed: "bg-gray-100 text-gray-600 dark:bg-gray-500/10 dark:text-gray-400",
};

const BookingRow = ({ booking, onCancel }) => (
  <div className="glass-card p-4 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-4">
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
      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Owner: {booking.owner?.name}</p>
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
    {["pending", "confirmed"].includes(booking.status) && (
      <button
        onClick={() => onCancel(booking._id)}
        className="text-xs px-3 py-1.5 rounded-lg border border-red-300 text-red-500 font-medium"
      >
        Cancel
      </button>
    )}
  </div>
);

const StudentDashboard = () => {
  const [tab, setTab] = useState("bookings");
  const [bookings, setBookings] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [recentSearches, setRecentSearches] = useState(getRecentSearches());
  const [loading, setLoading] = useState(true);

  const tabs = [
    { key: "bookings", label: "My Bookings", icon: FiCalendar },
    { key: "saved", label: "Saved Properties", icon: FiHeart },
    { key: "searches", label: "Recent Searches", icon: FiSearch },
    { key: "alerts", label: "Fraud Alerts", icon: FiAlertTriangle },
  ];

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [bookingsRes, favoritesRes, alertsRes] = await Promise.all([
          bookingService.getMyBookings(),
          favoriteService.getAll(),
          aiHistoryService.getMyScamAlerts(),
        ]);
        setBookings(bookingsRes.bookings);
        setFavorites(favoritesRes.favorites);
        setAlerts(alertsRes.alerts);
      } catch (err) {
        toast.error(!err.response ? "Network error — check your connection" : "Failed to load dashboard data");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleCancel = async (id) => {
    try {
      await bookingService.cancel(id);
      toast.success("Booking cancelled");
      const res = await bookingService.getMyBookings();
      setBookings(res.bookings);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to cancel booking");
    }
  };

  const handleClearSearches = () => {
    clearRecentSearches();
    setRecentSearches([]);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <DashboardTabs tabs={tabs} active={tab} onChange={setTab} />

      {loading ? (
        <div className="space-y-3">
          <div className="skeleton h-20 w-full" />
          <div className="skeleton h-20 w-full" />
        </div>
      ) : (
        <>
          {tab === "bookings" && (
            <div className="space-y-3">
              {bookings.length === 0 ? (
                <div className="glass-card p-8 text-center text-sm text-gray-500 dark:text-gray-400">
                  You haven't booked any visits yet.{" "}
                  <Link to="/properties" className="text-primary-500 hover:underline">
                    Browse properties
                  </Link>{" "}
                  to schedule one!
                </div>
              ) : (
                bookings.map((b) => <BookingRow key={b._id} booking={b} onCancel={handleCancel} />)
              )}
            </div>
          )}

          {tab === "saved" && (
            <div>
              {favorites.length === 0 ? (
                <div className="glass-card p-8 text-center text-sm text-gray-500 dark:text-gray-400">
                  No saved properties yet. Tap the heart icon on any listing to save it here.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {favorites.map((property) => (
                    <PropertyCard key={property._id} property={property} />
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "searches" && (
            <div className="glass-card p-5">
              {recentSearches.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-6">
                  No recent searches yet.
                </p>
              ) : (
                <>
                  <div className="flex flex-wrap gap-2 mb-4">
                    {recentSearches.map((q, i) => (
                      <Link
                        key={i}
                        to={`/properties?search=${encodeURIComponent(q)}`}
                        className="text-sm px-3 py-1.5 rounded-full bg-primary-50 dark:bg-primary-500/10 text-primary-600 dark:text-primary-400 hover:bg-primary-100 dark:hover:bg-primary-500/20 transition"
                      >
                        {q}
                      </Link>
                    ))}
                  </div>
                  <button onClick={handleClearSearches} className="text-xs text-gray-400 hover:text-red-500">
                    Clear history
                  </button>
                </>
              )}
            </div>
          )}

          {tab === "alerts" && (
            <div className="space-y-3">
              {alerts.length === 0 ? (
                <div className="glass-card p-8 text-center text-sm text-gray-500 dark:text-gray-400">
                  No fraud alerts — properties you've run AI Scam Analysis on with a Medium or High
                  risk score will show up here.
                </div>
              ) : (
                alerts.map((alert) => (
                  <div key={alert._id} className="glass-card p-4 flex items-start gap-3">
                    <FiAlertTriangle
                      className={alert.output?.riskLevel === "High" ? "text-red-500" : "text-amber-500"}
                      size={20}
                    />
                    <div className="flex-1 min-w-0">
                      <Link
                        to={`/properties/${alert.property?._id}`}
                        className="font-medium hover:underline truncate block"
                      >
                        {alert.property?.title || "Property"}
                      </Link>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {alert.property?.area}, {alert.property?.city} · Risk:{" "}
                        <span className="font-medium">{alert.output?.riskLevel}</span> (
                        {alert.output?.scamProbability}%)
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </>
      )}
    </motion.div>
  );
};

export default StudentDashboard;
