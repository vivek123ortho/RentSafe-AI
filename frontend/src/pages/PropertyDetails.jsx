import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { FiMapPin, FiHome, FiWifi, FiShield, FiDroplet, FiArrowLeft, FiUser } from "react-icons/fi";
import { MdVerified } from "react-icons/md";
import { propertyService } from "../services/propertyService";
import PropertyMap from "../components/PropertyMap";
import ScamDetectionCard from "../components/ScamDetectionCard";
import PricePredictionCard from "../components/PricePredictionCard";
import ReviewSection from "../components/ReviewSection";
import BookVisitModal from "../components/BookVisitModal";
import FavoriteButton from "../components/FavoriteButton";
import { useAuth } from "../context/AuthContext";

const fadeUp = {
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-60px" },
  transition: { duration: 0.45 },
};

const PropertyDetails = () => {
  const { id } = useParams();
  const { isAuthenticated } = useAuth();
  const [property, setProperty] = useState(null);
  const [activeImage, setActiveImage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);

  useEffect(() => {
    const fetchProperty = async () => {
      try {
        const res = await propertyService.getById(id);
        setProperty(res.property);
      } catch (err) {
        toast.error("Property not found");
      } finally {
        setLoading(false);
      }
    };
    fetchProperty();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen p-4 sm:p-6 max-w-5xl mx-auto">
        <div className="skeleton h-80 sm:h-[26rem] w-full mb-6 rounded-xl2" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-3">
            <div className="skeleton h-8 w-2/3" />
            <div className="skeleton h-4 w-1/3" />
            <div className="skeleton h-24 w-full" />
          </div>
          <div className="skeleton h-56 w-full" />
        </div>
      </div>
    );
  }

  if (!property) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6">
        <div className="empty-state max-w-sm">
          <p className="font-medium mb-1">Property not found</p>
          <p className="text-sm mb-4">It may have been removed or the link is incorrect.</p>
          <Link to="/properties" className="btn-outline inline-block">
            Browse Properties
          </Link>
        </div>
      </div>
    );
  }

  const images = property.images?.length
    ? property.images
    : [{ url: "https://placehold.co/800x500?text=No+Image" }];

  const amenityIcons = { wifi: FiWifi, security: FiShield, waterSupply: FiDroplet };

  return (
    <div className="min-h-screen p-4 sm:p-6 max-w-5xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        {/* Back link */}
        <Link
          to="/properties"
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 hover:text-primary-500 transition-colors mb-4"
        >
          <FiArrowLeft size={14} /> Back to listings
        </Link>

        {/* Image gallery */}
        <div className="glass-card overflow-hidden mb-6 shadow-premium">
          <motion.img
            key={activeImage}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            src={images[activeImage].url}
            alt={property.title}
            className="w-full h-80 sm:h-[26rem] object-cover"
          />
          {images.length > 1 && (
            <div className="flex gap-2 p-3 overflow-x-auto">
              {images.map((img, i) => (
                <img
                  key={i}
                  src={img.url}
                  onClick={() => setActiveImage(i)}
                  alt=""
                  className={`h-16 w-24 object-cover rounded-lg cursor-pointer flex-shrink-0 transition-all duration-200 ${
                    activeImage === i
                      ? "ring-2 ring-primary-500 scale-[1.03]"
                      : "opacity-60 hover:opacity-90"
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
          {/* Main info */}
          <motion.div {...fadeUp} className="md:col-span-2 glass-card p-6 sm:p-7">
            <div className="flex items-start justify-between gap-3 mb-2">
              <h1 className="text-xl sm:text-2xl font-bold leading-snug">{property.title}</h1>
              <div className="flex items-center gap-2 flex-shrink-0">
                {property.isVerified && (
                  <span className="flex items-center gap-1 bg-gradient-to-r from-accent-500 to-accent-600 text-white text-xs font-medium px-2.5 py-1 rounded-full shadow-sm">
                    <MdVerified size={14} /> Verified
                  </span>
                )}
                <FavoriteButton propertyId={property._id} size={20} variant="inline" />
              </div>
            </div>
            <p className="flex items-center gap-1.5 text-gray-500 dark:text-gray-400 mb-3 text-sm">
              <FiMapPin size={15} className="flex-shrink-0" /> {property.address}, {property.area}, {property.city}
            </p>
            <Link
              to={`/area-guide?area=${encodeURIComponent(property.area)}&city=${encodeURIComponent(property.city)}&lat=${property.location?.coordinates?.[1] || ""}&lon=${property.location?.coordinates?.[0] || ""}`}
              className="inline-block text-xs text-primary-500 hover:underline mb-5 font-medium"
            >
              View AI Area Guide for {property.area} →
            </Link>

            <p className="text-gray-600 dark:text-gray-300 mb-6 whitespace-pre-line leading-relaxed">
              {property.description}
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
              <div className="text-center p-3.5 rounded-xl bg-white/50 dark:bg-black/20 border border-white/20 dark:border-white/5">
                <FiHome className="mx-auto mb-1.5 text-primary-500" size={18} />
                <p className="text-sm font-medium">{property.bhk === 0 ? "1RK" : `${property.bhk} BHK`}</p>
              </div>
              <div className="text-center p-3.5 rounded-xl bg-white/50 dark:bg-black/20 border border-white/20 dark:border-white/5">
                <FiUser className="mx-auto mb-1.5 text-primary-500" size={18} />
                <p className="text-sm font-medium">{property.bedrooms}bd / {property.bathrooms}ba</p>
              </div>
              <div className="text-center p-3.5 rounded-xl bg-white/50 dark:bg-black/20 border border-white/20 dark:border-white/5">
                <FiWifi className="mx-auto mb-1.5 text-primary-500" size={18} />
                <p className="text-sm font-medium">{property.amenities?.wifi ? "WiFi" : "No WiFi"}</p>
              </div>
              <div className="text-center p-3.5 rounded-xl bg-white/50 dark:bg-black/20 border border-white/20 dark:border-white/5">
                <FiShield className="mx-auto mb-1.5 text-primary-500" size={18} />
                <p className="text-sm font-medium">{property.amenities?.security ? "Security" : "No Security"}</p>
              </div>
            </div>

            <h3 className="font-semibold mb-2.5 text-sm">Amenities</h3>
            <div className="flex flex-wrap gap-2">
              {Object.entries(property.amenities || {}).map(([key, value]) => {
                if (!(value === true || (typeof value === "string" && value !== "unfurnished"))) return null;
                const Icon = amenityIcons[key];
                return (
                  <span
                    key={key}
                    className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full bg-primary-50 dark:bg-primary-500/10 text-primary-600 dark:text-primary-400 capitalize font-medium"
                  >
                    {Icon && <Icon size={12} />}
                    {key.replace(/([A-Z])/g, " $1")}: {typeof value === "string" ? value : "Yes"}
                  </span>
                );
              })}
            </div>
          </motion.div>

          {/* Sidebar */}
          <motion.div {...fadeUp} className="glass-card p-6 h-fit lg:sticky lg:top-24 shadow-premium">
            <p className="text-3xl font-bold text-gradient-brand mb-1">
              ₹{property.price?.toLocaleString()}<span className="text-sm text-gray-400 font-medium">/mo</span>
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
              Deposit: ₹{property.deposit?.toLocaleString()}
            </p>

            <div className="mb-6 pb-6 border-b border-gray-200/70 dark:border-gray-700/70">
              <p className="text-xs text-gray-400 mb-1">Listed by</p>
              <div className="flex items-center gap-2">
                <div className="avatar-initials !w-8 !h-8 !text-xs">{property.owner?.name?.[0] || "?"}</div>
                <p className="font-medium text-sm">{property.owner?.name}</p>
              </div>
            </div>

            <button
              onClick={() => {
                if (!isAuthenticated) {
                  toast.error("Please log in to book a visit");
                  return;
                }
                setBookingModalOpen(true);
              }}
              className="btn-brand w-full active:scale-[0.98]"
            >
              Book a Visit
            </button>
          </motion.div>
        </div>

        {/* AI features (Phase 5) */}
        <motion.div {...fadeUp} className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
          <ScamDetectionCard property={property} />
          <PricePredictionCard property={property} />
        </motion.div>

        {/* Reviews (Phase 6) */}
        <motion.div {...fadeUp} className="mt-6">
          <ReviewSection propertyId={property._id} />
        </motion.div>

        {/* Map + nearby places (Phase 4) */}
        <motion.div {...fadeUp} className="mt-6">
          <PropertyMap
            lat={property.location?.coordinates?.[1]}
            lng={property.location?.coordinates?.[0]}
          />
        </motion.div>
      </motion.div>

      <BookVisitModal
        property={property}
        isOpen={bookingModalOpen}
        onClose={() => setBookingModalOpen(false)}
      />
    </div>
  );
};

export default PropertyDetails;
