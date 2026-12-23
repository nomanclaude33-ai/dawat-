import React from 'react';
import { ArrowLeft, Mail, MapPin, Phone } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatINR } from '../../lib/pricing';

export type PolicyType = 'terms' | 'privacy' | 'refund' | 'shipping';

interface PolicyPageProps {
  type: PolicyType;
  onNavigate: (path: string) => void;
}

const POLICY_TABS: { type: PolicyType; label: string; href: string }[] = [
  { type: 'terms', label: 'Terms & Conditions', href: '/terms' },
  { type: 'privacy', label: 'Privacy Policy', href: '/privacy' },
  { type: 'refund', label: 'Cancellation & Refund', href: '/refund' },
  { type: 'shipping', label: 'Shipping & Delivery', href: '/shipping' },
];

const LAST_UPDATED = 'December 21, 2026';

export const PolicyPage: React.FC<PolicyPageProps> = ({ type, onNavigate }) => {
  const { settings } = useStore();

  const brand = settings.restaurantName;
  const email = settings.email;
  const phone = settings.phone;
  const address = settings.address;
  const hours = settings.openingHours;

  const titles: Record<PolicyType, { eyebrow: string; title: string; subtitle: string }> = {
    terms: {
      eyebrow: 'Legal & Terms',
      title: 'Terms & Conditions',
      subtitle: `Please read these terms carefully before placing an order with ${brand}.`,
    },
    privacy: {
      eyebrow: 'Data Protection',
      title: 'Privacy Policy',
      subtitle: `How ${brand} collects, uses, and protects your personal information.`,
    },
    refund: {
      eyebrow: 'Orders & Payments',
      title: 'Cancellation & Refund Policy',
      subtitle: 'Clear guidelines on order cancellations, quality issues, and refund timelines.',
    },
    shipping: {
      eyebrow: 'Fulfillment',
      title: 'Shipping & Delivery Policy',
      subtitle: 'Delivery hours, charges, estimated timelines, and takeaway pickup details.',
    },
  };

  const current = titles[type];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <button
        type="button"
        onClick={() => onNavigate('/')}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#701C2C] hover:underline mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Home</span>
      </button>

      {/* Policy Navigation Tabs */}
      <nav
        aria-label="Store policies"
        className="flex flex-wrap items-center gap-2 mb-8 pb-4 border-b border-[#E7DCCB]"
      >
        {POLICY_TABS.map((tab) => {
          const active = tab.type === type;
          return (
            <a
              key={tab.type}
              href={tab.href}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(tab.href);
              }}
              className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                active
                  ? 'bg-[#701C2C] text-[#FFF9F0]'
                  : 'bg-white text-[#443C36] border border-[#E7DCCB] hover:border-[#701C2C] hover:text-[#701C2C]'
              }`}
            >
              {tab.label}
            </a>
          );
        })}
        <a
          href="/contact"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/contact');
          }}
          className="px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap bg-white text-[#443C36] border border-[#E7DCCB] hover:border-[#701C2C] hover:text-[#701C2C] transition-colors"
        >
          Contact Us
        </a>
      </nav>

      {/* Document Card */}
      <article className="bg-white rounded-2xl border border-[#E7DCCB] p-6 sm:p-10 space-y-8">
        <header className="space-y-2 pb-6 border-b border-[#F0E6D8]">
          <p className="text-xs font-semibold text-[#701C2C]">{current.eyebrow}</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#242424]">
            {current.title}
          </h1>
          <p className="text-sm text-[#6B6258]">{current.subtitle}</p>
          <p className="text-xs text-[#8A7F73] pt-1">Last updated: {LAST_UPDATED}</p>
        </header>

        {type === 'terms' && (
          <div className="space-y-6 text-sm text-[#36302B] leading-relaxed">
            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#242424]">
                1. Acceptance of Terms
              </h2>
              <p>
                By accessing the {brand} website or placing an online order for delivery or
                takeaway pickup, you agree to be bound by these Terms &amp; Conditions, along with
                our Privacy Policy, Cancellation &amp; Refund Policy, and Shipping &amp; Delivery
                Policy.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#242424]">
                2. Menu, Pricing &amp; Taxes
              </h2>
              <p>
                All menu prices are listed in Indian Rupees (INR) and are subject to change without
                prior notice. Applicable GST ({settings.taxRatePercent}%), delivery charges, and
                valid coupon discounts are calculated authoritatively on our server and displayed
                before you confirm your order.
              </p>
              <p>
                Dish photographs are for presentation purposes. Preparation times and ingredient
                availability may vary during peak hours or festivals.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#242424]">
                3. Order Acceptance &amp; Payment
              </h2>
              <p>
                Submitting an order constitutes an offer to purchase. An order is formally accepted
                only when confirmed by the {brand} kitchen. We accept Cash on Delivery (COD), UPI,
                and supported online payment methods processed through authorized payment gateways
                such as Razorpay.
              </p>
              <p>
                Orders placed with online payment remain pending until payment authorization is
                verified. We reserve the right to refuse or cancel any order in cases of pricing
                error, suspected fraud, unserviceable address, or item unavailability.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#242424]">
                4. Customer Responsibilities
              </h2>
              <p>
                You agree to provide accurate contact information, a valid mobile number, and a
                complete delivery address with landmarks. If you sign in with an account, you are
                responsible for maintaining the confidentiality of your login credentials.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#242424]">
                5. Allergens &amp; Food Safety
              </h2>
              <p>
                Please mention any dietary restrictions or food allergies in the special
                instructions box when adding items to your cart. While vegetarian and
                non-vegetarian dishes are clearly labeled, our kitchen handles dairy, nuts, gluten,
                and spices in a shared environment.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#242424]">
                6. Intellectual Property &amp; Conduct
              </h2>
              <p>
                All content on this website — including the {brand} name, logo, menu descriptions,
                and imagery — is owned by or licensed to {brand}. You may not copy, scrape, misuse,
                or interfere with the operation or security of the website.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#242424]">
                7. Limitation of Liability &amp; Governing Law
              </h2>
              <p>
                To the extent permitted by Indian law, {brand} shall not be liable for indirect,
                incidental, or consequential damages arising from use of the website or delivery
                delays caused by factors beyond our reasonable control. These terms are governed by
                the laws of India, and disputes shall be subject to the jurisdiction of the local
                courts where {brand} operates.
              </p>
            </section>
          </div>
        )}

        {type === 'privacy' && (
          <div className="space-y-6 text-sm text-[#36302B] leading-relaxed">
            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#242424]">
                1. Information We Collect
              </h2>
              <p>When you browse, sign in, or place an order on {brand}, we may collect:</p>
              <ul className="list-disc pl-5 space-y-1">
                <li>Contact details: name, mobile number, and optional email address.</li>
                <li>Delivery details: street address, landmark, and special order notes.</li>
                <li>Order &amp; transaction metadata: ordered items, totals, coupon codes, order status, and payment reference IDs.</li>
                <li>Account authentication details if you choose to sign in via Google.</li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#242424]">
                2. How We Use Your Information
              </h2>
              <ul className="list-disc pl-5 space-y-1">
                <li>To prepare, confirm, deliver, and provide live status tracking for your food orders.</li>
                <li>To verify payments, issue order receipts, and process eligible refunds.</li>
                <li>To respond to customer support inquiries, catering requests, and order issues.</li>
                <li>To prevent fraudulent transactions and protect platform security.</li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#242424]">
                3. Payment Security
              </h2>
              <p>
                We do <strong>not</strong> store your credit/debit card numbers, CVV, netbanking
                passwords, or UPI PINs on our servers. Online payments are processed securely by
                PCI-DSS compliant payment partners such as Razorpay over encrypted HTTPS
                connections.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#242424]">
                4. Data Sharing &amp; Storage
              </h2>
              <p>
                We do not sell or rent your personal data. We share limited necessary information
                only with our kitchen and delivery staff (to fulfill orders), authorized payment
                gateways (to process payments), cloud database/hosting providers (such as Google
                Firebase), or government authorities when required by law.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#242424]">
                5. Cookies &amp; Local Storage
              </h2>
              <p>
                Our website uses essential browser storage to keep items in your shopping cart and
                maintain signed-in sessions smoothly across page reloads.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#242424]">
                6. Your Rights &amp; Data Requests
              </h2>
              <p>
                You may update your profile details and saved addresses anytime from the{' '}
                <strong>My Orders &amp; Account</strong> page. To request access to, correction of,
                or deletion of your personal data, please email us at{' '}
                <a href={`mailto:${email}`} className="text-[#701C2C] font-medium hover:underline">
                  {email}
                </a>
                .
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#242424]">
                7. Policy Updates
              </h2>
              <p>
                We may revise this Privacy Policy periodically to reflect operational or legal
                changes. Any updates will appear on this page with a revised &ldquo;Last updated&rdquo;
                date.
              </p>
            </section>
          </div>
        )}

        {type === 'refund' && (
          <div className="space-y-6 text-sm text-[#36302B] leading-relaxed">
            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#242424]">
                1. Customer Order Cancellations
              </h2>
              <p>
                You can cancel an order at no charge while its status is still{' '}
                <strong>Order Placed</strong> (before our kitchen begins preparation) from{' '}
                <strong>My Orders</strong> or by calling us immediately at{' '}
                <span className="tabular-nums font-medium">{phone}</span>.
              </p>
              <p>
                Because freshly cooked food is perishable, orders that have already entered{' '}
                <strong>Preparing</strong>, <strong>Ready / Out for Delivery</strong>, or{' '}
                <strong>Completed</strong> stages generally cannot be cancelled or refunded for
                change of mind.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#242424]">
                2. Cancellations by {brand}
              </h2>
              <p>
                If we must cancel your order due to dish unavailability, kitchen closure, severe
                weather, or an unserviceable delivery location, any verified prepaid amount will be
                refunded in full (100%).
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#242424]">
                3. Wrong, Missing, or Damaged Items
              </h2>
              <p>
                If you receive an incorrect dish, missing item, or spilled/damaged packaging,
                please contact us within <strong>2 hours of delivery</strong> with your Order ID,
                registered mobile number, and clear photos of the item received. After verification,
                we will offer either a replacement item or a full/partial refund.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#242424]">
                4. Refund Processing Timeline
              </h2>
              <ul className="list-disc pl-5 space-y-1">
                <li>
                  Approved refunds for prepaid online orders (Cards, Netbanking, UPI via Razorpay)
                  are initiated within <strong>1–2 business days</strong>.
                </li>
                <li>
                  Depending on your bank or payment provider, funds typically reflect in the
                  original payment account within <strong>5–7 business days</strong>.
                </li>
                <li>
                  Cash on Delivery (COD) orders that are cancelled before delivery require no refund
                  as no payment has been collected.
                </li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#242424]">
                5. How to Request a Refund
              </h2>
              <p>
                Please reach out to our support team with your Order ID and registered mobile
                number at{' '}
                <a href={`mailto:${email}`} className="text-[#701C2C] font-medium hover:underline">
                  {email}
                </a>{' '}
                or call <span className="tabular-nums font-medium">{phone}</span> during business
                hours ({hours}).
              </p>
            </section>
          </div>
        )}

        {type === 'shipping' && (
          <div className="space-y-6 text-sm text-[#36302B] leading-relaxed">
            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#242424]">
                1. Delivery Area &amp; Operating Hours
              </h2>
              <p>
                {brand} delivers freshly prepared food within our serviceable city zones around{' '}
                {address}. Online ordering and doorstep delivery operate during our kitchen hours:{' '}
                <strong>{hours}</strong>.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#242424]">
                2. Estimated Preparation &amp; Delivery Time
              </h2>
              <p>
                Most orders are prepared and delivered within <strong>30 to 50 minutes</strong> of
                order confirmation. Large family combos, catering orders, heavy rain, traffic, or
                peak weekend dining hours may slightly extend delivery times. You can track live
                kitchen progress anytime on the <strong>My Orders</strong> page.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#242424]">
                3. Delivery Charges &amp; Minimum Order
              </h2>
              <ul className="list-disc pl-5 space-y-1 tabular-nums">
                <li>
                  Minimum order value: <strong>{formatINR(settings.minOrderValue)}</strong>
                </li>
                <li>
                  Standard delivery fee: <strong>{formatINR(settings.deliveryCharge)}</strong>
                </li>
                <li>
                  Free delivery threshold:{' '}
                  <strong>Free on orders of {formatINR(settings.freeDeliveryThreshold)} or above</strong>
                </li>
                <li>
                  Takeaway pickup orders: <strong>Free (no delivery charge)</strong>
                </li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#242424]">
                4. Takeaway Pickup
              </h2>
              <p>
                If you select <strong>Takeaway Pickup</strong> at checkout, your order is typically
                ready within <strong>20–30 minutes</strong>. Please show your Order ID at our
                counter ({address}) when collecting your meal.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#242424]">
                5. Address Accuracy &amp; Failed Deliveries
              </h2>
              <p>
                Please ensure your delivery address, landmark, and mobile number are accurate and
                that someone is available to receive the order. If our delivery partner cannot reach
                you after repeated calls and waiting at the provided address, the order may be
                marked undeliverable without refund for perishable food items.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#242424]">
                6. Digital Order Confirmation
              </h2>
              <p>
                Upon successful order placement, a unique Order ID and live order tracking summary
                are displayed immediately on screen so you can verify items, pricing, and delivery
                progress at any time.
              </p>
            </section>
          </div>
        )}

        {/* Shared Merchant Contact Block (required by Razorpay reviewer guidelines) */}
        <footer className="pt-6 border-t border-[#F0E6D8] bg-[#FFF9F0] rounded-xl p-5 space-y-2.5 text-sm text-[#443C36]">
          <h3 className="font-display text-lg font-semibold text-[#242424]">
            Questions or Support? Contact {brand}
          </h3>
          <p className="flex items-start gap-2.5">
            <MapPin className="w-4 h-4 text-[#701C2C] mt-0.5 shrink-0" />
            <span>{address}</span>
          </p>
          <p className="flex items-center gap-2.5">
            <Phone className="w-4 h-4 text-[#701C2C] shrink-0" />
            <a
              href={`tel:${phone.replace(/\s/g, '')}`}
              className="tabular-nums hover:text-[#701C2C]"
            >
              {phone}
            </a>
          </p>
          <p className="flex items-center gap-2.5">
            <Mail className="w-4 h-4 text-[#701C2C] shrink-0" />
            <a href={`mailto:${email}`} className="hover:text-[#701C2C]">
              {email}
            </a>
          </p>
        </footer>
      </article>
    </div>
  );
};
