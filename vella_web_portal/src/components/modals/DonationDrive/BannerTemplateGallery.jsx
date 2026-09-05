import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiX, FiCheck, FiImage } from "react-icons/fi";

const RED_GRADIENT = "linear-gradient(135deg, #FF233D 0%, #CB001D 47%, #750000 100%)";

// Bottom scrim so the location label stays legible over any photo — same technique
// used for the drive status badges elsewhere in the app.
const BANNER_SCRIM = "linear-gradient(to top, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.15) 55%, transparent 100%)";

// Appends Cloudinary optimization + resize params so the gallery fetches small,
// web-optimized tiles instead of full-resolution originals (faster, less lag).
export const optimizeImage = (url) => {
  if (!url) return url;
  return url.replace(
    "/image/upload/",
    "/image/upload/f_auto,q_auto,w_960/"
  );
};

// Banner templates — gradients double as loading placeholders behind each image.
const BANNER_TEMPLATES = [
  { id: "mogpog", label: "Mogpog, Marinduque", image: "https://res.cloudinary.com/m0vnqueq/image/upload/v1788277171/mogpog_jqqt95.jpg", gradient: "linear-gradient(135deg, #FF6B6B 0%, #C81E3A 100%)" },
  { id: "boac", label: "Boac, Marinduque", image: "https://res.cloudinary.com/m0vnqueq/image/upload/v1788277073/boac_s8o7mh.jpg", gradient: "linear-gradient(135deg, #4E7C8C 0%, #1B3A4B 100%)" },
  { id: "sta-cruz", label: "Sta. Cruz, Marinduque", image: "https://res.cloudinary.com/m0vnqueq/image/upload/v1788151185/sta_cruz_s76k6l.png", gradient: "linear-gradient(135deg, #C9A15A 0%, #6B4E1F 100%)" },
  { id: "gasan", label: "Gasan, Marinduque", image: "https://res.cloudinary.com/m0vnqueq/image/upload/v1788276371/gasan_rmbfvs.png", gradient: "linear-gradient(135deg, #E0966B 0%, #8A4A2C 100%)" },
  { id: "buenavista", label: "Buenavista, Marinduque", image: "https://res.cloudinary.com/m0vnqueq/image/upload/v1788276367/buenavista_vkwi2m.png", gradient: "linear-gradient(135deg, #E8B84B 0%, #8C6A16 100%)" },
  { id: "torrijos", label: "Torrijos, Marinduque", image: "https://res.cloudinary.com/m0vnqueq/image/upload/v1788276360/torrijos_ii34or.png", gradient: "linear-gradient(135deg, #5B9BD5 0%, #1E4D7A 100%)" },
  { id: "marsu", label: "Marinduque State University", image: "https://res.cloudinary.com/m0vnqueq/image/upload/v1788276350/marsu_idet34.png", gradient: "linear-gradient(135deg, #7A6FF0 0%, #2E1F6B 100%)" },
  { id: "hospital", label: "Marinduque Provincial Hospital", image: "https://res.cloudinary.com/m0vnqueq/image/upload/v1788277174/mph_tjti6r.jpg", gradient: "linear-gradient(135deg, #4B6BE8 0%, #14206B 100%)" },
  { id: "capitol", label: "Marinduque Provincial Capitol", image: "https://res.cloudinary.com/m0vnqueq/image/upload/v1788275568/capitol_rdkomz.png", gradient: "linear-gradient(135deg, #9AA0A6 0%, #3B3F45 100%)" },
  { id: "midwest", label: "Marinduque Midwest College", image: "https://res.cloudinary.com/m0vnqueq/image/upload/v1788276375/midwest_qrual0.png", gradient: "linear-gradient(135deg, #6FBF73 0%, #1F5A26 100%)" },
];

// Memoize the optimized image per template so each URL is transformed only once.
const templateImage = (template) => optimizeImage(template.image);

export default function BannerTemplateGalleryModal({ isOpen, onClose, onSelect, initialSelectedId }) {
  const [selectedId, setSelectedId] = useState(initialSelectedId || BANNER_TEMPLATES[0].id);

  if (!isOpen) return null;

  const selectedTemplate = BANNER_TEMPLATES.find((t) => t.id === selectedId);

  const handleClose = () => {
    onClose();
  };

  const handleUseTemplate = () => {
    if (onSelect && selectedTemplate) onSelect(selectedTemplate);
    onClose();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px]"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ type: "spring", duration: 0.4 }}
          className="relative bg-white w-full max-w-[720px] max-h-[90vh] rounded-[28px] shadow-2xl overflow-hidden font-['Google_Sans',_sans-serif] text-slate-700 z-10 flex flex-col"
        >
          {/* Header */}
          <div className="p-6 pb-5 flex items-start justify-between border-b border-slate-100 shrink-0">
            <div>
              <h2 className="text-xl font-black text-slate-900 tracking-tight">Choose Banner Template</h2>
              <p className="text-xs font-medium text-slate-400 mt-1 leading-relaxed">
                Select a professionally designed banner for this donation drive.
              </p>
            </div>
            <button
              onClick={handleClose}
              className="p-1 rounded-full text-slate-400 hover:bg-slate-50 transition-colors cursor-pointer shrink-0"
            >
              <FiX className="w-5 h-5" />
            </button>
          </div>

          {/* Template Grid */}
          <div className="p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-4">
            {BANNER_TEMPLATES.map((template) => {
              const isSelected = selectedId === template.id;
              return (
                <button
                  key={template.id}
                  type="button"
                  onClick={() => setSelectedId(template.id)}
                  className={`relative h-40 rounded-2xl overflow-hidden text-left transition-all cursor-pointer
                    ${isSelected ? "ring-[3px] ring-[#C8102E] ring-offset-2" : "hover:opacity-90"}`}
                >
                  <div
                    className="absolute inset-0 flex items-center justify-center"
                    style={{ background: template.gradient }}
                  >
                    {template.image ? (
                      <img
                        src={templateImage(template)}
                        alt={template.label}
                        loading="lazy"
                        decoding="async"
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                    ) : (
                      <FiImage className="w-8 h-8 text-white/40" />
                    )}
                  </div>

                  <div className="absolute inset-x-0 bottom-0 h-16 pointer-events-none" style={{ background: BANNER_SCRIM }} />

                  <span className="absolute bottom-3 left-4 right-4 text-sm font-bold text-white drop-shadow-md truncate">
                    {template.label}
                  </span>

                  {isSelected && (
                    <span
                      className="absolute top-2.5 right-2.5 w-6 h-6 rounded-full flex items-center justify-center text-white shadow-sm"
                      style={{ background: RED_GRADIENT }}
                    >
                      <FiCheck className="w-3.5 h-3.5 stroke-[3]" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Footer */}
          <div className="p-6 bg-slate-50/50 border-t border-slate-100 flex items-center justify-end gap-3 shrink-0">
            <button
              type="button"
              onClick={handleClose}
              className="px-5 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleUseTemplate}
              disabled={!selectedTemplate}
              style={{ background: RED_GRADIENT, borderRadius: "100px" }}
              className="px-5 py-2.5 text-white text-sm font-bold flex items-center gap-2 shadow-md hover:opacity-95 transition-all cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <FiCheck className="text-base" /> Use Selected Template
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}