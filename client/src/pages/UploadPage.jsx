import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5001";

const ANGLE_OPTIONS = [
  "Front",
  "Back",
  "Left side",
  "Right side",
  "Top",
  "Bottom",
  "Other",
];

export default function UploadPage() {
  const navigate = useNavigate();

  // ✅ Read logged-in user from localStorage (ScrapRoute style)
  const user = useMemo(() => {
    try {
      const stored = JSON.parse(localStorage.getItem("userInfo") || "{}");
      // common structures: stored.user OR stored.userInfo OR stored
      return stored.user || stored.userInfo || stored;
    } catch {
      return {};
    }
  }, []);

  const [photos, setPhotos] = useState([]);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [model, setModel] = useState("");
  const [purchaseYear, setPurchaseYear] = useState("");
  const [condition, setCondition] = useState("");
  const [notes, setNotes] = useState("");
  const [pickupAddress, setPickupAddress] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [lastUploadedId, setLastUploadedId] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [lastAiItem, setLastAiItem] = useState(null);

  const categoryOptions = [
    "Laptop",
    "Charger",
    "Keyboard",
    "Mouse",
    "Mobile",
    "Fridge",
    "Monitor",
    "CPU",
    "Battery",
    "Other",
  ];

  const conditionOptions = ["Poor", "Average", "Good"];

  const handlePick = (e) => {
    const list = Array.from(e.target.files || []);
    if (!list.length) return;

    const bad = list.find((f) => !f.type.startsWith("image/"));
    if (bad) {
      alert("Please choose only image files (JPG/PNG).");
      e.target.value = "";
      return;
    }

    setPhotos((prev) => {
      const base = prev.length;
      return [
        ...prev,
        ...list.map((f, i) => ({
          id: `${Date.now()}-${base + i}-${f.name}`,
          file: f,
          preview: URL.createObjectURL(f),
          angle: ANGLE_OPTIONS[(base + i) % ANGLE_OPTIONS.length],
        })),
      ];
    });
    e.target.value = "";
  };

  const removePhoto = (id) => {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target?.preview) URL.revokeObjectURL(target.preview);
      return prev.filter((p) => p.id !== id);
    });
  };

  const setPhotoAngle = (id, angle) => {
    setPhotos((prev) => prev.map((p) => (p.id === id ? { ...p, angle } : p)));
  };

  const readAsDataURL = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result || "");
      reader.onerror = () => reject(new Error("read failed"));
      reader.readAsDataURL(file);
    });

  const handleLogout = () => {
    localStorage.removeItem("userInfo");
    navigate("/login", { replace: true });
  };

  const handleUpload = async () => {
    if (!photos.length) return alert("Please add at least one image (different angles help verification).");
    if (!title.trim()) return alert("Please enter a title.");
    if (!category) return alert("Please select a category.");
    if (!model.trim()) return alert("Please enter model details.");
    if (!purchaseYear.trim()) return alert("Please enter purchase year.");
    if (!condition) return alert("Please select condition.");
    if (!pickupAddress.trim()) return alert("Please enter pickup address.");
    const phoneDigits = contactPhone.replace(/\D/g, "");
    if (phoneDigits.length < 10)
      return alert("Please enter a valid contact phone (at least 10 digits) for pickup coordination.");

    const currentYear = new Date().getFullYear();
    const parsedYear = Number(purchaseYear);
    if (
      Number.isNaN(parsedYear) ||
      purchaseYear.length !== 4 ||
      parsedYear < 1980 ||
      parsedYear > currentYear
    ) {
      return alert(`Please enter a valid year between 1980 and ${currentYear}.`);
    }

    try {
      const imageDataUrls = await Promise.all(photos.map((p) => readAsDataURL(p.file)));
      const angleNote = photos
        .map((p, i) => `${p.angle}: image ${i + 1}`)
        .join("; ");
      const { data } = await axios.post(`${API_BASE_URL}/api/uploads`, {
        userId: user?._id || undefined,
        uploaderName: user?.name || "Unknown User",
        uploaderEmail: user?.email || "",
        title: title.trim(),
        category,
        model: model.trim(),
        purchaseYear: parsedYear,
        condition,
        pickupAddress: pickupAddress.trim(),
        contactPhone: phoneDigits,
        description: `Category: ${category} | Model: ${model.trim()} | Purchased: ${parsedYear} | Condition: ${condition}${notes.trim() ? ` | Notes: ${notes.trim()}` : ""} | Photos: ${angleNote}`,
        image: imageDataUrls[0] || "",
        images: imageDataUrls,
      });
      photos.forEach((p) => {
        if (p.preview) URL.revokeObjectURL(p.preview);
      });
      setPhotos([]);
      setTitle("");
      setCategory("");
      setModel("");
      setPurchaseYear("");
      setCondition("");
      setNotes("");
      setPickupAddress("");
      setContactPhone("");
      setLastUploadedId(data?._id || null);
      setLastAiItem(null);
      alert("Upload successful. You can run AI insight below, or go to My Listings.");
    } catch (err) {
      alert(err?.response?.data?.message || "Upload failed. Please try again.");
    }
  };

  const handleAiInsight = async () => {
    if (!lastUploadedId) return alert("Upload an item first.");
    const token = user?.token;
    if (!token) return alert("Please login again.");
    setAiLoading(true);
    try {
      const { data } = await axios.post(
        `${API_BASE_URL}/api/uploads/${lastUploadedId}/ai-insight`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setLastAiItem(data);
    } catch (err) {
      alert(err?.response?.data?.message || "AI insight failed.");
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-base-200">
      {/* ✅ HEADER (like other pages) */}
      <div className="navbar bg-base-100 shadow-sm px-4 md:px-8">
        <div className="flex-1 flex items-center gap-3">
          {/* Logo bubble */}
          <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center text-lg">
            ♻️
          </div>
          <div>
            <div className="text-lg font-extrabold leading-5">ScrapRoute</div>
            <div className="text-xs opacity-70">E-Waste Management</div>
          </div>
        </div>

        <div className="flex-none flex items-center gap-3">
          <div className="hidden sm:block text-sm">
            <span className="opacity-70">Welcome, </span>
            <span className="font-bold">{user?.name || user?.email || "User"}</span>
          </div>
          <button className="btn btn-sm btn-error text-white" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>

      {/* ✅ MAIN CONTENT */}
      <div className="max-w-3xl mx-auto p-4 md:p-8">
        {/* Title block */}
        <div className="mb-6">
          <h1 className="text-3xl font-extrabold text-center mb-2">Upload E-Waste</h1>
          <p className="text-center text-gray-600">
            Upload photos and item details for e-waste collection
          </p>
        </div>

        {/* Upload Card */}
        <div className="card bg-base-100 shadow-md border border-base-300">
          <div className="card-body">
            <div className="mb-2">
              <h2 className="text-lg font-bold">Item Details</h2>
              <p className="text-sm opacity-70">
                Provide the e-waste information manually.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="form-control">
                <label className="label">
                  <span className="label-text font-semibold">Title</span>
                </label>
                <input
                  type="text"
                  className="input input-bordered w-full"
                  placeholder="e.g. Dell Laptop"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div className="form-control">
                <label className="label">
                  <span className="label-text font-semibold">Category</span>
                </label>
                <select
                  className="select select-bordered w-full"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="">Select category</option>
                  {categoryOptions.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-control md:col-span-2">
                <label className="label">
                  <span className="label-text font-semibold">Model</span>
                </label>
                <input
                  type="text"
                  className="input input-bordered w-full"
                  placeholder="e.g. Inspiron 15, broken screen, charger missing"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                />
              </div>

              <div className="form-control">
                <label className="label">
                  <span className="label-text font-semibold">Year Purchased</span>
                </label>
                <input
                  type="number"
                  className="input input-bordered w-full"
                  placeholder="e.g. 2021"
                  value={purchaseYear}
                  onChange={(e) => setPurchaseYear(e.target.value)}
                />
              </div>

              <div className="form-control">
                <label className="label">
                  <span className="label-text font-semibold">Condition</span>
                </label>
                <select
                  className="select select-bordered w-full"
                  value={condition}
                  onChange={(e) => setCondition(e.target.value)}
                >
                  <option value="">Select condition</option>
                  {conditionOptions.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-control md:col-span-2">
                <label className="label">
                  <span className="label-text font-semibold">Pickup Address</span>
                </label>
                <textarea
                  className="textarea textarea-bordered w-full min-h-24"
                  placeholder="Full address where the item can be collected"
                  value={pickupAddress}
                  onChange={(e) => setPickupAddress(e.target.value)}
                />
              </div>

              <div className="form-control md:col-span-2">
                <label className="label">
                  <span className="label-text font-semibold">Contact Phone</span>
                </label>
                <input
                  type="tel"
                  className="input input-bordered w-full"
                  placeholder="Mobile number for calls when agent arrives"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                />
              </div>

              <div className="form-control md:col-span-2">
                <label className="label">
                  <span className="label-text font-semibold">Additional Notes (Optional)</span>
                </label>
                <textarea
                  className="textarea textarea-bordered w-full min-h-24"
                  placeholder="Add any extra details like damage, missing parts, or usage history"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </div>

            <div className="mt-2 mb-1">
              <h2 className="text-lg font-bold">Upload images (multiple angles)</h2>
              <p className="text-sm opacity-70">
                Add photos from the front, back, sides, or top so reviewers can see the item clearly.
                You can select several files at once or browse again to add more.
              </p>
            </div>

            <label className="border-2 border-dashed border-base-300 rounded-2xl p-6 flex gap-4 items-center cursor-pointer hover:bg-base-200 transition">
              <span className="text-3xl">📷</span>
              <div>
                <p className="font-extrabold">Browse images</p>
                <p className="text-sm opacity-70">JPG / PNG · multi-select supported</p>
              </div>

              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={handlePick}
              />
            </label>

            {photos.length > 0 && (
              <div className="mt-4 space-y-3">
                <p className="text-sm font-bold">Preview &amp; angle</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {photos.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-2xl border border-base-300 overflow-hidden bg-base-200/50"
                    >
                      <img
                        src={p.preview}
                        alt={p.angle}
                        className="w-full h-40 object-cover"
                      />
                      <div className="p-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <label className="text-xs font-semibold opacity-80 shrink-0">View / angle</label>
                        <select
                          className="select select-bordered select-sm w-full sm:max-w-[11rem]"
                          value={p.angle}
                          onChange={(e) => setPhotoAngle(p.id, e.target.value)}
                        >
                          {ANGLE_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm text-error"
                          onClick={() => removePhoto(p.id)}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button className="btn btn-success w-full mt-5" onClick={handleUpload}>
              Upload
            </button>

            {(lastUploadedId || lastAiItem) && (
              <div className="mt-6 rounded-2xl border border-base-300 bg-base-200/40 p-4 space-y-3">
                <div className="font-bold">AI Insight</div>
                <p className="text-sm opacity-70">
                  Price prediction and risk assessment for your item (saved to your listing in MongoDB).
                </p>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={!lastUploadedId || aiLoading}
                  onClick={handleAiInsight}
                >
                  {aiLoading ? "Analyzing…" : "Run AI Prediction"}
                </button>
                {lastAiItem?.aiSummary ? (
                  <div className="text-sm space-y-1 rounded-xl bg-base-100 p-3 border border-base-300">
                    <div>
                      <span className="opacity-70">Risk: </span>
                      <span className="font-bold capitalize">{lastAiItem.aiRiskLevel || "—"}</span>
                      {lastAiItem.aiRiskScore != null ? (
                        <span className="opacity-80"> ({lastAiItem.aiRiskScore}/100)</span>
                      ) : null}
                    </div>
                    <div>
                      <span className="opacity-70">Predicted Price (INR): </span>
                      <span className="font-bold">₹{lastAiItem.aiPredictedPrice ?? "—"}</span>
                    </div>
                    <p className="opacity-90 mt-1">{lastAiItem.aiSummary}</p>
                  </div>
                ) : null}
                <button
                  type="button"
                  className="btn btn-outline btn-sm w-full"
                  onClick={() => navigate("/seller/listings")}
                >
                  Go to My Listings
                </button>
              </div>
            )}

            <p className="text-xs opacity-60 mt-3">
              Tip: Include the front plus at least one side or the back for faster verification.
            </p>
          </div>
        </div>

        {/* ✅ FOOTER (like other pages) */}
        <div className="mt-10 text-center text-xs opacity-60">
          © {new Date().getFullYear()} ScrapRoute · Built for E-Waste Management
        </div>
      </div>
    </div>
  );
}
