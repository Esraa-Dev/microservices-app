'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Appearance, loadStripe, Stripe } from '@stripe/stripe-js';
import { Elements } from '@stripe/react-stripe-js';
import axiosInstance from '@/utils/axiosInstance';
import toast from 'react-hot-toast';
import { Loader2 } from 'lucide-react';
import CheckoutForm from '@/shared/components/checkout/checkout-form';

const stripePublishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
const stripePromise: Promise<Stripe | null> | null = stripePublishableKey
  ? loadStripe(stripePublishableKey)
  : null;

const CheckoutContent = () => {
  const searchParams = useSearchParams();
  const router = useRouter();

  const sessionId = searchParams.get('sessionId');
  const [clientSecret, setClientSecret] = useState('');

  const [cart, setCart] = useState<any[]>([]);
  const [coupon, setCoupon] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!stripePublishableKey) {
      setError('Missing NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY');
      setLoading(false);
      return;
    }

    if (!sessionId) {
      setError('Missing session ID');
      setLoading(false);
      return;
    }

    const fetchPaymentSession = async () => {
      try {
        const res = await axiosInstance.get(
          `/order/verify-payment-session?sessionId=${sessionId}`,
        );
        const sessionData = res.data.data;

        setCart(sessionData.cart || []);
        setCoupon(sessionData.coupon || '');

        const totalAmount = sessionData.totalAmount;
        const sellerStripeAccountId = sessionData.sellerData?.[0]?.stripeId;

        const intentRes = await axiosInstance.post(
          '/order/create-payment-intent',
          {
            amount: totalAmount,
            sellerStripeAccountId,
            sessionId,
          },
        );

        setClientSecret(intentRes.data.clientSecret);
      } catch (err: any) {
        setError(
          err?.response?.data?.message || 'Failed to load checkout session',
        );
        toast.error('Failed to initialize payment');
      } finally {
        setLoading(false);
      }
    };

    fetchPaymentSession();
  }, [sessionId]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-screen flex-col items-center justify-center bg-background text-center">
        <p className="font-semibold text-red-500">{error}</p>
        <button
          type="button"
          onClick={() => router.push('/cart')}
          className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm text-white"
        >
          Return to Cart
        </button>
      </div>
    );
  }

  const appearance: Appearance = {
    theme: 'stripe',
  };

  return (
    <main className="min-h-screen bg-background px-4 py-12">
      <div className="mx-auto max-w-xl rounded-xl border border-border bg-white p-6 shadow-sm">
        <h1 className="mb-6 text-xl font-semibold text-primary-text">
          Complete Your Payment
        </h1>

        {clientSecret && stripePromise && (
          <Elements
            stripe={stripePromise}
            options={{ clientSecret, appearance }}
          >
            <CheckoutForm
              clientSecret={clientSecret}
              cart={cart}
              coupon={coupon}
              sessionId={sessionId || ''}
            />
          </Elements>
        )}
      </div>
    </main>
  );
};

const CheckoutPage = () => {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen items-center justify-center bg-background">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  );
};

export default CheckoutPage;