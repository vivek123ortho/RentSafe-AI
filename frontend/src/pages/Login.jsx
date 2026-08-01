import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { FcGoogle } from "react-icons/fc";
import { FiShield, FiTrendingUp, FiStar } from "react-icons/fi";
import { MdVerified } from "react-icons/md";
import toast from "react-hot-toast";
import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { authService } from "../services/authService";

const Login = () => {
  const { register, handleSubmit, formState: { errors } } = useForm();
  const { login } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      await login(data.email, data.password);
      toast.success("Welcome back!");
      navigate("/dashboard");
    } catch (err) {
      toast.error(err.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2">
      {/* Left — form */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="w-full max-w-sm"
        >
          <Link to="/" className="flex items-center gap-2 mb-10 group w-fit">
            <img src="/icon.svg" alt="RentSafe AI" className="w-9 h-9 transition-transform duration-300 group-hover:scale-110" />
            <span className="font-bold text-lg">
              RentSafe <span className="text-gradient-brand">AI</span>
            </span>
          </Link>

          <h1 className="text-3xl font-bold mb-2">Welcome back</h1>
          <p className="text-ink-500 dark:text-gray-400 mb-8 text-sm">
            Log in to continue to your dashboard
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="text-xs font-medium text-ink-500 dark:text-gray-400 mb-1.5 block">Email address</label>
              <input
                type="email"
                placeholder="you@example.com"
                className="input-field"
                {...register("email", { required: "Email is required" })}
              />
              {errors.email && <p className="text-red-500 text-xs mt-1.5">{errors.email.message}</p>}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-ink-500 dark:text-gray-400">Password</label>
                <Link to="/forgot-password" className="text-xs text-primary-500 hover:underline">
                  Forgot?
                </Link>
              </div>
              <input
                type="password"
                placeholder="••••••••"
                className="input-field"
                {...register("password", { required: "Password is required" })}
              />
              {errors.password && (
                <p className="text-red-500 text-xs mt-1.5">{errors.password.message}</p>
              )}
            </div>

            <button type="submit" disabled={loading} className="btn-brand w-full active:scale-[0.98]">
              {loading ? "Logging in..." : "Log In"}
            </button>
          </form>

          <div className="flex items-center gap-3 my-6">
            <div className="flex-1 h-px bg-gray-200 dark:bg-gray-700" />
            <span className="text-xs text-gray-400 font-medium">OR</span>
            <div className="flex-1 h-px bg-gray-200 dark:bg-gray-700" />
          </div>

          <a
            href={authService.googleLoginUrl}
            className="flex items-center justify-center gap-2 w-full py-3 rounded-xl border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-black/20 active:scale-[0.98] transition-all duration-200"
          >
            <FcGoogle size={20} /> Continue with Google
          </a>

          <p className="text-center text-sm mt-8 text-ink-500 dark:text-gray-400">
            Don't have an account?{" "}
            <Link to="/signup" className="text-primary-500 font-medium hover:underline">
              Sign up
            </Link>
          </p>
        </motion.div>
      </div>

      {/* Right — gradient visual panel (hidden on mobile) */}
      <div className="hidden lg:flex relative overflow-hidden bg-gradient-to-br from-primary-600 via-primary-500 to-ai-500 items-center justify-center p-12">
        <div
          className="absolute -top-24 -right-24 w-96 h-96 rounded-full opacity-30 blur-3xl animate-gradientMove"
          style={{ background: "linear-gradient(135deg, #ffffff, #06b6d4)", backgroundSize: "200% 200%" }}
        />
        <div
          className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full opacity-20 blur-3xl animate-floatSlowReverse"
          style={{ background: "#10b981" }}
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="relative z-10 max-w-sm"
        >
          <h2 className="text-3xl font-bold text-white mb-4 leading-tight">
            Rent with confidence, backed by AI.
          </h2>
          <p className="text-white/80 mb-10 leading-relaxed">
            Six AI tools verify every listing so you never have to guess.
          </p>

          <motion.div
            animate={{ y: [0, -10, 0] }}
            transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
            className="glass-card !bg-white/95 p-5 mb-4 shadow-premium-lg"
          >
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-ai-500 flex items-center justify-center">
                <FiShield className="text-white" size={15} />
              </div>
              <p className="text-sm font-semibold text-ink-900">AI Scam Detection</p>
            </div>
            <p className="text-xs text-ink-500">Every listing verified before you visit.</p>
          </motion.div>

          <motion.div
            animate={{ y: [0, 10, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 0.4 }}
            className="glass-card !bg-white/95 p-5 flex items-center gap-3 shadow-premium-lg"
          >
            <MdVerified className="text-accent-500 flex-shrink-0" size={22} />
            <div>
              <p className="text-sm font-semibold text-ink-900">10,000+ Verified Checks</p>
              <div className="flex items-center gap-0.5 mt-0.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <FiStar key={i} size={10} className="fill-amber-400 text-amber-400" />
                ))}
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
};

export default Login;
