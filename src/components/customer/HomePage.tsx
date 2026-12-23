import React from 'react';
import { ArrowRight, Clock, MapPin, Phone } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { HERO_IMAGE } from '../../data/seedData';
import type { FoodItem } from '../../types/dawat';
import { SafeImage } from '../common/SafeImage';
import { FoodCard } from './FoodCard';

interface HomePageProps {
  onNavigate: (path: string) => void;
  onSelectCategory: (categoryId: string) => void;
  onOpenDetails: (item: FoodItem) => void;
  onQuickAdd: (item: FoodItem, qty: number) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  onNavigate,
  onSelectCategory,
  onOpenDetails,
  onQuickAdd,
}) => {
  const { menuItems, categories, settings } = useStore();

  const popularDishes = menuItems
    .filter((i) => i.isAvailable)
    .sort(
      (a, b) =>
        Number(Boolean(b.isFeatured || b.isBestseller)) -
        Number(Boolean(a.isFeatured || a.isBestseller))
    )
    .slice(0, 12);

  return (
    <div>
      {/* Hero Section */}
      <section className="relative bg-[#2B0C13] text-[#FFF9F0] overflow-hidden">
        <div className="absolute inset-0">
          <SafeImage
            src={HERO_IMAGE}
            alt="Royal Indian banquet spread at Dawat Hub"
            className="w-full h-full object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#24070E]/92 via-[#24070E]/72 to-[#24070E]/25"
          />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28 lg:py-32">
          <div className="max-w-xl space-y-6">
            <p className="text-sm font-medium text-[#D6A84B] tracking-wide">
              Royal Kitchen · Banjara Hills · Est. 2018
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.08] tracking-tight text-[#FFF9F0] [text-wrap:balance]">
              Delicious Food, Delivered With Love.
            </h1>
            <p className="text-base sm:text-lg text-[#EDE3D5] leading-relaxed">
              Slow-cooked saffron biryanis sealed in brass handis, smoky charcoal kebabs,
              velvet curries, and artisan tandoori pizzas — crafted fresh to order and
              delivered warm to your doorstep.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('/menu')}
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-lg bg-[#D6A84B] text-[#242424] font-semibold text-sm hover:bg-[#E2BA64] transition-colors cursor-pointer"
              >
                <span>Order Now</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="/orders"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/orders');
                }}
                className="px-6 py-3.5 rounded-lg border border-[#FFF9F0]/45 bg-black/35 backdrop-blur-[2px] text-[#FFF9F0] font-medium text-sm hover:bg-black/50 transition-colors"
              >
                Track Order
              </a>
            </div>
            {!settings.acceptingOnlineOrders && (
              <p className="text-sm text-[#F6ECDA] pt-1">
                Online ordering is temporarily paused. Please call {settings.phone} for assistance.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Subtle Category Quick-Jump Row */}
      <section className="border-b border-[#E7DCCB] bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
          <div className="flex items-center gap-3 overflow-x-auto no-scrollbar">
            {categories
              .filter((c) => c.isActive)
              .map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    onSelectCategory(cat.id);
                    onNavigate('/menu');
                  }}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-[#443C36] bg-[#FFF9F0] border border-[#E7DCCB] hover:border-[#701C2C] hover:text-[#701C2C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {cat.name}
                </button>
              ))}
          </div>
        </div>
      </section>

      {/* Popular & Recommended Dishes */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-semibold text-[#701C2C] mb-1">Signature Selections</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#242424] [text-wrap:balance]">
              Popular & Recommended Dishes
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/menu')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#701C2C] hover:text-[#521320] whitespace-nowrap cursor-pointer"
          >
            <span>Explore Full Menu</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6 lg:gap-8">
          {popularDishes.map((item) => (
            <FoodCard
              key={item.id}
              item={item}
              onOpenDetails={onOpenDetails}
              onQuickAdd={onQuickAdd}
            />
          ))}
        </div>
      </section>

      {/* Visit & Opening Hours strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-6">
        <div className="bg-white rounded-2xl border border-[#E7DCCB] p-6 sm:p-10 grid grid-cols-1 md:grid-cols-3 gap-8 items-center">
          <div className="space-y-2">
            <h3 className="font-display text-2xl font-bold text-[#242424]">
              Visit Dawat Hub
            </h3>
            <p className="text-sm text-[#6B6258] flex items-start gap-2">
              <MapPin className="w-4 h-4 text-[#701C2C] mt-0.5 shrink-0" />
              <span>{settings.address}</span>
            </p>
          </div>
          <div className="space-y-1.5 text-sm text-[#443C36]">
            <p className="font-semibold text-[#242424] flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#701C2C]" />
              <span>Opening Hours</span>
            </p>
            <p>{settings.openingHours}</p>
            <p className="text-xs text-[#6B6258] tabular-nums">
              Free delivery on orders above ₹{settings.freeDeliveryThreshold}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row md:flex-col lg:flex-row gap-3 md:justify-end">
            <a
              href={`tel:${settings.phone.replace(/\s/g, '')}`}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg border border-[#E7DCCB] text-sm font-medium text-[#242424] hover:border-[#701C2C] transition-colors tabular-nums"
            >
              <Phone className="w-4 h-4 text-[#701C2C]" />
              <span>{settings.phone}</span>
            </a>
            <button
              type="button"
              onClick={() => onNavigate('/menu')}
              className="px-5 py-2.5 rounded-lg bg-[#701C2C] text-[#FFF9F0] text-sm font-semibold hover:bg-[#521320] transition-colors cursor-pointer"
            >
              Order Now
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
