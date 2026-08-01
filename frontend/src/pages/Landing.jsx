import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  FiShield, FiSearch, FiTrendingUp, FiMessageCircle, FiMap, FiMapPin, FiCamera, FiStar,
  FiCheckCircle, FiUsers, FiHome, FiZap, FiChevronDown,
} from "react-icons/fi";
import { propertyService } from "../services/propertyService";
import PropertyCard from "../components/PropertyCard";
import { useCountUp } from "../hooks/useCountUp";
import { MdVerified } from "react-icons/md";

// ---------- Animated stat ----------
const StatItem = ({ target, suffix = "", label }) => {
  const { ref, value } = useCountUp(target);
  return (
    <div ref={ref} className="text-center">
      <p className="text-3xl sm:text-4xl font-bold text-gradient-brand mb-1">
        {value}
        {suffix}
      </p>
      <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>
    </div>
  );
};

// ---------- Why Choose Us ----------
const WHY_CHOOSE_FEATURES = [
  { icon: FiShield, title: "AI Scam Detection", desc: "Every listing can be instantly analyzed for fraud risk, missing details, and red flags before you commit." },
  { icon: FiTrendingUp, title: "AI Price Prediction", desc: "Know instantly whether a listing is fairly priced, underpriced, or overpriced for its locality." },
  { icon: FiMap, title: "Free Interactive Maps", desc: "Explore listings and nearby hospitals, colleges, and transit — powered by OpenStreetMap, no paid API keys." },
  { icon: FiStar, title: "Real Reviews", desc: "Ratings and reviews from real renters, with AI-summarized takeaways so you can decide faster." },
  { icon: FiCheckCircle, title: "Verified Listings", desc: "Admin-reviewed properties carry a verification badge so you know what to trust." },
  { icon: FiMessageCircle, title: "24/7 AI Assistant", desc: "Ask our chatbot anything — is this deposit normal? Can I negotiate? Get answers instantly." },
];

// ---------- AI Features Showcase ----------
const AI_FEATURES = [
  { icon: FiShield, title: "Scam Detection", desc: "Risk score, red flags, and negotiation tips for any listing." },
  { icon: FiTrendingUp, title: "Price Prediction", desc: "Market-rate comparison so you never overpay." },
  { icon: FiStar, title: "Review Summarizer", desc: "The key takeaways from every review, instantly." },
  { icon: FiMap, title: "Area Guide", desc: "Safety, transit, nightlife, and cost of living for any locality." },
  { icon: FiMessageCircle, title: "AI Chatbot", desc: "A rental assistant that answers your questions 24/7." },
  { icon: FiCamera, title: "Image Analysis", desc: "Flags poor lighting, damage, or suspicious stock photos." },
];

// ---------- How It Works ----------
const HOW_IT_WORKS = [
  { step: "01", title: "Search & Filter", desc: "Browse verified listings by city, price, amenities, and more." },
  { step: "02", title: "Let AI Verify", desc: "Run scam detection and price prediction on any listing in seconds." },
  { step: "03", title: "Book a Visit", desc: "Schedule a visit directly with the owner, right from the platform." },
  { step: "04", title: "Move In Safely", desc: "Rent with confidence, backed by real reviews and verification." },
];

// ---------- FAQ ----------
const FAQS = [
  { q: "Is RentSafe AI free to use?", a: "Yes — browsing listings, running AI scam detection, price prediction, and using the area guide are all free for renters." },
  { q: "How does AI scam detection work?", a: "Our AI analyzes the listing's price, deposit, description, and owner details against common fraud patterns to give you a risk score and specific red flags to watch for." },
  { q: "Can property owners list for free?", a: "Yes — owners can create an account and list properties at no cost, including photo uploads and location mapping." },
  { q: "How do I book a visit?", a: "Once you find a listing you like, click \"Book a Visit,\" choose a date and time, and the owner will confirm or decline your request." },
  { q: "Do you use Google Maps?", a: "No — RentSafe AI uses OpenStreetMap, Nominatim, and Overpass API for all mapping and geocoding, so there's no dependency on paid map services." },
];

const FaqItem = ({ q, a }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="glass-card overflow-hidden">
      <button
        onClick={() => setOpen((prev) => !prev)}
        className="w-full flex items-center justify-between p-5 text-left"
      >
        <span className="font-medium">{q}</span>
        <FiChevronDown className={`flex-shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && <p className="px-5 pb-5 text-sm text-gray-600 dark:text-gray-300">{a}</p>}
    </div>
  );
};

// ---------- Illustrative "what renters look for" personas (demo/placeholder content, not attributed real reviews) ----------
const RENTER_PERSPECTIVES = [
  { name: "Priya", role: "Student, Pune", quote: "The AI scam check flagged a listing that looked too good to be true — saved me a wasted trip." },
  { name: "Arjun", role: "Working Professional, Bengaluru", quote: "Price prediction told me a listing was 20% overpriced. Used that to negotiate the rent down." },
  { name: "Meera", role: "Student, Hyderabad", quote: "The area guide answered exactly what I wanted to know — safety, transit, and nearby colleges, all in one place." },
];

const Landing = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [featured, setFeatured] = useState([]);
  const [loadingFeatured, setLoadingFeatured] = useState(true);

  useEffect(() => {
    const fetchFeatured = async () => {
      try {
        const res = await propertyService.getAll({ limit: 3, sort: "newest" });
        setFeatured(res.properties || []);
      } catch {
        setFeatured([]);
      } finally {
        setLoadingFeatured(false);
      }
    };
    fetchFeatured();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(searchQuery.trim() ? `/properties?search=${encodeURIComponent(searchQuery.trim())}` : "/properties");
  };

  const fadeUp = {
    initial: { opacity: 0, y: 24 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: "-80px" },
    transition: { duration: 0.5 },
  };

  return (
    <div className="overflow-hidden">
      {/* ================= HERO ================= */}
      <section className="relative overflow-hidden min-h-screen flex items-center pt-20">
        {/* Animated gradient blobs */}
        <div className="absolute inset-0 -z-10">
          <div
            className="absolute -top-40 -left-40 w-[34rem] h-[34rem] rounded-full opacity-30 blur-3xl animate-gradientMove"
            style={{ background: "linear-gradient(135deg, #2563eb, #06b6d4, #10b981)", backgroundSize: "200% 200%" }}
          />
          <div
            className="absolute -bottom-48 -right-24 w-[38rem] h-[38rem] rounded-full opacity-20 blur-3xl animate-gradientMove"
            style={{ background: "linear-gradient(135deg, #06b6d4, #3b82f6)", backgroundSize: "200% 200%", animationDelay: "2s" }}
          />
          {/* Faint grid texture for editorial/technical feel */}
          <div
            className="absolute inset-0 opacity-[0.03] dark:opacity-[0.06]"
            style={{
              backgroundImage: "linear-gradient(#000 1px, transparent 1px), linear-gradient(90deg, #000 1px, transparent 1px)",
              backgroundSize: "56px 56px",
            }}
          />
        </div>

        <div className="section-container !py-10 w-full">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="text-center max-w-5xl mx-auto mb-14"
          >
            <span className="section-eyebrow">AI-Powered Rental Verification</span>
            <h1 className="text-5xl sm:text-7xl lg:text-[5.5rem] font-extrabold mb-7 leading-[0.98] tracking-tight">
              Rent smarter.
              <br />
              <span className="text-gradient-brand">Never get scammed.</span>
            </h1>
            <p className="text-lg sm:text-xl text-ink-500 dark:text-gray-400 max-w-2xl mx-auto mb-12 leading-relaxed">
              Six AI tools verify every listing, predict fair prices, and answer your questions —
              so renting finally feels safe.
            </p>

            {/* Airbnb-style segmented search bar */}
            <motion.form
              onSubmit={handleSearch}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.5 }}
              className="max-w-2xl mx-auto flex flex-col sm:flex-row items-stretch bg-white dark:bg-gray-900 rounded-2xl sm:rounded-full shadow-premium-lg border border-gray-100 dark:border-white/10 p-2 gap-2 sm:gap-0"
            >
              <div className="flex-1 flex items-center gap-3 px-5 py-3 sm:border-r border-gray-100 dark:border-white/10">
                <FiMapPin className="text-primary-500 flex-shrink-0" size={18} />
                <div className="text-left w-full">
                  <p className="text-[10px] font-semibold text-ink-500 dark:text-gray-400 uppercase tracking-wide">Where</p>
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="City or area"
                    className="w-full bg-transparent text-sm focus:outline-none placeholder:text-gray-400"
                  />
                </div>
              </div>
              <div className="hidden sm:flex flex-1 items-center gap-3 px-5 py-3">
                <FiHome className="text-primary-500 flex-shrink-0" size={18} />
                <div className="text-left w-full">
                  <p className="text-[10px] font-semibold text-ink-500 dark:text-gray-400 uppercase tracking-wide">AI Verified Only</p>
                  <p className="text-sm text-gray-400">All listings checked</p>
                </div>
              </div>
              <button type="submit" className="btn-brand !rounded-xl sm:!rounded-full !px-7 flex items-center justify-center gap-2 flex-shrink-0">
                <FiSearch size={16} /> Search
              </button>
            </motion.form>

            <div className="flex flex-wrap justify-center gap-3 mt-6">
              <Link to="/signup" className="btn-secondary !py-2.5">
                List Your Property
              </Link>
            </div>
          </motion.div>

          {/* Marquee-style trust strip */}
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.3, duration: 0.6 }}
            className="flex flex-wrap items-center justify-center gap-x-10 gap-y-3 text-sm text-ink-500 dark:text-gray-400 mb-16"
          >
            <span className="flex items-center gap-1.5"><FiCheckCircle className="text-accent-500" size={16} /> AI Scam Detection</span>
            <span className="flex items-center gap-1.5"><FiCheckCircle className="text-accent-500" size={16} /> Verified Listings</span>
            <span className="flex items-center gap-1.5"><FiCheckCircle className="text-accent-500" size={16} /> Free OpenStreetMap</span>
            <span className="flex items-center gap-1.5"><FiCheckCircle className="text-accent-500" size={16} /> 24/7 AI Assistant</span>
          </motion.div>

          {/* Floating product-mockup composition */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.7 }}
            className="relative max-w-4xl mx-auto h-64 sm:h-80"
          >
            <div className="absolute inset-x-8 sm:inset-x-16 top-0 bottom-0 glass-card !bg-white/90 dark:!bg-gray-900/90 shadow-premium-lg overflow-hidden">
              <div className="h-2/3 bg-gradient-to-br from-primary-100 to-ai-100 dark:from-primary-500/20 dark:to-ai-500/20 relative flex items-end p-5">
                <span className="flex items-center gap-1 bg-accent-500 text-white text-xs font-medium px-2.5 py-1 rounded-full shadow-sm">
                  <MdVerified size={13} /> Verified
                </span>
              </div>
              <div className="p-5 flex items-center justify-between">
                <div>
                  <p className="font-semibold">2 BHK Modern Apartment</p>
                  <p className="text-xs text-ink-500 dark:text-gray-400">Koramangala, Bengaluru</p>
                </div>
                <p className="text-xl font-bold text-gradient-brand">₹18,000<span className="text-xs text-gray-400 font-medium">/mo</span></p>
              </div>
            </div>

            <motion.div
              animate={{ y: [0, -14, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
              className="absolute -left-2 sm:-left-8 top-4 glass-card !bg-white dark:!bg-gray-900 shadow-glow-cyan p-4 w-44"
            >
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-ai-500 to-primary-500 flex items-center justify-center">
                  <FiShield className="text-white" size={15} />
                </div>
                <p className="text-xs font-semibold">AI Scam Check</p>
              </div>
              <p className="text-2xl font-bold text-accent-500">96%</p>
              <p className="text-xs text-ink-500 dark:text-gray-400">Safe to rent</p>
            </motion.div>

            <motion.div
              animate={{ y: [0, 12, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
              className="absolute -right-2 sm:-right-8 bottom-6 glass-card !bg-white dark:!bg-gray-900 shadow-premium p-3.5 w-36"
            >
              <div className="flex items-center gap-1 mb-1">
                {Array.from({ length: 5 }).map((_, i) => (
                  <FiStar key={i} size={11} className="fill-amber-400 text-amber-400" />
                ))}
              </div>
              <p className="text-xs font-medium">4.8 / 5 Rating</p>
              <p className="text-[10px] text-ink-500 dark:text-gray-400">From real renters</p>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* ================= ANIMATED STATISTICS ================= */}
      <section className="section-container !py-12">
        <motion.div {...fadeUp} className="glass-card p-8 grid grid-cols-2 md:grid-cols-4 gap-8">
          <StatItem target={6} label="AI-Powered Tools" />
          <StatItem target={100} suffix="%" label="Free Open-Source Maps" />
          <StatItem target={24} suffix="/7" label="AI Assistant Availability" />
          <StatItem target={0} suffix="₹" label="Cost to Browse & Verify" />
        </motion.div>
      </section>

      {/* ================= TRUSTED BY STUDENTS ================= */}
      <section className="section-container !py-10">
        <motion.div {...fadeUp} className="text-center">
          <p className="text-sm text-gray-400 mb-5">Built for students and renters across India</p>
          <div className="flex flex-wrap justify-center gap-x-8 gap-y-3 text-gray-400 dark:text-gray-600 font-semibold text-lg">
            {["Pune", "Bengaluru", "Hyderabad", "Delhi NCR", "Mumbai", "Chennai"].map((city) => (
              <span key={city}>{city}</span>
            ))}
          </div>
        </motion.div>
      </section>

      {/* ================= WHY CHOOSE US (bento layout) ================= */}
      <section className="section-container">
        <motion.div {...fadeUp} className="text-center mb-14">
          <span className="section-eyebrow">Why RentSafe AI</span>
          <h2 className="text-3xl sm:text-4xl font-bold">Built for trust, not just listings</h2>
        </motion.div>

        {/* Large featured tile — the #1 differentiator gets its own visual weight */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.5 }}
          className="glass-card card-hover p-8 sm:p-10 mb-6 flex flex-col sm:flex-row items-start sm:items-center gap-6 bg-gradient-to-br from-primary-50 to-ai-50 dark:from-primary-500/5 dark:to-ai-500/5"
        >
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-500 to-ai-500 flex items-center justify-center flex-shrink-0 shadow-glow-cyan">
            <FiShield className="text-white" size={28} />
          </div>
          <div>
            <h3 className="text-xl font-semibold mb-2">AI Scam Detection</h3>
            <p className="text-ink-500 dark:text-gray-400 max-w-xl leading-relaxed">
              {WHY_CHOOSE_FEATURES[0].desc}
            </p>
          </div>
        </motion.div>

        {/* Remaining features in a mixed-density grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
          {WHY_CHOOSE_FEATURES.slice(1).map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.4, delay: i * 0.06 }}
              className={`glass-card card-hover p-6 ${i === 0 ? "lg:col-span-2" : "lg:col-span-1"}`}
            >
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center mb-4">
                <f.icon className="text-white" size={20} />
              </div>
              <h3 className="font-semibold mb-2">{f.title}</h3>
              <p className="text-sm text-ink-500 dark:text-gray-400">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ================= AI FEATURES SHOWCASE ================= */}
      <section className="bg-brand-gradient-soft dark:bg-none dark:bg-gray-900/40">
        <div className="section-container">
          <motion.div {...fadeUp} className="text-center mb-14">
            <span className="section-eyebrow">Powered by Google Gemini</span>
            <h2 className="text-3xl sm:text-4xl font-bold">Six AI tools, one platform</h2>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {AI_FEATURES.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, scale: 0.95 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.4, delay: i * 0.05 }}
                className="glass-card !bg-white/80 dark:!bg-black/40 card-hover p-6 text-center"
              >
                <f.icon className="mx-auto mb-3 text-primary-500" size={28} />
                <h3 className="font-semibold mb-1.5">{f.title}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= FEATURED PROPERTIES ================= */}
      <section className="section-container">
        <motion.div {...fadeUp} className="flex items-end justify-between mb-10 flex-wrap gap-4">
          <div>
            <span className="section-eyebrow">Fresh Listings</span>
            <h2 className="text-3xl sm:text-4xl font-bold">Featured Properties</h2>
          </div>
          <Link to="/properties" className="text-primary-500 font-medium hover:underline whitespace-nowrap">
            View all →
          </Link>
        </motion.div>

        {loadingFeatured ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="skeleton h-72 w-full" />
            ))}
          </div>
        ) : featured.length === 0 ? (
          <div className="glass-card p-12 text-center text-gray-500 dark:text-gray-400">
            <FiHome className="mx-auto mb-3 text-gray-300 dark:text-gray-600" size={32} />
            No properties listed yet — be the first to{" "}
            <Link to="/signup" className="text-primary-500 hover:underline">
              list one
            </Link>
            !
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {featured.map((property) => (
              <PropertyCard key={property._id} property={property} />
            ))}
          </div>
        )}
      </section>

      {/* ================= HOW IT WORKS ================= */}
      <section className="section-container">
        <motion.div {...fadeUp} className="text-center mb-14">
          <span className="section-eyebrow">Simple Process</span>
          <h2 className="text-3xl sm:text-4xl font-bold">How It Works</h2>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {HOW_IT_WORKS.map((s, i) => (
            <motion.div
              key={s.step}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.4, delay: i * 0.08 }}
              className="text-center"
            >
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary-500 to-secondary-500 text-white font-bold flex items-center justify-center mx-auto mb-4 text-lg">
                {s.step}
              </div>
              <h3 className="font-semibold mb-1.5">{s.title}</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">{s.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ================= TESTIMONIALS ================= */}
      <section className="bg-brand-gradient-soft dark:bg-none dark:bg-gray-900/40">
        <div className="section-container">
          <motion.div {...fadeUp} className="text-center mb-14">
            <span className="section-eyebrow">What Renters Look For</span>
            <h2 className="text-3xl sm:text-4xl font-bold">Renting with confidence</h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {RENTER_PERSPECTIVES.map((t, i) => (
              <motion.div
                key={t.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.4, delay: i * 0.08 }}
                className="glass-card !bg-white/80 dark:!bg-black/40 p-6"
              >
                <div className="flex gap-0.5 mb-3">
                  {Array.from({ length: 5 }).map((_, s) => (
                    <FiStar key={s} size={14} className="fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">"{t.quote}"</p>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-secondary-500 text-white text-xs font-bold flex items-center justify-center">
                    {t.name[0]}
                  </div>
                  <div>
                    <p className="text-sm font-medium">{t.name}</p>
                    <p className="text-xs text-gray-400">{t.role}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= FAQ ================= */}
      <section className="section-container !max-w-3xl">
        <motion.div {...fadeUp} className="text-center mb-10">
          <span className="section-eyebrow">Questions</span>
          <h2 className="text-3xl sm:text-4xl font-bold">Frequently Asked Questions</h2>
        </motion.div>
        <div className="space-y-3">
          {FAQS.map((f) => (
            <FaqItem key={f.q} q={f.q} a={f.a} />
          ))}
        </div>
      </section>

      {/* ================= CTA ================= */}
      <section className="section-container">
        <motion.div
          {...fadeUp}
          className="rounded-xl3 bg-gradient-to-br from-primary-500 to-secondary-500 p-12 sm:p-16 text-center text-white relative overflow-hidden"
        >
          <FiZap className="absolute top-6 left-8 opacity-20" size={60} />
          <FiUsers className="absolute bottom-6 right-8 opacity-20" size={60} />
          <h2 className="text-3xl sm:text-4xl font-bold mb-4 relative">Ready to find your safe home?</h2>
          <p className="text-white/80 mb-8 max-w-lg mx-auto relative">
            Join RentSafe AI and let our AI tools do the heavy lifting — verify, compare, and book with confidence.
          </p>
          <div className="flex flex-wrap justify-center gap-3 relative">
            <Link to="/signup" className="bg-white text-primary-600 font-semibold rounded-xl px-7 py-3.5 shadow-lg hover:-translate-y-0.5 transition-transform">
              Get Started Free
            </Link>
            <Link to="/properties" className="border-2 border-white/40 text-white font-medium rounded-xl px-7 py-3.5 hover:bg-white/10 transition">
              Browse Properties
            </Link>
          </div>
        </motion.div>
      </section>
    </div>
  );
};

export default Landing;
