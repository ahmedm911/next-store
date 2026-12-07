'use client';
import axios from 'axios';
import { useSearchParams } from 'next/navigation';
import React, { useCallback, useEffect, useState } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import { useTheme } from 'next-themes';
import {
  EmbeddedCheckoutProvider,
  EmbeddedCheckout,
} from '@stripe/react-stripe-js';
import CheckoutProgressBar from '@/components/checkout/CheckoutProgressBar';

const stripePublishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
const stripePromise = stripePublishableKey ? loadStripe(stripePublishableKey) : null;

function CheckoutPage() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get('orderId');
  const cartId = searchParams.get('cartId');

  // All hooks must be called unconditionally before any early returns
  const { theme } = useTheme();
  const [stripeError, setStripeError] = useState<string | null>(null);

  const fetchClientSecret = useCallback(async () => {
    try {
      const response = await axios.post('/api/payment', { orderId, cartId });
      if (response.data.error) throw new Error(response.data.error);
      if (!response.data.clientSecret) throw new Error('No client secret returned from payment API');
      return response.data.clientSecret;
    } catch (error: any) {
      throw error;
    }
  }, [orderId, cartId]);

  useEffect(() => {
    // intentionally empty — kept for future side effects
  }, []);

  // Early returns after all hooks
  if (!orderId || !cartId) {
    return (
      <div className='flex flex-col items-center justify-center min-h-[400px] p-8'>
        <h2 className='text-2xl font-bold mb-4'>Checkout Error</h2>
        <p className='text-muted-foreground mb-4'>
          Missing order or cart information. Please try adding items to your cart again.
        </p>
        <a href='/cart' className='text-primary hover:underline'>
          Return to Cart
        </a>
      </div>
    );
  }

  if (!stripePublishableKey || !stripePromise) {
    return (
      <div className='flex flex-col items-center justify-center min-h-[400px] p-8'>
        <h2 className='text-2xl font-bold mb-4'>Stripe Configuration Error</h2>
        <p className='text-muted-foreground mb-4'>
          Stripe is not configured. Please add your Stripe keys to your environment variables.
        </p>
        <div className='bg-muted p-4 rounded-md text-sm'>
          <p className='font-semibold mb-2'>Required environment variables:</p>
          <ul className='list-disc list-inside space-y-1'>
            <li><code>NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY</code> - Your Stripe publishable key</li>
            <li><code>STRIPE_SECRET_KEY</code> - Your Stripe secret key (server-side only)</li>
          </ul>
          <p className='mt-4 text-xs text-muted-foreground'>
            Add these to your <code>.env.local</code> file and restart your dev server.
          </p>
        </div>
      </div>
    );
  }

  const options = { fetchClientSecret };

  return (
    <div id='checkout'>
      <CheckoutProgressBar currentStep='Payment' />
      {stripeError && (
        <div className='flex flex-col items-center justify-center min-h-[400px] p-8'>
          <h2 className='text-2xl font-bold mb-4'>Checkout Error</h2>
          <p className='text-muted-foreground mb-4'>{stripeError}</p>
          <a href='/cart' className='text-primary hover:underline'>
            Return to Cart
          </a>
        </div>
      )}
      {!stripeError && stripePromise && (
        <EmbeddedCheckoutProvider stripe={stripePromise} options={options}>
          <EmbeddedCheckout />
        </EmbeddedCheckoutProvider>
      )}
      {!stripeError && !stripePromise && (
        <div className='flex flex-col items-center justify-center min-h-[400px] p-8'>
          <h2 className='text-2xl font-bold mb-4'>Loading Stripe...</h2>
        </div>
      )}
    </div>
  );
}

export default CheckoutPage;
