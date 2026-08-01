import { useForm } from "react-hook-form";
import { useNavigate, useParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { useState } from "react";
import { authService } from "../services/authService";

const ResetPassword = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const { register, handleSubmit, watch, formState: { errors } } = useForm();
  const [loading, setLoading] = useState(false);
  const password = watch("password");

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      await authService.resetPassword(token, data.password);
      toast.success("Password reset! Please log in.");
      navigate("/login");
    } catch (err) {
      toast.error(!err.response ? "Network error — check your connection and try again" : err.response?.data?.message || "Reset link invalid or expired");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-hero-glow">
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
        className="glass-card p-8 sm:p-10 w-full max-w-md shadow-premium"
      >
        <Link to="/" className="flex items-center gap-2 justify-center mb-6 group">
          <img src="/icon.svg" alt="RentSafe AI" className="w-10 h-10 transition-transform duration-300 group-hover:scale-110" />
        </Link>
        <h1 className="text-2xl sm:text-3xl font-bold mb-1.5 text-center">Set a new password</h1>
        <p className="text-gray-500 dark:text-gray-400 mb-7 text-sm text-center">
          Choose a strong password you haven't used before
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <input
              type="password"
              placeholder="New password"
              className="input-field"
              {...register("password", {
                required: "Password is required",
                minLength: { value: 8, message: "Must be at least 8 characters" },
              })}
            />
            {errors.password && (
              <p className="text-red-500 text-xs mt-1.5">{errors.password.message}</p>
            )}
          </div>

          <div>
            <input
              type="password"
              placeholder="Confirm new password"
              className="input-field"
              {...register("confirmPassword", {
                validate: (value) => value === password || "Passwords do not match",
              })}
            />
            {errors.confirmPassword && (
              <p className="text-red-500 text-xs mt-1.5">{errors.confirmPassword.message}</p>
            )}
          </div>

          <button type="submit" disabled={loading} className="btn-brand w-full active:scale-[0.98]">
            {loading ? "Resetting..." : "Reset Password"}
          </button>
        </form>

        <p className="text-center text-sm mt-6 text-gray-500 dark:text-gray-400">
          <Link to="/login" className="text-primary-500 font-medium hover:underline">
            Back to login
          </Link>
        </p>
      </motion.div>
    </div>
  );
};

export default ResetPassword;
