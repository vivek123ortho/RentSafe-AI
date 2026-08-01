import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { FiMapPin, FiHome } from "react-icons/fi";
import { MdVerified } from "react-icons/md";
import FavoriteButton from "./FavoriteButton";

const PropertyCard = ({ property }) => {
  const coverImage = property.images?.[0]?.url || "https://placehold.co/600x400?text=No+Image";

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      whileHover={{ y: -8 }}
      transition={{ duration: 0.3 }}
    >
      <Link to={`/properties/${property._id}`} className="block group">
        {/* Image with everything overlaid directly on it, Airbnb-style */}
        <div className="relative aspect-[4/3] rounded-2xl overflow-hidden shadow-sm group-hover:shadow-premium-lg transition-shadow duration-400">
          <img
            src={coverImage}
            alt={property.title}
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500 ease-out"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/0 to-black/10" />

          {property.isVerified && (
            <span className="absolute top-3.5 left-3.5 flex items-center gap-1 bg-white/95 text-accent-600 text-xs font-semibold px-2.5 py-1 rounded-full shadow-sm">
              <MdVerified size={13} /> Verified
            </span>
          )}

          <motion.div whileTap={{ scale: 0.75 }} className="absolute top-3.5 right-3.5">
            <FavoriteButton propertyId={property._id} size={15} variant="overlay" />
          </motion.div>

          {/* Price pill floating directly on the image, bottom-left */}
          <div className="absolute bottom-3.5 left-3.5 bg-white/95 backdrop-blur-sm rounded-xl px-3 py-1.5 shadow-sm">
            <span className="text-sm font-bold text-ink-900">₹{property.price?.toLocaleString()}</span>
            <span className="text-[10px] text-gray-500 font-medium">/mo</span>
          </div>

          <span className="absolute bottom-3.5 right-3.5 bg-white/95 backdrop-blur-sm text-ink-900 text-xs font-semibold px-2.5 py-1 rounded-full">
            {property.bhk === 0 ? "1RK" : `${property.bhk} BHK`}
          </span>
        </div>

        {/* Details below the image, generous breathing room, no border/card chrome */}
        <div className="pt-3.5 px-0.5">
          <h3 className="font-semibold text-[15px] truncate mb-1 group-hover:text-primary-500 transition-colors">
            {property.title}
          </h3>
          <p className="flex items-center gap-1 text-sm text-ink-500 dark:text-gray-400 mb-1.5">
            <FiMapPin size={13} className="flex-shrink-0" /> {property.area}, {property.city}
          </p>
          <p className="flex items-center gap-1 text-xs text-gray-400">
            <FiHome size={12} /> {property.bedrooms} bed · {property.bathrooms} bath
          </p>
        </div>
      </Link>
    </motion.div>
  );
};

export default PropertyCard;
