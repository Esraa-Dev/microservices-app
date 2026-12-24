
'use client';

import { useCallback, useEffect, useRef, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  CheckCircle2,
  Truck,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useStore } from '@/store';
import axiosInstance from '@/utils/axiosInstance';
import Link from 'next/link';

type ConfirmationStatus = 'loading' | 'success' | 'error';

const PaymentSuccessContent = () => {
  const searchParams = useSearchParams();
  const router = useRouter();

  const sessionId = searchParams.get('sessionId');
  const paymentIntentId = searchParams.get('payment_intent');
  const redirectStatus = searchParams.get('redirect_status');

  const [status, setStatus] = useState<ConfirmationStatus>('loading');
  const [errorMessage, setErrorMessage] = useState('');

  const requestStarted = useRef(false);

  const confirmOrder = useCallback(async () => {
    if (!sessionId || !paymentIntentId) {
      setStatus('error');
      setErrorMessage(
        'Payment information is missing. Please contact support if your payment was charged.',
      );
      return;
    }

    if (redirectStatus === 'failed') {
      setStatus('error');
      setErrorMessage('Your payment was not completed. Please try again.');
      return;
    }

    if (requestStarted.current) return;

    requestStarted.current = true;
    setStatus('loading');
    setErrorMessage('');

    try {
      const response = await axiosInstance.post('/order/confirm-order', {
        sessionId,
        paymentIntentId,
      });

      if (!response.data?.success) {
        throw new Error(
          response.data?.message || 'Could not confirm your order.',
        );
      }

      useStore.setState({ cart: [] });

      setStatus('success');

      confetti({
        particleCount: 120,
        spread: 70,
        origin: { y: 0.6 },
      });
    } catch (error: any) {
      console.error('Order confirmation failed:', error);

      setStatus('error');
      setErrorMessage(
        error?.response?.data?.message ||
          error?.message ||
          'We could not confirm your order. Your payment may still have succeeded. Please retry.',
      );

      requestStarted.current = false;
    }
  }, [sessionId, paymentIntentId, redirectStatus]);

  useEffect(() => {
    confirmOrder();
  }, [confirmOrder]);

  if (status === 'loading') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="w-full max-w-md rounded-2xl border border-border bg-white p-9 text-center shadow-sm">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-orange-50">
            <div className="h-7 w-7 animate-pulse rounded-full bg-primary" />
          </div>

          <h1 className="text-xl font-semibold text-primary-text">
            Confirming Your Order
          </h1>

          <p className="mt-3 text-sm leading-6 text-secondary-text">
            We're verifying your payment and preparing your order.
            This may take a few moments.
          </p>

          <div className="mt-7 h-1.5 w-full overflow-hidden rounded-full bg-surface">
            <div className="h-full w-1/3 animate-[loading_1.5s_ease-in-out_infinite] rounded-full bg-primary" />
          </div>

          <style jsx>{`
            @keyframes loading {
              0% {
                transform: translateX(-100%);
              }
              100% {
                transform: translateX(300%);
              }
            }
          `}</style>

          <p className="mt-4 text-xs text-muted-text">
            Please don't close this page.
          </p>
        </div>
      </main>
    );
  }

  if (status === 'error') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-border bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-600">
            <AlertCircle size={36} />
          </div>

          <h1 className="text-2xl font-semibold text-primary-text">
            Order Confirmation Pending
          </h1>

          <p className="mt-2 text-sm leading-6 text-secondary-text">
            {errorMessage}
          </p>

          {sessionId && (
            <p className="mt-4 break-all rounded-lg bg-surface px-3 py-2 text-xs text-muted-text">
              Session ID: {sessionId}
            </p>
          )}

          <div className="mt-8 space-y-3">
            <button
              type="button"
              onClick={() => {
                requestStarted.current = false;
                confirmOrder();
              }}
              className="flex h-11 w-full cursor-pointer items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-white transition hover:brightness-95"
            >
              Retry Confirmation
            </button>

            <Link
              href="/"
              className="flex h-11 w-full items-center justify-center rounded-lg border border-border bg-white text-sm font-medium text-primary-text transition hover:bg-surface"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-border bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          <CheckCircle2 size={36} />
        </div>

        <h1 className="text-2xl font-semibold text-primary-text">
          Payment Successful
        </h1>

        <p className="mt-2 text-sm text-secondary-text">
          Thank you for your purchase. Your order has been confirmed successfully.
        </p>

        {sessionId && (
          <p className="mt-3 truncate rounded-lg bg-surface px-3 py-1.5 text-xs text-muted-text">
            Session ID:{' '}
            <span className="font-mono text-primary-text">
              {sessionId}
            </span>
          </p>
        )}

        <div className="mt-8 space-y-3">
          <button
            type="button"
            onClick={() => router.replace('/profile?active=my+orders')}
            className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-white transition hover:brightness-95 cursor-pointer"
          >
            <Truck size={17} />
            <span>Track Order</span>
            <ArrowRight size={16} />
          </button>

          <Link
            href="/"
            className="flex h-11 w-full items-center justify-center rounded-lg border border-border bg-white text-sm font-medium text-primary-text transition hover:bg-surface"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </main>
  );
};

const PaymentSuccessPage = () => {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background">
          <div className="h-7 w-7 animate-pulse rounded-full bg-primary" />
        </div>
      }
    >
      <PaymentSuccessContent />
    </Suspense>
  );
};

export default PaymentSuccessPage;
