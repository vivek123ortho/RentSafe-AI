import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { useState } from "react";
import { FiAlertTriangle, FiCheckCircle } from "react-icons/fi";
import { propertyService } from "../services/propertyService";
import { aiService } from "../services/aiService";
import LocationPicker from "../components/LocationPicker";

const AddProperty = () => {
  const { register, handleSubmit, setValue, formState: { errors } } = useForm({
    defaultValues: {
      genderPreference: "any",
      furnished: "unfurnished",
      waterSupply: "24x7",
    },
  });
  const navigate = useNavigate();
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [imageAnalysis, setImageAnalysis] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      const {
        furnished, parking, petFriendly, wifi, waterSupply, powerBackup, lift, security,
        nearCollege, nearMetro, nearBusStop,
        ...rest
      } = data;

      const payload = {
        ...rest,
        amenities: { furnished, parking, petFriendly, wifi, waterSupply, powerBackup, lift, security },
        nearby: { college: nearCollege, metro: nearMetro, busStop: nearBusStop },
      };

      const res = await propertyService.create(payload, images);
      toast.success("Property listed successfully!");
      navigate(`/properties/${res.property._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to list property");
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyzeImages = async () => {
    if (images.length === 0) {
      toast.error("Select at least one photo first");
      return;
    }
    setAnalyzing(true);
    setImageAnalysis(null);
    try {
      const res = await aiService.analyzeImageFiles(images);
      setImageAnalysis(res.analysis);
    } catch (err) {
      toast.error(err.response?.data?.message || "Photo analysis is temporarily unavailable");
    } finally {
      setAnalyzing(false);
    }
  };

  const inputClass =
    "w-full px-4 py-3 rounded-xl bg-white/50 dark:bg-black/20 border border-white/20 focus:outline-none focus:ring-2 focus:ring-primary-500";

  return (
    <div className="min-h-screen p-6 max-w-3xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-8">
        <h1 className="text-2xl font-bold mb-1">List a New Property</h1>
        <p className="text-gray-500 dark:text-gray-400 mb-6 text-sm">
          Fill in the details below — accurate info helps our AI verify your listing faster
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <input placeholder="Property title" className={inputClass} {...register("title", { required: "Title is required" })} />
          {errors.title && <p className="text-red-500 text-xs">{errors.title.message}</p>}

          <textarea placeholder="Description" rows={4} className={inputClass} {...register("description", { required: "Description is required" })} />
          {errors.description && <p className="text-red-500 text-xs">{errors.description.message}</p>}

          <div className="grid grid-cols-2 gap-4">
            <input type="number" placeholder="Monthly rent (₹)" className={inputClass} {...register("price", { required: "Rent is required" })} />
            <input type="number" placeholder="Security deposit (₹)" className={inputClass} {...register("deposit", { required: "Deposit is required" })} />
          </div>

          <input placeholder="Full address" className={inputClass} {...register("address", { required: "Address is required" })} />

          <div className="grid grid-cols-2 gap-4">
            <input placeholder="City" className={inputClass} {...register("city", { required: "City is required" })} />
            <input placeholder="Area / locality" className={inputClass} {...register("area", { required: "Area is required" })} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <input placeholder="State (optional)" className={inputClass} {...register("state")} />
            <select className={inputClass} {...register("propertyType")}>
              <option value="apartment">Apartment</option>
              <option value="independent_house">Independent House</option>
              <option value="villa">Villa</option>
              <option value="pg">PG</option>
              <option value="studio">Studio</option>
              <option value="other">Other</option>
            </select>
          </div>

          <LocationPicker
            onLocationChange={({ lat, lng }) => {
              setValue("latitude", lat, { shouldValidate: true });
              setValue("longitude", lng, { shouldValidate: true });
            }}
          />
          <input type="hidden" {...register("latitude", { required: "Please select a location on the map" })} />
          <input type="hidden" {...register("longitude", { required: "Please select a location on the map" })} />
          {errors.latitude && <p className="text-red-500 text-xs -mt-3">{errors.latitude.message}</p>}

          <div className="grid grid-cols-3 gap-4">
            <input type="number" placeholder="BHK (0 = 1RK)" className={inputClass} {...register("bhk", { required: true })} />
            <input type="number" placeholder="Bedrooms" className={inputClass} {...register("bedrooms", { required: true })} />
            <input type="number" placeholder="Bathrooms" className={inputClass} {...register("bathrooms", { required: true })} />
          </div>

          <input type="number" placeholder="Room size (sqft, optional)" className={inputClass} {...register("roomSizeSqft")} />

          <select className={inputClass} {...register("genderPreference")}>
            <option value="any">Gender preference: Any</option>
            <option value="male">Male only</option>
            <option value="female">Female only</option>
          </select>

          <div>
            <h3 className="font-medium mb-2 text-sm">Amenities</h3>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <label className="flex items-center gap-2"><input type="checkbox" {...register("parking")} /> Parking</label>
              <label className="flex items-center gap-2"><input type="checkbox" {...register("petFriendly")} /> Pet friendly</label>
              <label className="flex items-center gap-2"><input type="checkbox" {...register("wifi")} /> WiFi</label>
              <label className="flex items-center gap-2"><input type="checkbox" {...register("powerBackup")} /> Power backup</label>
              <label className="flex items-center gap-2"><input type="checkbox" {...register("lift")} /> Lift</label>
              <label className="flex items-center gap-2"><input type="checkbox" {...register("security")} /> Security guard</label>
            </div>
            <select className={`${inputClass} mt-2`} {...register("furnished")}>
              <option value="unfurnished">Unfurnished</option>
              <option value="semi-furnished">Semi-furnished</option>
              <option value="furnished">Fully furnished</option>
            </select>
          </div>

          <div>
            <h3 className="font-medium mb-2 text-sm">Nearby</h3>
            <div className="grid grid-cols-3 gap-2 text-sm">
              <label className="flex items-center gap-2"><input type="checkbox" {...register("nearCollege")} /> College</label>
              <label className="flex items-center gap-2"><input type="checkbox" {...register("nearMetro")} /> Metro</label>
              <label className="flex items-center gap-2"><input type="checkbox" {...register("nearBusStop")} /> Bus stop</label>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Property photos (up to 10)</label>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                setImages(Array.from(e.target.files));
                setImageAnalysis(null);
              }}
              className={inputClass}
            />
            {images.length > 0 && (
              <div className="mt-2 flex items-center gap-3">
                <p className="text-xs text-gray-500">{images.length} image(s) selected</p>
                <button
                  type="button"
                  onClick={handleAnalyzeImages}
                  disabled={analyzing}
                  className="text-xs px-3 py-1.5 rounded-lg border border-primary-500 text-primary-500 font-medium hover:bg-primary-50 dark:hover:bg-primary-500/10 transition"
                >
                  {analyzing ? "Analyzing..." : "Analyze Photos with AI"}
                </button>
              </div>
            )}

            {imageAnalysis && (
              <div className="mt-3 p-3 rounded-xl bg-white/40 dark:bg-black/20 text-sm">
                <div className="flex items-center gap-2 mb-2">
                  {imageAnalysis.overallQuality === "Good" ? (
                    <FiCheckCircle className="text-green-500" size={16} />
                  ) : (
                    <FiAlertTriangle className="text-amber-500" size={16} />
                  )}
                  <span className="font-medium">Overall quality: {imageAnalysis.overallQuality}</span>
                </div>
                <p className="text-gray-600 dark:text-gray-300 mb-2">{imageAnalysis.summary}</p>
                {imageAnalysis.images?.some((img) => img.issues?.length > 0) && (
                  <ul className="space-y-1 text-xs text-gray-500 dark:text-gray-400">
                    {imageAnalysis.images.map((img) =>
                      img.issues?.length > 0 ? (
                        <li key={img.index}>
                          Photo {img.index + 1}: {img.issues.join(", ")}
                          {img.isLikelyStockOrFake && " ⚠️ may not be an authentic photo of this unit"}
                        </li>
                      ) : null
                    )}
                  </ul>
                )}
              </div>
            )}
          </div>

          <button type="submit" disabled={loading} className="btn-gradient w-full">
            {loading ? "Publishing..." : "Publish Listing"}
          </button>
        </form>
      </motion.div>
    </div>
  );
};

export default AddProperty;
