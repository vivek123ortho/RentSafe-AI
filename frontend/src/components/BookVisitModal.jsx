import { useState } from "react";
import { useForm } from "react-hook-form";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import { FiX, FiCalendar, FiClock } from "react-icons/fi";
import { bookingService } from "../services/bookingService";

const BookVisitModal = ({ property, isOpen, onClose }) => {
  const { register, handleSubmit, reset, formState: { errors } } = useForm();
  const [submitting, setSubmitting] = useState(false);

  const today = new Date().toISOString().split("T")[0];

  const onSubmit = async (data) => {
    setSubmitting(true);
    try {
      await bookingService.create({
        propertyId: property._id,
        visitDate: data.visitDate,
        visitTime: data.visitTime,
        message: data.message,
      });
      toast.success("Visit request sent to the owner!");
      reset();
      onClose();
    } catch (err) {
      // Distinguish a real network failure from a server-returned error message
      if (!err.response) {
        toast.error("Network error — check your connection and try again");
      } else {
        toast.error(err.response?.data?.message || "Failed to send visit request");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
          />
          {/*
            The modal centers via a flexbox wrapper (which respects viewport
            bounds) rather than transform-based centering, and the inner card
            caps its own height with max-h-[90vh] overflow-y-auto — so long
            content scrolls WITHIN the modal and the submit button is always
            reachable regardless of screen size.
          */}
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ type: "spring", stiffness: 300, damping: 28 }}
              className="glass-card !bg-white dark:!bg-gray-900 w-full max-w-md max-h-[90vh] overflow-y-auto p-6 sm:p-7 my-auto shadow-premium-lg"
            >
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center flex-shrink-0">
                    <FiCalendar className="text-white" size={18} />
                  </div>
                  <h3 className="font-semibold text-lg">Book a Visit</h3>
                </div>
                <button
                  onClick={onClose}
                  className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 active:scale-90 transition-all"
                  aria-label="Close"
                >
                  <FiX size={20} />
                </button>
              </div>

              <p className="text-sm text-gray-500 dark:text-gray-400 mb-5 truncate">{property?.title}</p>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div>
                  <label className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5 flex items-center gap-1.5">
                    <FiCalendar size={13} /> Preferred date
                  </label>
                  <input
                    type="date"
                    min={today}
                    className="input-field"
                    {...register("visitDate", { required: "Please select a date" })}
                  />
                  {errors.visitDate && <p className="text-red-500 text-xs mt-1.5">{errors.visitDate.message}</p>}
                </div>

                <div>
                  <label className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5 flex items-center gap-1.5">
                    <FiClock size={13} /> Preferred time
                  </label>
                  <input
                    type="time"
                    className="input-field"
                    {...register("visitTime", { required: "Please select a time" })}
                  />
                  {errors.visitTime && <p className="text-red-500 text-xs mt-1.5">{errors.visitTime.message}</p>}
                </div>

                <div>
                  <label className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5 block">
                    Message to owner (optional)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Anything you'd like the owner to know..."
                    className="input-field resize-none"
                    {...register("message")}
                  />
                </div>

                {/*
                  The submit button is a normal in-flow element at the bottom
                  of a scrollable form, so it's always reachable by scrolling
                  the modal card — never dependent on viewport height.
                */}
                <button type="submit" disabled={submitting} className="btn-brand w-full active:scale-[0.98]">
                  {submitting ? "Sending request..." : "Send Visit Request"}
                </button>
              </form>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
};

export default BookVisitModal;
