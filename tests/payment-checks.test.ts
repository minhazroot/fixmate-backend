import test from 'node:test';
import assert from 'node:assert/strict';
import type Stripe from 'stripe';
import {paidSessionFacts,verifyBookingPayment} from '../src/services/payment-checks.js';
const session={id:'cs_test_fixture',livemode:false,mode:'payment',payment_status:'paid',currency:'usd',metadata:{bookingId:'123',customerEmail:'user@example.com'},payment_intent:'pi_fixture',amount_total:2500} as unknown as Stripe.Checkout.Session;
test('paid session extracts trusted metadata',()=>{assert.equal(paidSessionFacts(session,'user@example.com').transactionId,'pi_fixture')});
test('reject wrong owner, unpaid, live, currency and stale sessions',()=>{assert.throws(()=>paidSessionFacts(session,'other@example.com'));assert.throws(()=>paidSessionFacts({...session,payment_status:'unpaid'}));assert.throws(()=>paidSessionFacts({...session,livemode:true}));assert.throws(()=>paidSessionFacts({...session,currency:'eur'}));assert.throws(()=>verifyBookingPayment(session,{finalAmount:26}));assert.throws(()=>verifyBookingPayment(session,{finalAmount:25,checkoutSessionId:'cs_test_different'}));assert.doesNotThrow(()=>verifyBookingPayment(session,{finalAmount:25,checkoutSessionId:session.id}))});
