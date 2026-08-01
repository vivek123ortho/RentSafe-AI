import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { useState } from "react";
import { FiMail, FiCheckCircle } from "react-icons/fi";
import { authService } from "../services/authService";

const ForgotPassword = () => {
  const { register, handleSubmit, formState: { errors } } = useForm();
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      await authService.forgotPassword(data.email);
      setSent(true);
    } catch (err) {
      toast.error(!err.response ? "Network error — check your connection and try again" : err.response?.data?.message || "Something went wrong");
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
        <h1 className="text-2xl sm:text-3xl font-bold mb-1.5 text-center">Reset your password</h1>
        <p className="text-gray-500 dark:text-gray-400 mb-7 text-sm text-center">
          Enter your email and we'll send you a reset link
        </p>

        {sent ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-6"
          >
            <FiCheckCircle className="mx-auto mb-3 text-accent-500" size={40} />
            <p className="text-sm text-gray-600 dark:text-gray-300">
              If an account with that email exists, a reset link has been sent. Check your inbox.
            </p>
          </motion.div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="relative">
              <FiMail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
              <input
                type="email"
                placeholder="Email address"
                className="input-field !pl-11"
                {...register("email", { required: "Email is required" })}
              />
              {errors.email && (
                <p className="text-red-500 text-xs mt-1.5">{errors.email.message}</p>
              )}
            </div>

            <button type="submit" disabled={loading} className="btn-brand w-full active:scale-[0.98]">
              {loading ? "Sending..." : "Send Reset Link"}
            </button>
          </form>
        )}

        <p className="text-center text-sm mt-6 text-gray-500 dark:text-gray-400">
          Remembered your password?{" "}
          <Link to="/login" className="text-primary-500 font-medium hover:underline">
            Log in
          </Link>
        </p>
      </motion.div>
    </div>
  );
};

export default ForgotPassword;
