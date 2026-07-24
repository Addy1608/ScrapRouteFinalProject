import { useState, useEffect, useContext } from "react";
import { useNavigate } from "react-router-dom";
import AuthContext from "../../context/AuthContext";
import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5001";

const AgentAnalytics = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  
  const [agents, setAgents] = useState([]);
  const [selectedAgent, setSelectedAgent] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showFeedbackForm, setShowFeedbackForm] = useState(false);
  const [feedbackData, setFeedbackData] = useState({
    rating: 5,
    professionalism: 5,
    punctuality: 5,
    communication: 5,
    problemSolving: 5,
    comments: ""
  });

  // Check if user is a vendor
  if (!user || (user.role !== "vendor" && user.role !== "admin")) {
    return (
      <div className="flex justify-center items-center h-screen bg-gray-100">
        <div className="card w-96 bg-neutral p-8 shadow-2xl text-white text-center">
          <h2 className="text-2xl font-bold mb-4">Access Denied</h2>
          <p className="text-gray-300 mb-6">Only vendors can view agent analytics.</p>
          <button onClick={() => navigate("/vendor")} className="btn btn-primary">
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  useEffect(() => {
    fetchAgents();
  }, []);

  const fetchAgents = async () => {
    try {
      const token = user?.token;
      if (!token) return;

      const { data } = await axios.get(`${API_BASE_URL}/api/auth/field-agents`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Backend now handles filtering by parentVendorId, so we can use data directly
      setAgents(data);
      if (data.length > 0) {
        setSelectedAgent(data[0]);
      }
    } catch (error) {
      console.error("Failed to fetch agents:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAgentAnalytics = async (agentId) => {
    try {
      const token = user?.token;
      if (!token) return;

      const { data } = await axios.get(`${API_BASE_URL}/api/auth/agent-analytics/${agentId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setAnalytics(data);
    } catch (error) {
      console.error("Failed to fetch analytics:", error);
      // Set default values if API fails
      setAnalytics({
        totalPickups: 0,
        completedPickups: 0,
        scheduledPickups: 0,
        pendingPickups: 0,
        completionRate: 0,
        efficiency: 0,
        averageTurnaround: 0,
        ratings: {
          average: 0,
          total: 0
        }
      });
    }
  };

  useEffect(() => {
    if (selectedAgent) {
      fetchAgentAnalytics(selectedAgent._id);
    }
  }, [selectedAgent]);

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const token = user?.token;
      // In production, this would save to backend
      console.log("Submitting feedback:", { agentId: selectedAgent._id, ...feedbackData });
      
      alert("Feedback submitted successfully!");
      setShowFeedbackForm(false);
      setFeedbackData({
        rating: 5,
        professionalism: 5,
        punctuality: 5,
        communication: 5,
        problemSolving: 5,
        comments: ""
      });
      
      // Refresh analytics
      fetchAgentAnalytics(selectedAgent._id);
    } catch (error) {
      alert("Failed to submit feedback. Please try again.");
    }
  };

  const getPerformanceColor = (value, type = "default") => {
    const colors = {
      completionRate: value >= 90 ? "text-green-600" : value >= 75 ? "text-yellow-600" : "text-red-600",
      efficiency: value >= 90 ? "text-blue-600" : value >= 80 ? "text-yellow-600" : "text-red-600",
      turnaround: value <= 45 ? "text-green-600" : value <= 60 ? "text-yellow-600" : "text-red-600",
      rating: value >= 4.5 ? "text-purple-600" : value >= 3.5 ? "text-yellow-600" : "text-red-600",
      default: value >= 80 ? "text-green-600" : value >= 60 ? "text-yellow-600" : "text-red-600"
    };
    return colors[type] || colors.default;
  };

  const StarRating = ({ rating, onChange, disabled = false }) => {
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            disabled={disabled}
            onClick={() => !disabled && onChange(star)}
            className={`text-2xl transition-colors ${
              star <= rating ? "text-yellow-400" : "text-gray-300"
            } ${!disabled ? "hover:text-yellow-500" : ""}`}
          >
            ★
          </button>
        ))}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-xl p-6">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-6">
            Agent Analytics Dashboard
          </h1>

          {/* Agent Selection */}
          <div className="mb-6">
            <label className="block text-sm font-semibold text-gray-700 mb-2">Select Field Agent:</label>
            <select
              className="select select-bordered w-full max-w-xs bg-white"
              value={selectedAgent?._id || ""}
              onChange={(e) => {
                const agent = agents.find(a => a._id === e.target.value);
                setSelectedAgent(agent);
              }}
            >
              <option value="">Choose an agent...</option>
              {agents.map((agent) => (
                <option key={agent._id} value={agent._id}>
                  {agent.name} ({agent.email})
                </option>
              ))}
            </select>
          </div>

          {selectedAgent && analytics && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Agent Overview */}
              <div className="lg:col-span-2">
                <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl p-6 text-white">
                  <h2 className="text-xl font-bold mb-4">Agent Overview: {selectedAgent.name}</h2>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-white/20 rounded-lg p-4 text-center">
                      <div className="text-3xl font-bold">{analytics.totalPickups}</div>
                      <div className="text-sm opacity-90">Total Pickups</div>
                    </div>
                    
                    <div className="bg-white/20 rounded-lg p-4 text-center">
                      <div className="text-3xl font-bold">{analytics.completedPickups}</div>
                      <div className="text-sm opacity-90">Completed</div>
                    </div>
                    
                    <div className="bg-white/20 rounded-lg p-4 text-center">
                      <div className="text-3xl font-bold">{analytics.scheduledPickups}</div>
                      <div className="text-sm opacity-90">Scheduled</div>
                    </div>
                    
                    <div className="bg-white/20 rounded-lg p-4 text-center">
                      <div className="text-3xl font-bold">{analytics.pendingPickups}</div>
                      <div className="text-sm opacity-90">Pending</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Performance Metrics */}
              <div className="space-y-4">
                <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">Performance Metrics</h3>
                  
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Completion Rate:</span>
                      <span className={`font-bold ${getPerformanceColor(analytics.completionRate, 'completionRate')}`}>
                        {analytics.completionRate}%
                      </span>
                    </div>
                    
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Efficiency:</span>
                      <span className={`font-bold ${getPerformanceColor(analytics.efficiency, 'efficiency')}`}>
                        {analytics.efficiency}%
                      </span>
                    </div>
                    
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Avg Turnaround:</span>
                      <span className={`font-bold ${getPerformanceColor(analytics.averageTurnaround, 'turnaround')}`}>
                        {analytics.averageTurnaround} min
                      </span>
                    </div>
                    
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Average Rating:</span>
                      <span className={`font-bold ${getPerformanceColor(analytics.ratings.average, 'rating')}`}>
                        {analytics.ratings.average} ⭐ ({analytics.ratings.total} reviews)
                      </span>
                    </div>
                  </div>
                </div>

                {/* Performance Chart */}
                <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">Performance Chart</h3>
                  
                  <div className="space-y-3">
                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span>Completion Rate</span>
                        <span className={getPerformanceColor(analytics.completionRate, 'completionRate')}>
                          {analytics.completionRate}%
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-3">
                        <div 
                          className="bg-green-500 h-3 rounded-full transition-all duration-500"
                          style={{ width: `${analytics.completionRate}%` }}
                        ></div>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span>Efficiency</span>
                        <span className={getPerformanceColor(analytics.efficiency, 'efficiency')}>
                          {analytics.efficiency}%
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-3">
                        <div 
                          className="bg-blue-500 h-3 rounded-full transition-all duration-500"
                          style={{ width: `${analytics.efficiency}%` }}
                        ></div>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span>Pickup Speed</span>
                        <span className={getPerformanceColor(100 - (analytics.averageTurnaround / 90 * 100), 'turnaround')}>
                          Fast
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-3">
                        <div 
                          className="bg-purple-500 h-3 rounded-full transition-all duration-500"
                          style={{ width: `${100 - (analytics.averageTurnaround / 90 * 100)}%` }}
                        ></div>
                      </div>
                    </div>
                </div>
              </div>

              {/* Turnaround Benchmark */}
              <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-200">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">Turnaround Benchmark</h3>
                
                <div className="space-y-3">
                  <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                    <span className="text-green-800 font-medium">Excellent:</span>
                    <span className="text-green-600 font-bold">&lt; 30 min</span>
                  </div>
                  
                  <div className="flex justify-between items-center p-3 bg-yellow-50 rounded-lg">
                    <span className="text-yellow-800 font-medium">Good:</span>
                    <span className="text-yellow-600 font-bold">30-60 min</span>
                  </div>
                  
                  <div className="flex justify-between items-center p-3 bg-red-50 rounded-lg">
                    <span className="text-red-800 font-medium">Needs Improvement:</span>
                    <span className="text-red-600 font-bold">&gt; 60 min</span>
                  </div>
                </div>
                </div>

                <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                  <div className="text-sm text-gray-600 mb-2">Current Performance:</div>
                  <div className={`text-lg font-bold ${
                    analytics.averageTurnaround <= 30 ? 'text-green-600' :
                    analytics.averageTurnaround <= 60 ? 'text-yellow-600' : 'text-red-600'
                  }`}>
                    {analytics.averageTurnaround} minutes - {
                      analytics.averageTurnaround <= 30 ? 'Excellent' :
                      analytics.averageTurnaround <= 60 ? 'Good' : 'Needs Improvement'
                    }
                  </div>
                </div>
              </div>

              {/* Performance Feedback */}
              <div className="lg:col-span-2">
                <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-200">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-semibold text-gray-800">Performance Feedback</h3>
                    <button
                      onClick={() => setShowFeedbackForm(!showFeedbackForm)}
                      className="btn btn-primary btn-sm"
                    >
                      {showFeedbackForm ? "Cancel" : "Add Feedback"}
                    </button>
                  </div>

                  {showFeedbackForm ? (
                    <form onSubmit={handleFeedbackSubmit} className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Overall Rating</label>
                          <StarRating
                            rating={feedbackData.rating}
                            onChange={(rating) => setFeedbackData(prev => ({ ...prev, rating }))}
                          />
                        </div>
                        
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Professionalism</label>
                          <StarRating
                            rating={feedbackData.professionalism}
                            onChange={(professionalism) => setFeedbackData(prev => ({ ...prev, professionalism }))}
                          />
                        </div>
                        
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Punctuality</label>
                          <StarRating
                            rating={feedbackData.punctuality}
                            onChange={(punctuality) => setFeedbackData(prev => ({ ...prev, punctuality }))}
                          />
                        </div>
                        
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Communication</label>
                          <StarRating
                            rating={feedbackData.communication}
                            onChange={(communication) => setFeedbackData(prev => ({ ...prev, communication }))}
                          />
                        </div>
                        
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Problem Solving</label>
                          <StarRating
                            rating={feedbackData.problemSolving}
                            onChange={(problemSolving) => setFeedbackData(prev => ({ ...prev, problemSolving }))}
                          />
                        </div>
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Comments</label>
                        <textarea
                          className="textarea textarea-bordered w-full h-24"
                          placeholder="Provide detailed feedback about agent performance..."
                          value={feedbackData.comments}
                          onChange={(e) => setFeedbackData(prev => ({ ...prev, comments: e.target.value }))}
                        />
                      </div>
                      
                      <button type="submit" className="btn btn-primary w-full">
                        Submit Feedback
                      </button>
                    </form>
                  ) : (
                    <div className="text-center text-gray-500 py-8">
                      Click "Add Feedback" to provide performance evaluation
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AgentAnalytics;
