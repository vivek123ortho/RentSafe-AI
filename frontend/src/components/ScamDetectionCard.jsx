import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { FiShield, FiAlertTriangle, FiCheckCircle, FiInfo } from "react-icons/fi";
import { aiService } from "../services/aiService";

const RISK_STYLES = {
  Low: { color: "#10b981", bg: "bg-green-500/10", icon: FiCheckCircle },
  Medium: { color: "#f59e0b", bg: "bg-amber-500/10", icon: FiAlertTriangle },
  High: { color: "#ef4444", bg: "bg-red-500/10", icon: FiAlertTriangle },
};

const ScamDetectionCard = ({ property }) => {
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!property) return;
    const run = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await aiService.scamDetection({
          rent: property.price,
          deposit: property.deposit,
          description: property.description,
          area: property.area,
          city: property.city,
          ownerInfo: property.owner?.name ? `${property.owner.name} (${property.owner.phone || property.owner.email})` : undefined,
          propertyId: property._id,
        });
        setAnalysis(res.analysis);
      } catch (err) {
        setError(err.response?.data?.message || "AI scam analysis is temporarily unavailable");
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

  const style = RISK_STYLES[analysis.riskLevel] || RISK_STYLES.Medium;
  const RiskIcon = style.icon;

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-5 sm:p-6">
      <div className="card-header-row">
        <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary-500 to-ai-500 flex items-center justify-center flex-shrink-0">
          <FiShield className="text-white" size={16} />
        </div>
        <h3 className="font-semibold">AI Scam Analysis</h3>
      </div>

      <div className={`flex items-center gap-3 p-4 rounded-xl mb-4 ${style.bg}`}>
        <RiskIcon size={28} style={{ color: style.color }} className="flex-shrink-0" />
        <div>
          <p className="text-xs text-gray-500 dark:text-gray-400">Scam Probability</p>
          <p className="text-xl font-bold" style={{ color: style.color }}>
            {analysis.scamProbability}% <span className="text-sm font-medium">({analysis.riskLevel} Risk)</span>
          </p>
        </div>
      </div>

      {analysis.reasons?.length > 0 && (
        <div className="mb-3">
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">Key Findings</p>
          <ul className="text-sm space-y-1.5">
            {analysis.reasons.map((r, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-primary-500 mt-1">•</span> {r}
              </li>
            ))}
          </ul>
        </div>
      )}

      {analysis.missingInformation?.length > 0 && (
        <div className="mb-3">
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">Missing Information</p>
          <ul className="text-sm space-y-1.5 text-amber-600 dark:text-amber-400">
            {analysis.missingInformation.map((m, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="mt-1">•</span> {m}
              </li>
            ))}
          </ul>
        </div>
      )}

      {analysis.negotiationTips?.length > 0 && (
        <div className="mb-3">
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">Negotiation Tips</p>
          <ul className="text-sm space-y-1.5">
            {analysis.negotiationTips.map((t, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-primary-500 mt-1">•</span> {t}
              </li>
            ))}
          </ul>
        </div>
      )}

      {analysis.recommendation && (
        <p className="text-sm italic text-gray-600 dark:text-gray-300 border-t border-gray-100 dark:border-gray-800 pt-3 mt-3">
          {analysis.recommendation}
        </p>
      )}

      <p className="text-xs text-gray-400 mt-3">AI-generated analysis — use your own judgement alongside this.</p>
    </motion.div>
  );
};

export default ScamDetectionCard;
