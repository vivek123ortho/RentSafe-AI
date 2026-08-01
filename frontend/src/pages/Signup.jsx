import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { FcGoogle } from "react-icons/fc";
import { FiTrendingUp, FiMapPin } from "react-icons/fi";
import toast from "react-hot-toast";
import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { authService } from "../services/authService";

const Signup = () => {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({ defaultValues: { role: "student" } });
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const selectedRole = watch("role");

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      await registerUser(data);
      toast.success("Account created! Check your email to verify your account.");
      navigate("/login");
    } catch (err) {
      toast.error(err.response?.data?.message || "Signup failed");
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
          <Link to="/" className="flex items-center gap-2 mb-8 group w-fit">
            <img src="/icon.svg" alt="RentSafe AI" className="w-9 h-9 transition-transform duration-300 group-hover:scale-110" />
            <span className="font-bold text-lg">
              RentSafe <span className="text-gradient-brand">AI</span>
            </span>
          </Link>

          <h1 className="text-3xl font-bold mb-2">Create your account</h1>
          <p className="text-ink-500 dark:text-gray-400 mb-7 text-sm">
            Join RentSafe AI and rent with confidence
          </p>

          <div className="grid grid-cols-2 gap-1.5 mb-5 p-1.5 rounded-xl bg-gray-100 dark:bg-black/20">
            {["student", "owner"].map((r) => (
              <label
                key={r}
                className={`relative text-center py-2.5 rounded-lg text-sm font-medium cursor-pointer transition-all duration-200 ${
                  selectedRole === r
                    ? "bg-white dark:bg-gray-800 text-primary-600 shadow-sm"
                    : "text-gray-500 dark:text-gray-400 hover:text-primary-500"
                }`}
              >
                <input type="radio" value={r} {...register("role")} className="hidden" />
                {r === "student" ? "Looking for rent" : "Property owner"}
              </label>
            ))}
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <input
                type="text"
                placeholder="Full name"
                className="input-field"
                {...register("name", { required: "Name is required" })}
              />
              {errors.name && <p className="text-red-500 text-xs mt-1.5">{errors.name.message}</p>}
            </div>

            <div>
              <input
                type="email"
                placeholder="Email address"
                className="input-field"
                {...register("email", { required: "Email is required" })}
              />
              {errors.email && <p className="text-red-500 text-xs mt-1.5">{errors.email.message}</p>}
            </div>

            <div>
              <input
                type="password"
                placeholder="Password (min. 8 characters)"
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

            <button type="submit" disabled={loading} className="btn-brand w-full active:scale-[0.98]">
              {loading ? "Creating account..." : "Sign Up"}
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

          <p className="text-center text-sm mt-6 text-ink-500 dark:text-gray-400">
            Already have an account?{" "}
            <Link to="/login" className="text-primary-500 font-medium hover:underline">
              Log in
            </Link>
          </p>
        </motion.div>
      </div>

      {/* Right — gradient visual panel */}
      <div className="hidden lg:flex relative overflow-hidden bg-gradient-to-br from-ai-600 via-primary-500 to-primary-600 items-center justify-center p-12">
        <div
          className="absolute -top-20 -left-20 w-96 h-96 rounded-full opacity-25 blur-3xl animate-gradientMove"
          style={{ background: "linear-gradient(135deg, #10b981, #06b6d4)", backgroundSize: "200% 200%" }}
        />
        <div className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full opacity-20 blur-3xl animate-floatSlow" style={{ background: "#ffffff" }} />

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="relative z-10 max-w-sm"
        >
          <h2 className="text-3xl font-bold text-white mb-4 leading-tight">
            Join thousands finding safer rentals.
          </h2>
          <p className="text-white/80 mb-10 leading-relaxed">
            List a property or find your next home — with AI verification built in from day one.
          </p>

          <motion.div
            animate={{ y: [0, -10, 0] }}
            transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
            className="glass-card !bg-white/95 p-5 mb-4 shadow-premium-lg"
          >
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-accent-500 to-ai-500 flex items-center justify-center">
                <FiTrendingUp className="text-white" size={15} />
              </div>
              <p className="text-sm font-semibold text-ink-900">AI Price Prediction</p>
            </div>
            <p className="text-xs text-ink-500">Know if a listing is fairly priced, instantly.</p>
          </motion.div>

          <motion.div
            animate={{ y: [0, 10, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 0.4 }}
            className="glass-card !bg-white/95 p-5 flex items-center gap-3 shadow-premium-lg"
          >
            <FiMapPin className="text-primary-500 flex-shrink-0" size={22} />
            <div>
              <p className="text-sm font-semibold text-ink-900">Free AI Area Guides</p>
              <p className="text-xs text-ink-500">Safety, transit, and cost of living</p>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
};

export default Signup;
