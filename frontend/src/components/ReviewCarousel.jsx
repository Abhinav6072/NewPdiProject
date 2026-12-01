import React, { useState, useEffect } from 'react';
import { Star, ChevronLeft, ChevronRight, BadgeCheck, X, Maximize2 } from 'lucide-react';

import review1 from '../assets/reviews/review-1.jpg';
import review2 from '../assets/reviews/review-2.png';
import review3 from '../assets/reviews/review-3.png';
import review4 from '../assets/reviews/review-4.jpg';
import review5 from '../assets/reviews/review-5.jpg';
import review6 from '../assets/reviews/review-6.jpg';
import review7 from '../assets/reviews/review-7.jpg';
import review8 from '../assets/reviews/review-8.jpg';
import review9 from '../assets/reviews/review-9.jpg';

const REVIEW_ITEMS = [
  { src: review1, author: 'Rajeev Paswan', tag: '5.0 ★ Verified Google Review' },
  { src: review2, author: 'Samarjit Dey', tag: '5.0 ★ Verified Google Review' },
  { src: review3, author: 'Abhinav Singh', tag: '5.0 ★ Verified Google Review' },
  { src: review4, author: 'Birbal Kumar', tag: '5.0 ★ Verified Google Review' },
  { src: review5, author: 'Gaurav Pander', tag: '5.0 ★ Maruti Baleno PDI' },
  { src: review6, author: 'Ankit (Local Guide)', tag: '5.0 ★ Verified Google Review' },
  { src: review7, author: 'Sourabh', tag: '5.0 ★ Kia Carens 360-Pt PDI' },
  { src: review8, author: 'Anant Vijay', tag: '5.0 ★ Mahindra XUV700 PDI' },
  { src: review9, author: 'Nitin Rajput', tag: '5.0 ★ Verified Google Review' },
];

function ReviewCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [zoomed, setZoomed] = useState(null);

  useEffect(() => {
    if (paused || zoomed) return undefined;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % REVIEW_ITEMS.length);
    }, 3200);
    return () => clearInterval(timer);
  }, [paused, zoomed]);

  const prevSlide = () => setActiveIndex((prev) => (prev - 1 + REVIEW_ITEMS.length) % REVIEW_ITEMS.length);
  const nextSlide = () => setActiveIndex((prev) => (prev + 1) % REVIEW_ITEMS.length);

  // Build 3 visible cards starting from activeIndex (wraps cleanly around 9 items)
  const visibleCards = [0, 1, 2].map((offset) => REVIEW_ITEMS[(activeIndex + offset) % REVIEW_ITEMS.length]);

  return (
    <section className="relative overflow-hidden bg-slate-950 text-white py-16 border-y border-slate-800">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(249,115,22,0.12),_transparent_45%),radial-gradient(circle_at_bottom_right,_rgba(14,165,233,0.12),_transparent_45%)]" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-bold uppercase tracking-wider mb-3">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> Verified Customer Reviews
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold">
              Real Feedback From <span className="text-orange-400">Happy Car Buyers</span>
            </h2>
            <p className="text-slate-400 text-sm mt-1">
              Click any review screenshot to zoom in • Auto-slides automatically (hover to pause)
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={prevSlide}
              aria-label="Previous review"
              className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={nextSlide}
              aria-label="Next review"
              className="p-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white shadow-lg shadow-orange-500/20 transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Auto-Sliding 3-Card Showcase */}
        <div
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          className="grid grid-cols-1 md:grid-cols-3 gap-6 transition-all duration-500"
        >
          {visibleCards.map((item, idx) => (
            <div
              key={`${item.author}-${idx}`}
              onClick={() => setZoomed(item)}
              className="group cursor-pointer rounded-3xl p-[2px] bg-gradient-to-br from-orange-500/60 via-amber-400/40 to-sky-500/60 shadow-2xl hover:shadow-orange-500/20 hover:-translate-y-1 transition-all duration-300"
            >
              <div className="h-full bg-slate-900 rounded-[22px] p-3.5 flex flex-col justify-between">
                {/* Card Top Badge */}
                <div className="flex items-center justify-between gap-2 pb-2.5 px-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-100">
                    <BadgeCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span className="truncate">{item.author}</span>
                  </div>
                  <div className="flex items-center gap-1 text-amber-400 shrink-0">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star key={s} className="w-3 h-3 fill-current" />
                    ))}
                  </div>
                </div>

                {/* Framed Screenshot Container */}
                <div className="relative rounded-2xl bg-white border-2 border-slate-200 overflow-hidden h-72 flex items-center justify-center p-2 shadow-inner">
                  <img
                    src={item.src}
                    alt={`${item.author} Google Review`}
                    className="max-h-full max-w-full object-contain group-hover:scale-[1.02] transition-transform duration-300"
                  />
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute bottom-2 right-2 px-2.5 py-1 rounded-lg bg-slate-950/85 text-white text-[11px] font-semibold inline-flex items-center gap-1 shadow">
                    <Maximize2 className="w-3 h-3 text-orange-400" /> Zoom
                  </div>
                </div>

                {/* Card Footer */}
                <div className="pt-2.5 px-1 flex items-center justify-between text-[11px] text-slate-400">
                  <span>{item.tag}</span>
                  <span className="text-sky-400 font-semibold">PDI 360 Points</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Progress Dots */}
        <div className="flex items-center justify-center gap-2 mt-8">
          {REVIEW_ITEMS.map((item, idx) => (
            <button
              key={item.author}
              onClick={() => setActiveIndex(idx)}
              aria-label={`View review by ${item.author}`}
              className={`h-2 rounded-full transition-all duration-300 ${
                activeIndex === idx ? 'w-8 bg-orange-500' : 'w-2 bg-slate-700 hover:bg-slate-500'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Click-to-Zoom Full Review Lightbox */}
      {zoomed && (
        <div
          onClick={() => setZoomed(null)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-xl w-full bg-white rounded-3xl p-4 border-4 border-orange-500 shadow-2xl"
          >
            <button
              onClick={() => setZoomed(null)}
              className="absolute -top-3 -right-3 w-9 h-9 rounded-full bg-slate-950 text-white flex items-center justify-center shadow-lg border border-slate-700 hover:bg-orange-600"
            >
              <X className="w-5 h-5" />
            </button>
            <img src={zoomed.src} alt={zoomed.author} className="w-full max-h-[80vh] object-contain rounded-2xl" />
          </div>
        </div>
      )}
    </section>
  );
}

export default ReviewCarousel;
