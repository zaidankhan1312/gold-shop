import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";
import { HiOutlineLockClosed, HiOutlineMail } from "react-icons/hi";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loadingBtn, setLoadingBtn] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const successMessage = location.state?.message || "";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoadingBtn(true);

    try {
      const userData = await login(email, password);

      // Redirect based on role
      if (userData.role === "super_admin") {
        navigate("/super-admin");
      } else if (userData.role === "admin") {
        navigate("/admin");
      } else if (userData.role === "customer") {
        navigate("/customer");
      } else {
        navigate("/");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Login failed");
    } finally {
      setLoadingBtn(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-gray-900 via-gray-800 to-gray-900">
      <div className="w-full max-w-md bg-white/10 backdrop-blur-lg rounded-2xl shadow-2xl p-8 border border-white/20">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-amber-400">
            GoldChain
          </h1>
          <p className="text-gray-300 mt-2">
            Sign in to your account
          </p>
        </div>

        {successMessage && (
          <p className="text-green-400 text-sm text-center mb-4">
            {successMessage}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <HiOutlineMail className="absolute left-3 top-3.5 text-gray-400" />

            <Input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="pl-10 bg-white/10 border-white/30 text-white placeholder-gray-400"
              required
            />
          </div>

          <div className="relative">
            <HiOutlineLockClosed className="absolute left-3 top-3.5 text-gray-400" />

            <Input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="pl-10 bg-white/10 border-white/30 text-white placeholder-gray-400"
              required
            />
          </div>

          {error && (
            <p className="text-red-400 text-sm text-center">
              {error}
            </p>
          )}

          <Button
            disabled={loadingBtn}
            className="w-full py-3 bg-amber-500 hover:bg-amber-600 text-white font-bold"
          >
            {loadingBtn ? "Signing In..." : "Sign In"}
          </Button>

          <div className="text-center pt-1">
            <Link
              to="/forgot-password"
              className="text-gold-400 hover:underline text-sm"
            >
              Forgot password?
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}