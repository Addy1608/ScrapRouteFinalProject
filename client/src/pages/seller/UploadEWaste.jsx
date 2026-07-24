import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { addItem } from "../../utils/localDb";

function makeId() {
  // readable local ID like ITEM-AB12CD
  const part = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `ITEM-${part}`;
}

export default function UploadEWaste() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    category: "",
    model: "",
    year: "",
    condition: "Good",
    pickupAddress: "",
    description: "",
  });

  const [preview, setPreview] = useState("");
  const [imageBase64, setImageBase64] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) =>
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const handlePick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select a JPG/PNG image.");
      return;
    }

    // optional size limit to keep storage safe
    if (file.size > 2 * 1024 * 1024) {
      alert("Please upload an image smaller than 2MB.");
      return;
    }

    setPreview(URL.createObjectURL(file));

    const reader = new FileReader();
    reader.onloadend = () => setImageBase64(reader.result);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    if (!imageBase64) return alert("Please upload an image.");
    if (!form.category || !form.model || !form.year || !form.description) {
      return alert("Please fill all fields.");
    }

    setLoading(true);

    try {
      // local item object
      const item = {
        id: makeId(),
        title: `${form.category} - ${form.model}`,
        category: form.category,
        model: form.model,
        year: form.year,
        condition: form.condition,
        pickupAddress: form.pickupAddress,
        description: form.description,
        image: imageBase64,
        status: "Pending", // local status flow
        createdAt: new Date().toISOString(),
      };

      
      addItem(item);

      alert(`Upload successful ✅\nItem ID: ${item.id}`);

      // go to My Listings
      navigate("/seller/listings", { replace: true });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-base-200">
      <div className="max-w-4xl mx-auto p-4 md:p-8">
        <div className="card bg-base-100 border border-base-300 shadow-sm">
          <div className="card-body space-y-4">
            <div className="card-title">Upload E-Waste</div>

            <select
              name="category"
              value={form.category}
              onChange={handleChange}
              className="select select-bordered w-full"
            >
              <option value="">Select Category</option>
              <option>TV</option>
              <option>Laptop</option>
              <option>Charger</option>
              <option>Mobile Phone</option>
              <option>Battery</option>
              <option>Mouse</option>
              <option>Keyboard</option>
            </select>

            <div className="grid md:grid-cols-2 gap-3">
              <input
                name="model"
                value={form.model}
                onChange={handleChange}
                className="input input-bordered w-full"
                placeholder="Model"
              />

              <input
                name="year"
                value={form.year}
                onChange={handleChange}
                type="number"
                className="input input-bordered w-full"
                placeholder="Year of Purchase"
              />
            </div>

            <select
              name="condition"
              value={form.condition}
              onChange={handleChange}
              className="select select-bordered w-full"
            >
              <option>Good</option>
              <option>Poor</option>
              <option>Very Poor</option>
            </select>
            <input
              name="pickupAddress"
              value={form.pickupAddress}
              onChange={handleChange}
              className="input input-bordered w-full"
              placeholder="Pickup Address (e.g., Kaloor, Kochi, Kerala)"
            />

            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              className="textarea textarea-bordered w-full"
              placeholder="Description"
            />

            <label className="border-2 border-dashed border-base-300 rounded-2xl p-5 flex gap-4 items-center cursor-pointer hover:bg-base-200 transition">
              <span className="text-3xl">📷</span>
              <div>
                <div className="font-extrabold">Browse Image</div>
                <div className="text-sm opacity-70">JPG / PNG supported</div>
              </div>
              <input type="file" accept="image/*" className="hidden" onChange={handlePick} />
            </label>

            {preview && (
              <img
                src={preview}
                alt="preview"
                className="rounded-2xl border border-base-300 max-h-72 object-cover w-full"
              />
            )}

            <button
              className="btn btn-success w-full"
              onClick={handleSubmit}
              disabled={loading}
            >
              {loading ? "Saving..." : "Add Item"}
            </button>
          </div>
        </div>

        <div className="mt-10 text-center text-xs opacity-60">
          © {new Date().getFullYear()} ScrapRoute · Built for E-Waste Management
        </div>
      </div>
    </div>
  );
}
