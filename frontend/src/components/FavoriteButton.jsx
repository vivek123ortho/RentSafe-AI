import { useState } from "react";
import { FiHeart } from "react-icons/fi";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import { useFavorites } from "../context/FavoritesContext";

/**
 * `size` controls icon size; `variant="overlay"` renders a circular button
 * meant to sit on top of an image (PropertyCard); `variant="inline"` renders
 * a plain icon button meant to sit inline with other controls (PropertyDetails).
 */
const FavoriteButton = ({ propertyId, size = 18, variant = "overlay" }) => {
  const { isAuthenticated } = useAuth();
  const { isFavorited, toggleFavorite } = useFavorites();
  const [busy, setBusy] = useState(false);
  const favorited = isFavorited(propertyId);

  const handleClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated) {
      toast.error("Log in to save properties");
      return;
    }
    if (busy) return;

    setBusy(true);
    try {
      await toggleFavorite(propertyId);
    } catch (err) {
      toast.error(!err.response ? "Network error — check your connection and try again" : "Failed to update saved properties");
    } finally {
      setBusy(false);
    }
  };

  const baseClass =
    variant === "overlay"
      ? "w-8 h-8 rounded-full bg-white/90 dark:bg-black/60 flex items-center justify-center shadow-sm hover:scale-105 transition"
      : "p-2 rounded-lg hover:bg-white/40 dark:hover:bg-black/20 transition";

  return (
    <button onClick={handleClick} disabled={busy} className={baseClass} aria-label="Toggle saved property">
      <FiHeart
        size={size}
        className={favorited ? "fill-red-500 text-red-500" : "text-gray-500 dark:text-gray-300"}
      />
    </button>
  );
};

export default FavoriteButton;
