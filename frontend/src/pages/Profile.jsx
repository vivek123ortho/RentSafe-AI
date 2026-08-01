import { motion } from "framer-motion";
import { FiMail, FiPhone, FiShield, FiCalendar } from "react-icons/fi";
import { useAuth } from "../context/AuthContext";

const Profile = () => {
  const { user } = useAuth();

  if (!user) return null; // ProtectedRoute handles the redirect before this ever renders

  const initials = user.name
    ?.split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen p-6 max-w-2xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-8">
        <div className="flex items-center gap-4 mb-6">
          {user.avatar ? (
            <img src={user.avatar} alt={user.name} className="w-16 h-16 rounded-full object-cover" />
          ) : (
            <div className="w-16 h-16 rounded-full bg-primary-500 text-white flex items-center justify-center text-xl font-bold">
              {initials}
            </div>
          )}
          <div>
            <h1 className="text-xl font-bold">{user.name}</h1>
            <span className="inline-block text-xs px-2 py-0.5 rounded-full bg-primary-50 dark:bg-primary-500/10 text-primary-600 dark:text-primary-400 capitalize mt-1">
              {user.role}
            </span>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-white/40 dark:bg-black/20">
            <FiMail className="text-primary-500 flex-shrink-0" />
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400">Email</p>
              <p className="text-sm font-medium">{user.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 rounded-xl bg-white/40 dark:bg-black/20">
            <FiPhone className="text-primary-500 flex-shrink-0" />
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400">Phone</p>
              <p className="text-sm font-medium">{user.phone || "Not added yet"}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 rounded-xl bg-white/40 dark:bg-black/20">
            <FiShield className="text-primary-500 flex-shrink-0" />
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400">Email verification</p>
              <p className="text-sm font-medium">{user.isEmailVerified ? "Verified ✅" : "Not verified"}</p>
            </div>
          </div>

          {user.createdAt && (
            <div className="flex items-center gap-3 p-3 rounded-xl bg-white/40 dark:bg-black/20">
              <FiCalendar className="text-primary-500 flex-shrink-0" />
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Member since</p>
                <p className="text-sm font-medium">
                  {new Date(user.createdAt).toLocaleDateString("en-IN", { year: "numeric", month: "long" })}
                </p>
              </div>
            </div>
          )}
        </div>

        <p className="text-xs text-gray-400 mt-6 text-center">
          Profile editing (phone, avatar, password change) arrives in a later phase
        </p>
      </motion.div>
    </div>
  );
};

export default Profile;
