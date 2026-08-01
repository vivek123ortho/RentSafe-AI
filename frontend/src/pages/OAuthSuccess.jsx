import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { FiLoader } from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import { authService } from "../services/authService";
import toast from "react-hot-toast";

const OAuthSuccess = () => {
  const navigate = useNavigate();
  const { setUser } = useAuth();

  useEffect(() => {
    const finishLogin = async () => {
      try {
        const res = await authService.getMe();
        setUser(res.user);
        toast.success("Welcome!");
        navigate("/dashboard");
      } catch {
        toast.error("Google login failed");
        navigate("/login");
      }
    };
    finishLogin();
  }, [navigate, setUser]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <FiLoader className="animate-spin text-primary-500" size={40} />
    </div>
  );
};

export default OAuthSuccess;
