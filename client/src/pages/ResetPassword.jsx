import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5001";

const ResetPassword = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [validatingToken, setValidatingToken] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);

  useEffect(() => {
    const resetToken = searchParams.get("token");
    if (!resetToken) {
      setError("Invalid reset link. Please request a new password reset.");
      setValidatingToken(false);
      return;
    }

    setToken(resetToken);
    validateToken(resetToken);
  }, [searchParams]);

  const validateToken = async (resetToken) => {
    try {
      const { data } = await axios.post(`${API_BASE_URL}/api/auth/validate-reset-token`, {
        token: resetToken,
      });

      if (data.success) {
        setTokenValid(true);
      } else {
        setError(data.message || "Invalid or expired reset link");
      }
    } catch (error) {
      setError(error.response?.data?.message || "Invalid reset link");
    } finally {
      setValidatingToken(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (password.length < 6) {
      setError("Password must be at least 6 characters long");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const { data } = await axios.post(`${API_BASE_URL}/api/auth/reset-password`, {
        token,
        password,
      });

      if (data.success) {
        setSuccess(true);
      } else {
        setError(data.message || "Failed to reset password");
      }
    } catch (error) {
      setError(error.response?.data?.message || "Failed to reset password");
    } finally {
      setLoading(false);
    }
  };

  if (validatingToken) {
    return (
      <div className="flex justify-center items-center h-screen bg-gray-100">
        <div className="card w-96 bg-neutral p-8 shadow-2xl text-white text-center">
          <span className="loading loading-spinner loading-lg"></span>
          <p className="mt-4">Validating reset link...</p>
        </div>
      </div>
    );
  }

  if (!tokenValid) {
    return (
      <div className="flex justify-center items-center h-screen bg-gray-100">
        <div className="card w-96 bg-neutral p-8 shadow-2xl text-white text-center">
          <div className="text-6xl mb-4">❌</div>
          <h2 className="text-2xl font-bold mb-4 uppercase">Invalid Link</h2>
          <p className="text-gray-300 mb-6">{error}</p>
          <div className="space-y-3">
            <button
              onClick={() => navigate("/forgot-password")}
              className="btn btn-primary w-full text-white font-bold"
            >
              Request New Reset Link
            </button>
            <button
              onClick={() => navigate("/login")}
              className="btn btn-outline w-full text-white"
            >
              Back to Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="flex justify-center items-center h-screen bg-gray-100">
        <div className="card w-96 bg-neutral p-8 shadow-2xl text-white text-center">
          <div className="text-6xl mb-4">✅</div>
          <h2 className="text-2xl font-bold mb-4 uppercase">Password Reset</h2>
          <p className="text-gray-300 mb-6">
            Your password has been successfully reset!
          </p>
          <button
            onClick={() => navigate("/login")}
            className="btn btn-primary w-full text-white font-bold"
          >
            Login with New Password
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-center items-center h-screen bg-gray-100">
      <div className="card w-96 bg-neutral p-8 shadow-2xl text-white">
        <h2 className="text-2xl font-bold text-center mb-2 uppercase">
          Reset Password
        </h2>
        <p className="text-center text-xs text-gray-400 mb-6 font-medium tracking-wide">
          Enter your new password below
        </p>

        {error && (
          <div className="alert alert-error mb-4 text-sm">
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-control mb-4">
            <label className="label-text text-white mb-1">New Password</label>
            <input
              type="password"
              placeholder="Enter new password"
              className="input input-bordered w-full text-black"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
            />
          </div>

          <div className="form-control mb-4">
            <label className="label-text text-white mb-1">Confirm New Password</label>
            <input
              type="password"
              placeholder="Confirm new password"
              className="input input-bordered w-full text-black"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={6}
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary w-full text-white font-bold"
            disabled={loading || !password || !confirmPassword}
          >
            {loading ? (
              <span className="loading loading-spinner loading-sm"></span>
            ) : (
              "Reset Password"
            )}
          </button>
        </form>

        <div className="text-center mt-6">
          <button
            onClick={() => navigate("/login")}
            className="text-sm link link-accent font-bold"
          >
            Back to Login
          </button>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;
