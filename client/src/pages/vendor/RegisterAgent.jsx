import { useState, useContext } from "react";
import { useNavigate, Link } from "react-router-dom";
import AuthContext from "../../context/AuthContext";
import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5001";

const RegisterAgent = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    address: "",
    phone: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Check if user is a vendor
  if (!user || (user.role !== "vendor" && user.role !== "admin")) {
    return (
      <div className="flex justify-center items-center h-screen bg-gray-100">
        <div className="card w-96 bg-neutral p-8 shadow-2xl text-white text-center">
          <h2 className="text-2xl font-bold mb-4">Access Denied</h2>
          <p className="text-gray-300 mb-6">Only vendors can register field agents.</p>
          <Link to="/vendor" className="btn btn-primary">
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const token = user?.token;
      if (!token) {
        throw new Error("Authentication token not found");
      }

      const { data } = await axios.post(
        `${API_BASE_URL}/api/auth/register-agent`,
        {
          ...formData,
          role: "field_agent",
          parentVendorId: user._id,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (data.success) {
        setSuccess("Field agent registered successfully! They will receive an email verification.");
        setFormData({
          name: "",
          email: "",
          password: "",
          address: "",
          phone: "",
        });
        
        // Redirect after 2 seconds
        setTimeout(() => {
          navigate("/vendor/agents");
        }, 2000);
      } else {
        setError(data.message || "Registration failed");
      }
    } catch (error) {
      setError(
        error.response?.data?.message || "Failed to register agent. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      <div className="flex justify-center items-center min-h-screen py-12 px-4">
        <div className="card w-full max-w-md bg-white/95 backdrop-blur-sm shadow-2xl rounded-2xl">
          <div className="card-body p-8">
            <div className="text-center mb-6">
              <h2 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Register Field Agent
              </h2>
              <p className="text-gray-600 mt-2 text-sm">
                Add a new field agent to your team
              </p>
            </div>

            {error && (
              <div className="alert alert-error mb-4 text-sm">
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="alert alert-success mb-4 text-sm">
                <span>{success}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="form-control">
                <label className="label">
                  <span className="label-text font-semibold text-gray-700">Agent Name</span>
                </label>
                <input
                  type="text"
                  name="name"
                  placeholder="John Doe"
                  className="input input-bordered w-full bg-gray-50 focus:bg-white transition-colors"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-control">
                <label className="label">
                  <span className="label-text font-semibold text-gray-700">Email Address</span>
                </label>
                <input
                  type="email"
                  name="email"
                  placeholder="agent@example.com"
                  className="input input-bordered w-full bg-gray-50 focus:bg-white transition-colors"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-control">
                <label className="label">
                  <span className="label-text font-semibold text-gray-700">Password</span>
                </label>
                <input
                  type="password"
                  name="password"
                  placeholder="•••••••••"
                  className="input input-bordered w-full bg-gray-50 focus:bg-white transition-colors"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  minLength={6}
                />
              </div>

              <div className="form-control">
                <label className="label">
                  <span className="label-text font-semibold text-gray-700">Phone Number</span>
                </label>
                <input
                  type="tel"
                  name="phone"
                  placeholder="+1 (555) 123-4567"
                  className="input input-bordered w-full bg-gray-50 focus:bg-white transition-colors"
                  value={formData.phone}
                  onChange={handleChange}
                />
              </div>

              <div className="form-control">
                <label className="label">
                  <span className="label-text font-semibold text-gray-700">Address</span>
                </label>
                <textarea
                  name="address"
                  placeholder="123 Main St, City, State 12345"
                  className="textarea textarea-bordered w-full bg-gray-50 focus:bg-white transition-colors h-24 resize-none"
                  value={formData.address}
                  onChange={handleChange}
                  required
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary w-full text-white font-semibold shadow-lg hover:shadow-xl transition-shadow"
                disabled={loading}
              >
                {loading ? (
                  <span className="loading loading-spinner loading-sm"></span>
                ) : (
                  "Register Agent"
                )}
              </button>
            </form>

            <div className="text-center mt-6">
              <Link
                to="/vendor/agents"
                className="text-sm text-gray-600 hover:text-blue-600 transition-colors"
              >
                ← Back to Agents List
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterAgent;
