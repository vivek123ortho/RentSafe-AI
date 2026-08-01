import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { FiCheckCircle, FiXCircle, FiLoader } from "react-icons/fi";
import { authService } from "../services/authService";

const VerifyEmail = () => {
  const { token } = useParams();
  const [status, setStatus] = useState("verifying"); // verifying | success | error
  const [message, setMessage] = useState("");

  useEffect(() => {
    const verify = async () => {
      try {
        const res = await authService.verifyEmail(token);
        setStatus("success");
        setMessage(res.message);
      } catch (err) {
        setStatus("error");
        setMessage(err.response?.data?.message || "Verification failed");
      }
    };
    verify();
  }, [token]);

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="glass-card p-10 w-full max-w-md text-center"
      >
        {status === "verifying" && (
          <>
            <FiLoader className="animate-spin mx-auto mb-4 text-primary-500" size={40} />
            <p className="text-gray-500 dark:text-gray-400">Verifying your email...</p>
          </>
        )}

        {status === "success" && (
          <>
            <FiCheckCircle className="mx-auto mb-4 text-green-500" size={48} />
            <h2 className="text-xl font-bold mb-2">Email verified!</h2>
            <p className="text-gray-500 dark:text-gray-400 mb-6">{message}</p>
            <Link to="/login" className="btn-gradient inline-block">
              Go to Login
            </Link>
          </>
        )}

        {status === "error" && (
          <>
            <FiXCircle className="mx-auto mb-4 text-red-500" size={48} />
            <h2 className="text-xl font-bold mb-2">Verification failed</h2>
            <p className="text-gray-500 dark:text-gray-400 mb-6">{message}</p>
            <Link to="/login" className="text-primary-500 hover:underline">
              Back to login
            </Link>
          </>
        )}
      </motion.div>
    </div>
  );
};

export default VerifyEmail;
