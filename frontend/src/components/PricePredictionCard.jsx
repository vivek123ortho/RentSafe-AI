import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { FiTrendingUp, FiTrendingDown, FiMinus, FiInfo } from "react-icons/fi";
import { aiService } from "../services/aiService";

const VERDICT_META = {
  Underpriced: { color: "#10b981", icon: FiTrendingDown },
  Fair: { color: "#3366ff", icon: FiMinus },
  Overpriced: { color: "#ef4444", icon: FiTrendingUp },
};

const PricePredictionCard = ({ property }) => {
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!property) return;
    const run = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await aiService.pricePrediction({
          city: property.city,
          area: property.area,
          bhk: property.bhk,
          roomSizeSqft: property.roomSizeSqft,
          amenities: property.amenities,
          listedRent: property.price,
          propertyId: property._id,
        });
        setAnalysis(res.analysis);
      } catch (err) {
        setError(err.response?.data?.message || "AI price prediction is temporarily unavailable");
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [property?._id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) {
    return (
      <div className="glass-card p-5">
        <div className="skeleton h-5 w-40 mb-3" />
        <div className="skeleton h-16 w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass-card p-5 text-sm text-gray-500 dark:text-gray-400 flex items-center gap-2">
        <FiInfo size={16} /> {error}
      </div>
    );
  }

  if (!analysis) return null;

  const meta = VERDICT_META[analysis.verdict] || VERDICT_META.Fair;
  const VerdictIcon = meta.icon;
  const diff = analysis.differencePercent;

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-5 sm:p-6">
      <div className="card-header-row">
        <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary-500 to-ai-500 flex items-center justify-center flex-shrink-0">
          <FiTrendingUp className="text-white" size={16} />
        </div>
        <h3 className="font-semibold">AI Price Check</h3>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="p-3.5 rounded-xl bg-white/50 dark:bg-black/20 border border-white/20 dark:border-white/5 text-center">
          <p className="text-xs text-gray-500 dark:text-gray-400">Market Estimate</p>
          <p className="text-lg font-bold">₹{analysis.marketRent?.toLocaleString()}</p>
        </div>
        <div className="p-3.5 rounded-xl bg-white/50 dark:bg-black/20 border border-white/20 dark:border-white/5 text-center">
          <p className="text-xs text-gray-500 dark:text-gray-400">Listed Rent</p>
          <p className="text-lg font-bold">₹{analysis.listedRent?.toLocaleString()}</p>
        </div>
      </div>

      <div className="flex items-center gap-2 mb-3" style={{ color: meta.color }}>
        <VerdictIcon size={20} />
        <span className="font-semibold">
          {analysis.verdict}
          {diff !== undefined && diff !== 0 && ` (${diff > 0 ? "+" : ""}${diff}%)`}
        </span>
      </div>

      {analysis.reasoning && (
        <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{analysis.reasoning}</p>
      )}

      <p className="text-xs text-gray-400 mt-3">AI-generated estimate based on typical market rates.</p>
    </motion.div>
  );
};

export default PricePredictionCard;
