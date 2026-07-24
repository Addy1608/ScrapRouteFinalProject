import { useState, useContext, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import AuthContext from '../context/AuthContext';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5001";

const Login = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { login } = useContext(AuthContext);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [isOtpMode, setIsOtpMode] = useState(false);
  
  // Check if field agent mode is enabled
  const fieldAgentMode = location.state?.fieldAgentMode || false;
  
  // Default to 'seller' if no role was passed from the previous page
  const selectedRole = location.state?.role || 'seller';

  useEffect(() => {
    setIsOtpMode(false); // Always use regular login, even for field agents
  }, [fieldAgentMode]);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    
    if (isOtpMode) {
      // For field agents, only verify OTP (no password needed)
      if (!otp || otp.length !== 6) {
        alert("Please enter the 6-digit OTP sent to your email");
        return;
      }
      
      try {
        const { data } = await axios.post(`${API_BASE_URL}/api/auth/field-agent-login`, {
          email: email.trim().toLowerCase(),
          otp: otp
        });

        if (data.success) {
          // For field agents, directly set user data and redirect to dashboard
          const userData = {
            user: data.user,
            token: data.token
          };
          setUser(userData);
          localStorage.setItem('userInfo', JSON.stringify(userData));
          navigate('/field-agent/dashboard', { replace: true });
        } else {
          alert(data.message || "OTP verification failed");
        }
      } catch (error) {
        alert(error.response?.data?.message || "OTP verification failed");
      }
    } else {
      // Normal login for other roles
      if (!email || !password) {
        alert("Email and password are required");
        return;
      }
      
      const result = await login(email, password);
      if (result.success) {
        const normalizedRole = result.data.role.replace(/\s+/g, '_').toLowerCase();
        if (normalizedRole === 'admin') return navigate('/admin', { replace: true });
        if (normalizedRole === 'vendor') return navigate('/vendor', { replace: true });
        if (normalizedRole === 'field_agent') return navigate('/agent/dashboard', { replace: true });
        return navigate("/seller/dashboard", { replace: true });

      }
      
      // Check if the error is related to email verification
      const errorMessage = result?.error || "Login failed";
      if (errorMessage.includes("verify your email") || errorMessage.includes("email verified")) {
        alert(errorMessage + "\n\nPlease check your email for the OTP and click 'Verify Email' below.");
      } else {
        alert(errorMessage);
      }
    }
  };

  return (
    <div className="flex justify-center items-center h-[90vh]">
      <div className="card w-96 bg-neutral text-white shadow-xl">
        <div className="card-body">
          <h2 className="card-title justify-center text-2xl mb-2 font-bold uppercase">
            {selectedRole.replace('_', ' ')} Login
          </h2>
          <p className="text-center text-gray-400 text-sm mb-4">
            {isOtpMode ? "Enter your email and OTP to verify" : "Enter your credentials to continue"}
          </p>
          
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div className="form-control w-full">
              <label className="label"><span className="label-text text-white">Email</span></label>
              <input 
                type="email" placeholder="name@company.com" 
                className="input input-bordered w-full text-black" 
                value={email} onChange={(e) => setEmail(e.target.value)} required
              />
            </div>

            {isOtpMode ? (
              <div className="form-control w-full">
                <label className="label"><span className="label-text text-white">6-Digit OTP</span></label>
                <input 
                  type="text" placeholder="123456" 
                  className="input input-bordered w-full text-black text-center text-lg font-mono" 
                  value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} 
                  maxLength={6} required
                />
                <label className="label">
                  <span className="label-text-alt text-gray-400 text-xs">Enter the 6-digit code sent to your email</span>
                </label>
              </div>
            ) : (
              <div className="form-control w-full">
                <label className="label"><span className="label-text text-white">Password</span></label>
                <input 
                  type="password" placeholder="•••••••" 
                  className="input input-bordered w-full text-black" 
                  value={password} onChange={(e) => setPassword(e.target.value)} required
                />
              </div>
            )}

            <button className="btn btn-primary w-full text-white font-bold mt-2">
              {isOtpMode ? "Verify OTP" : "Sign In"}
            </button>
          </form>

          <div className="text-center mt-4">
            <Link 
              to="/forgot-password" 
              className="text-sm link link-accent font-bold"
            >
              Forgot Password?
            </Link>
          </div>

          <div className="text-center mt-2">
            <Link 
              to="/otp-verification" 
              state={{ email, name: '', role: selectedRole }} 
              className="text-sm link link-success font-bold"
            >
              Verify Email (Enter OTP)
            </Link>
          </div>

          <div className="text-center mt-6">
            <p className="text-sm text-gray-300">
              New here? 
              <Link 
                to="/register" 
                state={{ role: selectedRole }} 
                className="link link-accent ml-1 font-bold"
              >
                Create Account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;