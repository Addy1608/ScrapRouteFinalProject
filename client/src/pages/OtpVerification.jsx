import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5001";

const OtpVerification = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [timeLeft, setTimeLeft] = useState(300); // 5 minutes
  const [resendLoading, setResendLoading] = useState(false);

  const { email, name, role } = location.state || {};

  useEffect(() => {
    if (!email) {
      navigate("/register");
      return;
    }


    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [email, navigate]);

  const handleOtpChange = (index, value) => {
    if (value.length > 1) return;
    
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Auto focus next input
    if (value && index < 5) {
      const nextInput = document.getElementById(`otp-${index + 1}`);
      if (nextInput) nextInput.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    // Move to previous input on backspace
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      const prevInput = document.getElementById(`otp-${index - 1}`);
      if (prevInput) prevInput.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text").slice(0, 6);
    const newOtp = [...otp];
    
    for (let i = 0; i < pastedData.length && i < 6; i++) {
      if (/^\d$/.test(pastedData[i])) {
        newOtp[i] = pastedData[i];
      }
    }
    setOtp(newOtp);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const otpString = otp.join("");
    
    if (otpString.length !== 6) {
      setError("Please enter all 6 digits");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const { data } = await axios.post(`${API_BASE_URL}/api/auth/verify-otp`, {
        email,
        otp: otpString,
      });

      if (data.success) {
        alert("Email verified successfully! Please login.");
        navigate("/login", { state: { role } });
      } else {
        setError(data.message || "Invalid OTP");
      }
    } catch (error) {
      setError(error.response?.data?.message || "Verification failed");
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (timeLeft > 0) return;
    
    setResendLoading(true);
    setError("");

    try {
      const { data } = await axios.post(`${API_BASE_URL}/api/auth/resend-otp`, {
        email,
      });

      if (data.success) {
        setTimeLeft(300); // Reset timer to 5 minutes
        setOtp(["", "", "", "", "", ""]);
        alert("OTP sent successfully!");
      } else {
        setError(data.message || "Failed to resend OTP");
      }
    } catch (error) {
      setError(error.response?.data?.message || "Failed to resend OTP");
    } finally {
      setResendLoading(false);
    }
  };

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
  };

  return (
    <div className="flex justify-center items-center h-screen bg-gray-100">
      <div className="card w-96 bg-neutral p-8 shadow-2xl text-white">
        <h2 className="text-2xl font-bold text-center mb-2 uppercase">
          Verify Email
        </h2>
        <p className="text-center text-xs text-gray-400 mb-4 font-medium tracking-wide">
          We've sent a 6-digit code to {email}
        </p>


        {error && (
          <div className="alert alert-error mb-4 text-sm">
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="flex justify-center gap-2 mb-6">
            {otp.map((digit, index) => (
              <input
                key={index}
                id={`otp-${index}`}
                type="text"
                maxLength={1}
                className="w-12 h-12 text-center text-xl font-bold bg-white text-black border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={digit}
                onChange={(e) => handleOtpChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                onPaste={index === 0 ? handlePaste : undefined}
                autoFocus={index === 0}
              />
            ))}
          </div>

          <button
            type="submit"
            className="btn btn-primary w-full text-white font-bold"
            disabled={loading || otp.join("").length !== 6}
          >
            {loading ? (
              <span className="loading loading-spinner loading-sm"></span>
            ) : (
              "Verify Email"
            )}
          </button>
        </form>

        <div className="text-center mt-6">
          <p className="text-sm text-gray-300 mb-2">
            {timeLeft > 0 ? (
              <>Resend code in <span className="font-bold text-blue-400">{formatTime(timeLeft)}</span></>
            ) : (
              <button
                onClick={handleResendOtp}
                className="link link-accent font-bold"
                disabled={resendLoading}
              >
                {resendLoading ? (
                  <span className="loading loading-spinner loading-xs"></span>
                ) : (
                  "Resend OTP"
                )}
              </button>
            )}
          </p>
          
          <button
            onClick={() => navigate("/register")}
            className="text-sm link link-gray-400"
          >
            Back to Register
          </button>
        </div>
      </div>
    </div>
  );
};

export default OtpVerification;
