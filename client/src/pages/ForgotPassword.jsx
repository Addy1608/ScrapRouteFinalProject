import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5001";

const ForgotPassword = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!email.trim()) {
      setError("Please enter your email address");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const { data } = await axios.post(`${API_BASE_URL}/api/auth/forgot-password`, {
        email: email.trim().toLowerCase(),
      });

      if (data.success) {
        setSuccess(true);
      } else {
        setError(data.message || "Failed to send reset email");
      }
    } catch (error) {
      setError(error.response?.data?.message || "Failed to send reset email");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="flex justify-center items-center h-screen bg-gray-100">
        <div className="card w-96 bg-neutral p-8 shadow-2xl text-white">
          <div className="text-center">
            <div className="text-6xl mb-4">✉️</div>
            <h2 className="text-2xl font-bold mb-4 uppercase">Check Your Email</h2>
            <p className="text-gray-300 mb-6">
              We've sent a password reset link to<br/>
              <span className="font-bold text-blue-400">{email}</span>
            </p>
            <p className="text-sm text-gray-400 mb-6">
              Please check your inbox and follow the instructions to reset your password.
            </p>
            
            <div className="space-y-3">
              <button
                onClick={() => navigate("/login")}
                className="btn btn-primary w-full text-white font-bold"
              >
                Back to Login
              </button>
              
              <button
                onClick={() => {
                  setSuccess(false);
                  setError("");
                }}
                className="btn btn-outline w-full text-white"
              >
                Try Another Email
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-center items-center h-screen bg-gray-100">
      <div className="card w-96 bg-neutral p-8 shadow-2xl text-white">
        <h2 className="text-2xl font-bold text-center mb-2 uppercase">
          Forgot Password
        </h2>
        <p className="text-center text-xs text-gray-400 mb-6 font-medium tracking-wide">
          Enter your email address and we'll send you a link to reset your password
        </p>

        {error && (
          <div className="alert alert-error mb-4 text-sm">
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-control mb-4">
            <label className="label-text text-white mb-1">Email Address</label>
            <input
              type="email"
              placeholder="name@company.com"
              className="input input-bordered w-full text-black"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary w-full text-white font-bold"
            disabled={loading}
          >
            {loading ? (
              <span className="loading loading-spinner loading-sm"></span>
            ) : (
              "Send Reset Link"
            )}
          </button>
        </form>

        <div className="text-center mt-6 space-y-2">
          <Link to="/login" className="text-sm link link-accent font-bold block">
            Back to Login
          </Link>
          <p className="text-xs text-gray-400">
            Remember your password?{" "}
            <Link to="/register" className="link link-accent">
              Create Account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
