import React, { useMemo, useState } from 'react';
import { MessageSquare, Search, Send, SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import type { FoodItem } from '../../types/dawat';
import { FoodCard } from './FoodCard';

interface MenuPageProps {
  initialCategory: string;
  onSelectCategory: (id: string) => void;
  onOpenDetails: (item: FoodItem) => void;
  onQuickAdd: (item: FoodItem, qty: number) => void;
}

export const MenuPage: React.FC<MenuPageProps> = ({
  initialCategory,
  onSelectCategory,
  onOpenDetails,
  onQuickAdd,
}) => {
  const { categories, menuItems, settings } = useStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [dietFilter, setDietFilter] = useState<'all' | 'veg' | 'nonveg'>('all');
  const [sortBy, setSortBy] = useState<'recommended' | 'price-asc' | 'price-desc' | 'rating'>('recommended');
  const [maxPrice, setMaxPrice] = useState<number>(2000);

  // Instant dining concierge (server-side gemini-3.5-flash-lite)
  const [conciergeOpen, setConciergeOpen] = useState(false);
  const [conciergePrompt, setConciergePrompt] = useState('');
  const [conciergeReply, setConciergeReply] = useState('');
  const [conciergeError, setConciergeError] = useState('');
  const [conciergeLoading, setConciergeLoading] = useState(false);

  const activeCategories = useMemo(
    () => categories.filter((c) => c.isActive).sort((a, b) => a.sortOrder - b.sortOrder),
    [categories]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = menuItems.filter((item) => {
      if (initialCategory !== 'all' && item.categoryId !== initialCategory) return false;
      if (dietFilter === 'veg' && !item.isVeg) return false;
      if (dietFilter === 'nonveg' && item.isVeg) return false;
      const effectivePrice = item.discountPrice ?? item.price;
      if (effectivePrice > maxPrice) return false;
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.description.toLowerCase().includes(q) &&
        !item.categoryName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'price-asc') {
      sorted.sort((a, b) => (a.discountPrice ?? a.price) - (b.discountPrice ?? b.price));
    } else if (sortBy === 'price-desc') {
      sorted.sort((a, b) => (b.discountPrice ?? b.price) - (a.discountPrice ?? a.price));
    } else if (sortBy === 'rating') {
      sorted.sort((a, b) => b.rating - a.rating);
    } else {
      sorted.sort((a, b) => Number(Boolean(b.isBestseller)) - Number(Boolean(a.isBestseller)));
    }
    return sorted;
  }, [menuItems, initialCategory, dietFilter, maxPrice, searchQuery, sortBy]);

  const askConcierge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!conciergePrompt.trim()) return;
    setConciergeLoading(true);
    setConciergeError('');
    setConciergeReply('');
    try {
      const res = await fetch('/api/ai/concierge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: conciergePrompt }),
      });
      const data = await res.json();
      if (!res.ok) {
        setConciergeError(data.error || 'Could not get menu recommendation.');
      } else {
        setConciergeReply(data.reply);
      }
    } catch {
      setConciergeError('Unable to reach the dining concierge right now.');
    } finally {
      setConciergeLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-semibold text-[#701C2C] mb-1">Freshly Prepared</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#242424]">
            Our Royal Menu
          </h1>
          <p className="text-sm text-[#6B6258] mt-1">
            {filteredItems.length} {filteredItems.length === 1 ? 'dish' : 'dishes'} available
            {!settings.acceptingOnlineOrders ? ' · Online ordering currently paused' : ''}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setConciergeOpen((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#D6A84B] bg-white text-[#701C2C] text-sm font-semibold hover:bg-[#FFF9F0] transition-colors whitespace-nowrap self-start md:self-auto cursor-pointer"
        >
          <MessageSquare className="w-4 h-4" />
          <span>{conciergeOpen ? 'Hide Dish Finder' : 'Quick Dish Finder'}</span>
        </button>
      </div>

      {/* Fast Gemini 3.5 Flash-Lite Dish Finder */}
      {conciergeOpen && (
        <section className="mb-8 bg-white rounded-xl border border-[#D6A84B]/70 p-5 animate-soft-rise">
          <div className="flex items-start justify-between gap-4 mb-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#242424]">
                Instant Menu Concierge
              </h2>
              <p className="text-xs text-[#6B6258]">
                Ask for spice levels, vegetarian combos, or pairings under a budget.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setConciergeOpen(false)}
              aria-label="Close dish finder"
              className="text-[#6B6258] hover:text-[#242424] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <form onSubmit={askConcierge} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={conciergePrompt}
              onChange={(e) => setConciergePrompt(e.target.value)}
              placeholder="E.g., Suggest a mild veg meal for 2 under ₹800"
              className="flex-1 rounded-lg border border-[#E7DCCB] bg-[#FFF9F0] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#D6A84B]"
            />
            <button
              type="submit"
              disabled={conciergeLoading || !conciergePrompt.trim()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#701C2C] text-[#FFF9F0] text-sm font-semibold hover:bg-[#521320] disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <Send className="w-4 h-4" />
              <span>{conciergeLoading ? 'Thinking...' : 'Recommend'}</span>
            </button>
          </form>
          {conciergeError && (
            <p className="mt-3 text-xs text-[#701C2C]">{conciergeError}</p>
          )}
          {conciergeReply && (
            <div className="mt-3 p-3.5 rounded-lg bg-[#FFF9F0] border border-[#E7DCCB] text-sm text-[#242424] leading-relaxed whitespace-pre-line">
              {conciergeReply}
            </div>
          )}
        </section>
      )}

      {/* Search & Filter Toolbar */}
      <div className="bg-white rounded-xl border border-[#E7DCCB] p-4 mb-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          {/* Search */}
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-[#8A7F73] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search biryani, paneer tikka, pizza..."
              aria-label="Search menu dishes"
              className="w-full rounded-lg border border-[#E7DCCB] bg-[#FFF9F0] pl-10 pr-4 py-2.5 text-sm text-[#242424] focus:outline-none focus:ring-2 focus:ring-[#D6A84B]"
            />
          </div>

          {/* Diet segmented filter */}
          <div className="md:col-span-3 flex items-center gap-1 p-1 rounded-lg bg-[#F5ECE0]">
            {(['all', 'veg', 'nonveg'] as const).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setDietFilter(opt)}
                className={`flex-1 py-1.5 px-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  dietFilter === opt
                    ? 'bg-white text-[#701C2C] shadow-sm'
                    : 'text-[#574F47] hover:text-[#242424]'
                }`}
              >
                {opt === 'all' ? 'All' : opt === 'veg' ? 'Veg' : 'Non-Veg'}
              </button>
            ))}
          </div>

          {/* Price filter */}
          <div className="md:col-span-2 flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#6B6258] shrink-0" aria-hidden="true" />
            <select
              aria-label="Maximum price filter"
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full rounded-lg border border-[#E7DCCB] bg-[#FFF9F0] px-2.5 py-2.5 text-xs font-medium text-[#242424] focus:outline-none focus:ring-2 focus:ring-[#D6A84B]"
            >
              <option value={2000}>Any price</option>
              <option value={250}>Under ₹250</option>
              <option value={400}>Under ₹400</option>
              <option value={600}>Under ₹600</option>
              <option value={1000}>Under ₹1,000</option>
            </select>
          </div>

          {/* Sort */}
          <div className="md:col-span-2">
            <select
              aria-label="Sort dishes"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="w-full rounded-lg border border-[#E7DCCB] bg-[#FFF9F0] px-2.5 py-2.5 text-xs font-medium text-[#242424] focus:outline-none focus:ring-2 focus:ring-[#D6A84B]"
            >
              <option value="recommended">Recommended</option>
              <option value="rating">Top Rated</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Food categories"
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={initialCategory === 'all'}
            onClick={() => onSelectCategory('all')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              initialCategory === 'all'
                ? 'bg-[#701C2C] text-[#FFF9F0]'
                : 'bg-[#FFF9F0] text-[#443C36] border border-[#E7DCCB] hover:border-[#701C2C]'
            }`}
          >
            All Categories
          </button>
          {activeCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={initialCategory === cat.id}
              onClick={() => onSelectCategory(cat.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                initialCategory === cat.id
                  ? 'bg-[#701C2C] text-[#FFF9F0]'
                  : 'bg-[#FFF9F0] text-[#443C36] border border-[#E7DCCB] hover:border-[#701C2C]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Menu Grid */}
      {filteredItems.length === 0 ? (
        <div className="bg-white rounded-xl border border-[#E7DCCB] p-12 text-center">
          <h3 className="font-display text-xl font-semibold text-[#242424]">
            No dishes match your filters
          </h3>
          <p className="text-sm text-[#6B6258] mt-1">
            Try clearing your search or widening your price range.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setDietFilter('all');
              setMaxPrice(2000);
              onSelectCategory('all');
            }}
            className="mt-5 px-5 py-2.5 rounded-lg bg-[#701C2C] text-[#FFF9F0] text-sm font-semibold hover:bg-[#521320] cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6 lg:gap-8">
          {filteredItems.map((item) => (
            <FoodCard
              key={item.id}
              item={item}
              onOpenDetails={onOpenDetails}
              onQuickAdd={onQuickAdd}
            />
          ))}
        </div>
      )}
    </div>
  );
};
