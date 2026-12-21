import { BRAND } from '../config/brand';

export const PLAN_PRICING = {
  trial: { name: 'Free Trial', monthly: 0, yearly: 0 },
  starter: { name: 'Starter', monthly: 499, yearly: 399 },
  growth: { name: 'Growth', monthly: 999, yearly: 799 },
  pro: { name: 'Pro', monthly: 1999, yearly: 1599 },
};

let scriptPromise = null;

export function loadRazorpayScript() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Razorpay Checkout requires a browser.'));
  }
  if (window.Razorpay) {
    return Promise.resolve(window.Razorpay);
  }
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(window.Razorpay));
      existing.addEventListener('error', () =>
        reject(new Error('Could not load Razorpay Checkout.'))
      );
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => {
      if (window.Razorpay) {
        resolve(window.Razorpay);
      } else {
        scriptPromise = null;
        reject(new Error('Razorpay SDK unavailable after load.'));
      }
    };
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error('Failed to load Razorpay Checkout. Check your internet connection.'));
    };
    document.body.appendChild(script);
  });

  return scriptPromise;
}

export async function openRazorpayCheckout(order) {
  const RazorpayCtor = await loadRazorpayScript();
  const planName = PLAN_PRICING[order.plan]?.name || order.plan;
  const cycleLabel = order.billingCycle === 'monthly' ? 'Monthly' : 'Yearly';

  return new Promise((resolve, reject) => {
    let settled = false;
    const rzp = new RazorpayCtor({
      key: order.keyId,
      amount: order.amount,
      currency: order.currency || 'INR',
      name: BRAND.productName,
      description: `${planName} Plan (${cycleLabel}) · ${order.storeName || ''}`,
      order_id: order.orderId,
      prefill: {
        name: order.ownerName || '',
        email: order.ownerEmail || '',
      },
      theme: {
        color: BRAND.colors.brand,
      },
      handler: (response) => {
        settled = true;
        resolve(response);
      },
      modal: {
        ondismiss: () => {
          if (!settled) {
            settled = true;
            const err = new Error('Payment cancelled.');
            err.cancelled = true;
            reject(err);
          }
        },
      },
    });

    rzp.on('payment.failed', (resp) => {
      if (!settled) {
        settled = true;
        reject(
          new Error(resp?.error?.description || 'Payment failed in Razorpay Checkout.')
        );
      }
    });

    rzp.open();
  });
}
