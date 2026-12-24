"use client";

import { useRouter } from "next/navigation";
import { CheckCircle2, ArrowRight, ShieldCheck } from "lucide-react";

export default function StripeConnectSuccessPage() {
  const router = useRouter();

  return (
    <main className="min-h-screen bg-background flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg rounded-2xl border border-border bg-white p-8 sm:p-10 shadow-sm text-center">
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-green-50">
          <CheckCircle2
            size={42}
            className="text-green-600"
            strokeWidth={1.7}
          />
        </div>

        <h1 className="font-[var(--font-poppins)] text-2xl sm:text-3xl font-semibold text-primary-text mb-3">
          You're All Set!
        </h1>

        <p className="text-secondary-text text-sm sm:text-base leading-7 mb-8">
          Thank you for completing your Stripe account setup.
          Your account details are being processed.
        </p>

        <div className="flex items-center gap-3 rounded-xl border border-border bg-surface p-4 mb-8 text-left">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-green-50">
            <ShieldCheck className="text-green-600" size={23} />
          </div>

          <div>
            <h2 className="text-sm font-semibold text-primary-text">
              Stripe Connect
            </h2>
            <p className="text-xs text-muted-text mt-1">
              Onboarding completed. Please sign in to access your dashboard.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => router.push("/login")}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3.5 cursor-pointer text-white font-medium hover:bg-primary-hover transition-colors"
        >
          Go to Login
          <ArrowRight size={18} />
        </button>

        <p className="mt-6 text-xs text-muted-text">
          Sign in with your seller account to manage your store and track sales.
        </p>
      </div>
    </main>
  );
}