import type Stripe from 'stripe';
import {HttpError} from '../utils/http.js';
import {moneyCents} from '../models/domain.js';
export function paidSessionFacts(s:Stripe.Checkout.Session,owner?:string){
 if(s.livemode||s.mode!=='payment'||s.payment_status!=='paid'||s.currency!=='usd'||!s.metadata?.bookingId||!s.metadata.customerEmail||!s.id.startsWith('cs_test_'))throw new HttpError(409,'Payment not verified');
 const bookingId=s.metadata.bookingId,customerEmail=s.metadata.customerEmail;
 if(owner&&owner!==customerEmail)throw new HttpError(403,'Payment does not belong to you');
 const transactionId=typeof s.payment_intent==='string'?s.payment_intent:s.payment_intent?.id;
 if(!transactionId)throw new HttpError(409,'Missing payment intent');
 return {bookingId,customerEmail,transactionId};
}
export function verifyBookingPayment(s:Stripe.Checkout.Session,b:{finalAmount:number;checkoutSessionId?:string}){
 if(s.amount_total!==moneyCents(b.finalAmount)||(b.checkoutSessionId&&b.checkoutSessionId!==s.id))throw new HttpError(409,'Booking, checkout session or amount does not match');
}
