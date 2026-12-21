import React, { useState } from 'react';
import { Clock, Mail, MapPin, Phone, Send } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { HERO_IMAGE, IMG_BIRYANI } from '../../data/seedData';
import { SafeImage } from '../common/SafeImage';

export const AboutPage: React.FC<{ onNavigate: (p: string) => void }> = ({ onNavigate }) => {
  const { settings } = useStore();

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
        <div className="space-y-5">
          <p className="text-xs font-semibold text-[#701C2C]">Our Heritage</p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#242424] leading-tight [text-wrap:balance]">
            Hospitality steeped in saffron, charcoal, and craft.
          </h1>
          <p className="text-base text-[#574F47] leading-relaxed">
            Founded in 2018 in the heart of Banjara Hills, {settings.restaurantName} brings
            together time-honored Mughlai kitchens and contemporary comfort. Every biryani is
            sealed in a hand-hammered copper handi over slow embers, every dal simmers for
            twenty-four hours, and every tandoori platter is finished to order.
          </p>
          <p className="text-sm text-[#6B6258] leading-relaxed">
            Whether you are ordering a weeknight dinner for two or a grand celebration feast
            for forty, our kitchen treats every parcel like an invitation to the family table.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/menu')}
            className="px-6 py-3 rounded-lg bg-[#701C2C] text-[#FFF9F0] text-sm font-semibold hover:bg-[#521320] cursor-pointer"
          >
            Explore Our Menu
          </button>
        </div>
        <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-[#E7DCCB]">
          <SafeImage src={IMG_BIRYANI} alt="Dawat Hub slow-cooked saffron biryani" />
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-6 border-t border-[#E7DCCB]">
        <div>
          <p className="font-display text-3xl font-bold text-[#701C2C] tabular-nums">24 hrs</p>
          <h3 className="text-base font-semibold text-[#242424] mt-1">Slow-Simmered Depth</h3>
          <p className="text-sm text-[#6B6258] mt-1">
            Our signature Dal Dawat Makhani rests gently over dying tandoor coals overnight.
          </p>
        </div>
        <div>
          <p className="font-display text-3xl font-bold text-[#701C2C] tabular-nums">9 Categories</p>
          <h3 className="text-base font-semibold text-[#242424] mt-1">Built for Every Craving</h3>
          <p className="text-sm text-[#6B6258] mt-1">
            From Nizami biryanis and sizzling kebabs to Indo-Chinese wok bowls and wood-fired pizzas.
          </p>
        </div>
        <div>
          <p className="font-display text-3xl font-bold text-[#701C2C] tabular-nums">100% Fresh</p>
          <h3 className="text-base font-semibold text-[#242424] mt-1">Zero Shortcut Spices</h3>
          <p className="text-sm text-[#6B6258] mt-1">
            Whole cardamom, saffron, and Kashmiri chillies roasted and stone-ground daily.
          </p>
        </div>
      </section>

      <section className="rounded-2xl overflow-hidden border border-[#E7DCCB] relative h-72">
        <SafeImage src={HERO_IMAGE} alt="Dawat Hub banquet spread" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent flex items-end p-8">
          <div className="text-[#FFF9F0] max-w-lg">
            <h2 className="font-display text-2xl sm:text-3xl font-bold">
              Hosting a gathering?
            </h2>
            <p className="text-sm text-[#EDE3D5] mt-1">
              Talk to our catering desk or plan a custom feast menu on our Contact page.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

export const ContactPage: React.FC = () => {
  const { settings, showToast } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');

  // Deep Feast / Catering Planner backed by gemini-4-carbon (thinking_level: high)
  const [planPrompt, setPlanPrompt] = useState('');
  const [planReply, setPlanReply] = useState('');
  const [planError, setPlanError] = useState('');
  const [planLoading, setPlanLoading] = useState(false);

  const handleInquiry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !message.trim()) return;
    showToast('Thank you! Our team received your message and will reply shortly.');
    setName('');
    setEmail('');
    setMessage('');
  };

  const handleFeastPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!planPrompt.trim()) return;
    setPlanLoading(true);
    setPlanError('');
    setPlanReply('');
    try {
      const res = await fetch('/api/ai/deep-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: planPrompt }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPlanError(data.error || 'Could not generate catering plan.');
      } else {
        setPlanReply(data.reply);
      }
    } catch {
      setPlanError('Unable to reach the catering planner right now.');
    } finally {
      setPlanLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div>
        <p className="text-xs font-semibold text-[#701C2C] mb-1">Get in Touch</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#242424]">
          Contact & Catering
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 bg-white rounded-xl border border-[#E7DCCB] p-6 space-y-5 h-fit">
          <h2 className="font-display text-xl font-semibold text-[#242424]">Visit Us</h2>
          <div className="space-y-4 text-sm text-[#443C36]">
            <p className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-[#701C2C] mt-1 shrink-0" />
              <span>{settings.address}</span>
            </p>
            <p className="flex items-center gap-3 tabular-nums">
              <Phone className="w-4 h-4 text-[#701C2C] shrink-0" />
              <span>{settings.phone}</span>
            </p>
            <p className="flex items-center gap-3">
              <Mail className="w-4 h-4 text-[#701C2C] shrink-0" />
              <span>{settings.email}</span>
            </p>
            <p className="flex items-start gap-3">
              <Clock className="w-4 h-4 text-[#701C2C] mt-1 shrink-0" />
              <span>{settings.openingHours}</span>
            </p>
          </div>
          {settings.mapsUrl && (
            <a
              href={settings.mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-block text-xs font-semibold text-[#701C2C] underline underline-offset-4"
            >
              Open in Google Maps
            </a>
          )}
        </div>

        <form
          onSubmit={handleInquiry}
          className="lg:col-span-7 bg-white rounded-xl border border-[#E7DCCB] p-6 space-y-4"
        >
          <h2 className="font-display text-xl font-semibold text-[#242424]">Send a Message</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="rounded-lg border border-[#E7DCCB] bg-[#FFF9F0] px-3.5 py-2.5 text-sm"
            />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              className="rounded-lg border border-[#E7DCCB] bg-[#FFF9F0] px-3.5 py-2.5 text-sm"
            />
          </div>
          <textarea
            rows={4}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Tell us about your feedback, reservation, or catering inquiry..."
            className="w-full rounded-lg border border-[#E7DCCB] bg-[#FFF9F0] px-3.5 py-2.5 text-sm"
          />
          <button
            type="submit"
            className="px-6 py-2.5 rounded-lg bg-[#701C2C] text-[#FFF9F0] text-sm font-semibold hover:bg-[#521320] cursor-pointer"
          >
            Send Message
          </button>
        </form>
      </div>

      {/* Deep Reasoning Feast & Catering Planner (gemini-4-carbon) */}
      <section className="bg-white rounded-2xl border border-[#D6A84B]/70 p-6 sm:p-8 space-y-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#242424]">
            Custom Feast & Event Menu Planner
          </h2>
          <p className="text-sm text-[#6B6258] mt-1">
            Describe your guest count, vegetarian/non-vegetarian split, spice preferences, and
            budget for a deeply reasoned banquet breakdown built from our live menu.
          </p>
        </div>
        <form onSubmit={handleFeastPlan} className="space-y-3">
          <textarea
            rows={3}
            value={planPrompt}
            onChange={(e) => setPlanPrompt(e.target.value)}
            placeholder="E.g., Plan a birthday dinner for 18 guests (8 vegetarian, 10 non-vegetarian) with starters, biryanis, desserts, and drinks under ₹12,000 total."
            className="w-full rounded-lg border border-[#E7DCCB] bg-[#FFF9F0] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#D6A84B]"
          />
          <button
            type="submit"
            disabled={planLoading || !planPrompt.trim()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#701C2C] text-[#FFF9F0] text-sm font-semibold hover:bg-[#521320] disabled:opacity-60 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>{planLoading ? 'Analyzing feast plan...' : 'Generate Feast Plan'}</span>
          </button>
        </form>
        {planError && (
          <p className="text-xs text-[#701C2C]">{planError}</p>
        )}
        {planReply && (
          <div className="p-4 rounded-xl bg-[#FFF9F0] border border-[#E7DCCB] text-sm text-[#242424] leading-relaxed whitespace-pre-line">
            {planReply}
          </div>
        )}
      </section>
    </div>
  );
};
