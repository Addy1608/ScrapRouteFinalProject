import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  Truck,
  Store,
  ArrowRight,
  Scan,
  MapPin,
  ShieldCheck,
  Leaf,
  Zap,
  Recycle,
  CheckCircle2,
} from 'lucide-react';

const ROLES = [
  {
    id: 'user',
    title: 'User',
    description: 'Upload e-waste images and schedule pickups',
    icon: <User size={32} className="text-white" />,
    color: 'bg-green-600'
  },
  {
    id: 'field_agent',
    title: 'Field Agent',
    description: 'Collect devices from users and deliver to vendors',
    icon: <Truck size={32} className="text-white" />,
    color: 'bg-slate-700'
  },
  {
    id: 'vendor',
    title: 'Vendor',
    description: 'Accept devices and manage recycling operations',
    icon: <Store size={32} className="text-white" />,
    color: 'bg-green-800'
  },

  // ✅ Added Admin role (no UI changes, just one extra card)
  {
    id: 'admin',
    title: 'Admin',
    description: 'Access and monitor all modules and operations',
    icon: <ShieldCheck size={32} className="text-white" />,
    color: 'bg-indigo-700'
  }
];

const FEATURES = [
  {
    title: "AI Sight",
    desc: "Upload a photo and our AI instantly identifies device type, brand, and environmental risk with pricing estimate.",
    icon: <Scan className="text-green-700" size={24} />,
    bgColor: "bg-green-50"
  },
  {
    title: "Real-Time Tracking",
    desc: "Track your e-waste pickup status and field agent location in real time.",
    icon: <MapPin className="text-blue-700" size={24} />,
    bgColor: "bg-blue-50"
  },
  {
    title: "Verified Vendors",
    desc: "All vendors are verified for proper e-waste handling practices.",
    icon: <ShieldCheck className="text-purple-700" size={24} />,
    bgColor: "bg-purple-50"
  },
  {
    title: "Eco Impact Reports",
    desc: "See how much environmental impact you've made by recycling.",
    icon: <Leaf className="text-emerald-700" size={24} />,
    bgColor: "bg-emerald-50"
  },
  {
    title: "Instant Matching",
    desc: "Get matched instantly with vendors who specifically need your model.",
    icon: <Zap className="text-amber-600" size={24} />,
    bgColor: "bg-amber-50"
  },
  {
    title: "Role-Based Access",
    desc: "Customized dashboards for users, agents, and vendors.",
    icon: <User className="text-slate-700" size={24} />,
    bgColor: "bg-slate-100"
  }
];

const LandingPage = () => {
  const [selectedRole, setSelectedRole] = useState(null);
  const navigate = useNavigate();

  const handleGetStarted = () => {
    if (!selectedRole) {
      alert("Please select a role first!");
      return;
    }
    
    // Field agents go directly to OTP verification page
    if (selectedRole === 'field_agent') {
      navigate('/login', { state: { role: selectedRole, fieldAgentMode: true } });
    } else {
      navigate('/login', { state: { role: selectedRole } });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Navbar */}
      <nav className="w-full flex justify-between items-center py-4 px-4 md:px-6">
        <div className="flex items-center gap-3">
          <div className="bg-emerald-600 p-2.5 rounded-xl shadow-sm">
            <Recycle className="text-white" size={22} />
          </div>
          <div>
            <div className="text-lg font-extrabold text-slate-800 leading-5">ScrapRoute</div>
            <div className="text-xs text-slate-500">E-Waste Management</div>
          </div>
        </div>
        <div className="hidden md:flex gap-8 text-slate-700 font-semibold text-sm">
          <span>Smart Routing</span>
          <span>Trusted Partners</span>
          <span>Sustainable Disposal</span>
        </div>
      </nav>

      {/* Main Content */}
      <main className="w-full px-4 md:px-6 pb-16">
        <section className="w-full rounded-3xl bg-gradient-to-br from-emerald-700 via-emerald-600 to-teal-600 text-white p-6 md:p-10 shadow-xl">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold mb-4">
              <CheckCircle2 size={14} />
              Smart E-Waste Collection Platform
            </div>
            <h1 className="text-4xl md:text-6xl font-extrabold leading-tight">
              Recycle E-Waste
              <span className="block text-emerald-100">The Smart Way</span>
            </h1>
            <p className="text-emerald-50/90 mt-4 max-w-2xl">
              Choose your role to access the right dashboard for uploading, pickup assignment,
              field collection and recycling operations.
            </p>
          </div>
        </section>

        <section className="mt-12 text-center">
          <h2 className="text-3xl md:text-4xl font-extrabold text-slate-800 mb-2">Get Started as</h2>
          <p className="text-slate-500 mb-10">Select your role to continue</p>
        </section>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
          {ROLES.map((role) => (
            <div
              key={role.id}
              onClick={() => setSelectedRole(role.id)}
              className={`cursor-pointer p-7 rounded-2xl border-2 transition-all duration-300 flex flex-col items-center text-center bg-white
                ${selectedRole === role.id 
                  ? 'border-emerald-600 shadow-xl scale-[1.02]' 
                  : 'border-slate-200 shadow-sm hover:shadow-md hover:border-slate-300'}`}
            >
              <div className={`${role.color} p-4 rounded-xl mb-6 shadow-lg`}>
                {role.icon}
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-3">{role.title}</h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                {role.description}
              </p>
              {selectedRole === role.id ? (
                <span className="mt-4 text-xs font-bold text-emerald-700">Selected</span>
              ) : null}
            </div>
          ))}
        </div>

        <div className="flex justify-center mb-24">
          <button
            onClick={handleGetStarted}
            className="bg-emerald-700 hover:bg-emerald-800 text-white px-10 py-4 rounded-xl font-bold text-lg flex items-center gap-2 transition-transform active:scale-95 shadow-lg"
          >
            Continue <ArrowRight size={20} />
          </button>
        </div>

        {/* New Features Selection Part */}
        <section className="w-full pb-10 border-t border-slate-200 pt-16">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-slate-800 mb-4">Platform Highlights</h2>
            <p className="text-slate-500 max-w-2xl mx-auto">
              Our system makes e-waste recycling simple, transparent and trackable for users,
              agents and vendors.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {FEATURES.map((feature, idx) => (
              <div
                key={idx}
                className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-start gap-4 hover:shadow-md transition-shadow"
              >
                <div className={`${feature.bgColor} p-3 rounded-xl shrink-0`}>
                  {feature.icon}
                </div>
                <div className="text-left">
                  <h4 className="font-bold text-slate-800 mb-1">{feature.title}</h4>
                  <p className="text-sm text-slate-500 leading-relaxed">{feature.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
};

export default LandingPage;
