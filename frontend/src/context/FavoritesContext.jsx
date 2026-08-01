import { createContext, useContext, useState, useEffect } from "react";
import { useAuth } from "./AuthContext";
import { favoriteService } from "../services/favoriteService";

const FavoritesContext = createContext(null);

export const FavoritesProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [favoriteIds, setFavoriteIds] = useState(new Set());
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      setFavoriteIds(new Set());
      setLoaded(false);
      return;
    }
    const fetchIds = async () => {
      try {
        const res = await favoriteService.getIds();
        setFavoriteIds(new Set(res.propertyIds));
      } catch (err) {
        console.warn("Failed to load favorites:", err.message);
      } finally {
        setLoaded(true);
      }
    };
    fetchIds();
  }, [isAuthenticated]);

  const isFavorited = (propertyId) => favoriteIds.has(propertyId);

  const toggleFavorite = async (propertyId) => {
    const res = await favoriteService.toggle(propertyId);
    setFavoriteIds((prev) => {
      const next = new Set(prev);
      if (res.favorited) next.add(propertyId);
      else next.delete(propertyId);
      return next;
    });
    return res.favorited;
  };

  return (
    <FavoritesContext.Provider value={{ isFavorited, toggleFavorite, loaded }}>
      {children}
    </FavoritesContext.Provider>
  );
};

export const useFavorites = () => {
  const context = useContext(FavoritesContext);
  if (!context) throw new Error("useFavorites must be used within a FavoritesProvider");
  return context;
};
