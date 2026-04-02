import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';

@Injectable()
export class StripeService {
  public stripe: Stripe;

  constructor(private readonly configService: ConfigService) {
    this.stripe = new Stripe(
      this.configService.getOrThrow<string>('STRIPE_SECRET_KEY'),
      {
        apiVersion: '2026-02-25.clover',
      },
    );
  }

  getStripeInstance() {
    return this.stripe;
  }

  async createCustomer({
    name,
    email,
    phone,
  }: {
    name: string;
    email: string;
    phone?: string;
  }) {
    return this.stripe.customers.create({
      name,
      email,
      ...(phone && { phone }),
      description: 'Customer for Glam Book',
    });
  }

  async createPaymentIntent(amount: number) {
    return this.stripe.paymentIntents.create({
      amount,
      currency: 'inr',
      automatic_payment_methods: {
        enabled: true,
        allow_redirects: 'never',
      },
    });
  }

  async createCheckoutSession({
    lineItems,
    transactionId,
    userId,
    email,
  }: {
    lineItems: Stripe.Checkout.SessionCreateParams.LineItem[];
    transactionId: string;
    userId: string;
    email: string;
  }) {
    const frontendUrl = this.configService.getOrThrow<string>('FRONTEND_URL');

    return this.stripe.checkout.sessions.create({
      customer_email: email,
      payment_method_types: ['card'],
      line_items: lineItems,
      mode: 'payment',
      payment_intent_data: {
        metadata: {
          transactionId,
          userId,
        },
      },
      success_url: `${frontendUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${frontendUrl}/checkout/cancel`,
    });
  }

  async refundPayment(paymentIntentId: string) {
    return this.stripe.refunds.create({
      payment_intent: paymentIntentId,
    });
  }

  async checkPaymentStatus(sessionId: string) {
    return this.stripe.checkout.sessions.retrieve(sessionId, {
      expand: ['payment_intent'],
    });
  }

  constructEventFromPayload(payload: Buffer, signature: string) {
    const webhookSecret = this.configService.getOrThrow<string>(
      'STRIPE_WEBHOOK_SECRET',
    );

    return this.stripe.webhooks.constructEvent(
      payload,
      signature,
      webhookSecret,
    );
  }
}
