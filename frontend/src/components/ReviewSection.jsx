import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { FiStar, FiThumbsUp, FiFlag, FiTrash2, FiMessageSquare } from "react-icons/fi";
import { reviewService } from "../services/reviewService";
import { aiService } from "../services/aiService";
import { useAuth } from "../context/AuthContext";

const StarInput = ({ value, onChange }) => (
  <div className="flex gap-1">
    {[1, 2, 3, 4, 5].map((star) => (
      <button
        key={star}
        type="button"
        onClick={() => onChange(star)}
        className="focus:outline-none"
      >
        <FiStar
          size={22}
          className={star <= value ? "fill-amber-400 text-amber-400" : "text-gray-300 dark:text-gray-600"}
        />
      </button>
    ))}
  </div>
);

/** Distinguishes a real network failure (no response received at all) from a server-returned error message. */
const getErrorMessage = (err, fallback) => {
  if (!err.response) return "Network error — check your connection and try again";
  return err.response?.data?.message || fallback;
};

const ReviewSection = ({ propertyId }) => {
  const { user, isAuthenticated } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [summary, setSummary] = useState({ totalReviews: 0, averageRating: 0, ratingBreakdown: {} });
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [rating, setRating] = useState(5);
  const [images, setImages] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [aiSummary, setAiSummary] = useState(null);
  const [summarizing, setSummarizing] = useState(false);
  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  const fetchReviews = async () => {
    setLoading(true);
    try {
      const res = await reviewService.getByProperty(propertyId);
      setReviews(res.reviews);
      setSummary(res.summary);
    } catch {
      toast.error("Failed to load reviews");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
    setAiSummary(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propertyId]);

  const onSubmit = async (data) => {
    setSubmitting(true);
    try {
      await reviewService.create({ propertyId, rating, comment: data.comment }, images);
      toast.success("Review submitted!");
      reset();
      setImages([]);
      setRating(5);
      setShowForm(false);
      fetchReviews();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to submit review"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleLike = async (reviewId) => {
    if (!isAuthenticated) {
      toast.error("Log in to like reviews");
      return;
    }
    try {
      const res = await reviewService.toggleLike(reviewId);
      setReviews((prev) =>
        prev.map((r) => (r._id === reviewId ? { ...r, likeCount: res.likeCount } : r))
      );
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update like"));
    }
  };

  const handleReport = async (reviewId) => {
    if (!isAuthenticated) {
      toast.error("Log in to report reviews");
      return;
    }
    try {
      await reviewService.report(reviewId);
      toast.success("Review reported. Thank you.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to report review"));
    }
  };

  const handleDelete = async (reviewId) => {
    try {
      await reviewService.delete(reviewId);
      toast.success("Review deleted");
      fetchReviews();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to delete review"));
    }
  };

  const handleSummarize = async () => {
    setSummarizing(true);
    try {
      const res = await aiService.reviewSummary(reviews.map((r) => r.comment));
      setAiSummary(res.analysis);
    } catch (err) {
      toast.error(err.response?.data?.message || "AI summary is temporarily unavailable");
    } finally {
      setSummarizing(false);
    }
  };

  const userHasReviewed = reviews.some((r) => r.user?._id === user?._id);

  return (
    <div className="glass-card p-5 sm:p-6">
      <div className="flex items-center justify-between mb-5">
        <div className="card-header-row !mb-0">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center flex-shrink-0">
            <FiMessageSquare className="text-white" size={16} />
          </div>
          <h3 className="font-semibold">Reviews ({summary.totalReviews})</h3>
        </div>
        {summary.totalReviews > 0 && (
          <div className="flex items-center gap-1 bg-amber-50 dark:bg-amber-500/10 px-2.5 py-1 rounded-full">
            <FiStar size={14} className="fill-amber-400 text-amber-400" />
            <span className="font-semibold text-sm">{summary.averageRating}</span>
          </div>
        )}
      </div>

      {summary.totalReviews >= 2 && (
        <div className="mb-5">
          {!aiSummary ? (
            <button onClick={handleSummarize} disabled={summarizing} className="btn-outline">
              {summarizing ? "Summarizing..." : "✨ AI Summary of Reviews"}
            </button>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-4 rounded-xl bg-gradient-to-br from-primary-50 to-secondary-50 dark:from-primary-500/10 dark:to-secondary-500/10 text-sm border border-primary-100 dark:border-primary-500/10"
            >
              <p className="mb-2">{aiSummary.summary}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Overall sentiment: <span className="font-medium">{aiSummary.overallSentiment}</span>
              </p>
            </motion.div>
          )}
        </div>
      )}

      {isAuthenticated && !userHasReviewed && (
        <div className="mb-5">
          {!showForm ? (
            <button
              onClick={() => setShowForm(true)}
              className="text-sm text-primary-500 font-medium hover:underline flex items-center gap-1.5"
            >
              <FiMessageSquare size={14} /> Write a review
            </button>
          ) : (
            <motion.form
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              onSubmit={handleSubmit(onSubmit)}
              className="p-4 rounded-xl bg-white/50 dark:bg-black/20 border border-white/20 dark:border-white/5 space-y-3"
            >
              <StarInput value={rating} onChange={setRating} />
              <textarea
                placeholder="Share your experience with this property..."
                rows={3}
                className="input-field !py-2.5 text-sm resize-none"
                {...register("comment", { required: "Please write a comment" })}
              />
              {errors.comment && <p className="text-red-500 text-xs">{errors.comment.message}</p>}
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setImages(Array.from(e.target.files))}
                className="text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-primary-50 file:text-primary-600 dark:file:bg-primary-500/10 dark:file:text-primary-400"
              />
              <div className="flex gap-2">
                <button type="submit" disabled={submitting} className="btn-brand !py-2 !px-4 text-sm active:scale-[0.98]">
                  {submitting ? "Submitting..." : "Submit Review"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="text-sm px-4 py-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </motion.form>
          )}
        </div>
      )}

      {loading ? (
        <div className="space-y-2">
          <div className="skeleton h-16 w-full" />
          <div className="skeleton h-16 w-full" />
        </div>
      ) : reviews.length === 0 ? (
        <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-8">
          No reviews yet — be the first to share your experience.
        </p>
      ) : (
        <div className="space-y-4">
          {reviews.map((review, i) => (
            <motion.div
              key={review._id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: Math.min(i * 0.05, 0.3) }}
              className="border-b border-gray-100 dark:border-gray-800 pb-4 last:border-0"
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2.5">
                  <div className="avatar-initials !w-8 !h-8 !text-xs">
                    {(review.user?.name || "?")[0].toUpperCase()}
                  </div>
                  <div>
                    <p className="font-medium text-sm">{review.user?.name || "Anonymous"}</p>
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <FiStar
                          key={s}
                          size={11}
                          className={s <= review.rating ? "fill-amber-400 text-amber-400" : "text-gray-300 dark:text-gray-600"}
                        />
                      ))}
                    </div>
                  </div>
                </div>
                {review.user?._id === user?._id && (
                  <button
                    onClick={() => handleDelete(review._id)}
                    className="text-gray-400 hover:text-red-500 p-1 rounded-lg hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
                    aria-label="Delete review"
                  >
                    <FiTrash2 size={14} />
                  </button>
                )}
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-300 mb-2 leading-relaxed">{review.comment}</p>
              {review.images?.length > 0 && (
                <div className="flex gap-2 mb-2 overflow-x-auto">
                  {review.images.map((img, idx) => (
                    <img key={idx} src={img.url} alt="" className="w-16 h-16 object-cover rounded-lg flex-shrink-0" />
                  ))}
                </div>
              )}
              <div className="flex items-center gap-4 text-xs text-gray-400">
                <button onClick={() => handleLike(review._id)} className="flex items-center gap-1 hover:text-primary-500 transition-colors">
                  <FiThumbsUp size={12} /> {review.likes?.length || review.likeCount || 0}
                </button>
                <button onClick={() => handleReport(review._id)} className="flex items-center gap-1 hover:text-red-500 transition-colors">
                  <FiFlag size={12} /> Report
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ReviewSection;
