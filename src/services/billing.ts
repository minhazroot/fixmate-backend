import Stripe from 'stripe';
import {client,bookings,payments} from '../config/db.js';
import {env} from '../config/env.js';
import {HttpError,id} from '../utils/http.js';
import {moneyCents,type Actor} from '../models/domain.js';
const stripe=env.STRIPE_SECRET_KEY?new Stripe(env.STRIPE_SECRET_KEY):null;
function configured(){if(!stripe)throw new HttpError(503,'Stripe test mode is not configured');return stripe}
export async function checkout(actor:Actor,bookingId:string){
 const api=configured();const oid=id(bookingId);
 let b=await bookings.findOne({_id:oid,customerEmail:actor.email,status:'completed',paymentStatus:'unpaid'});if(!b)throw new HttpError(409,'Only your completed unpaid booking can be paid');
 if(b.checkoutSessionId){const old=await api.checkout.sessions.retrieve(b.checkoutSessionId);if(old.status==='open'&&old.url)return {url:old.url,sessionId:old.id};if(old.payment_status==='paid'){await finalize(old,actor.email);return {alreadyPaid:true,sessionId:old.id}}if(old.status!=='expired')throw new HttpError(409,'Payment is processing');const updated=await bookings.findOneAndUpdate({_id:oid,checkoutSessionId:old.id,paymentStatus:'unpaid'},{$unset:{checkoutSessionId:'',checkoutStartedAt:''},$inc:{checkoutAttempt:1}},{returnDocument:'after'});if(!updated)throw new HttpError(409,'Checkout changed; retry');b=updated}
 const amount=moneyCents(b.finalAmount);const attempt=b.checkoutAttempt||0;
 const attemptFilter=attempt===0?{$or:[{checkoutAttempt:0},{checkoutAttempt:{$exists:false}}]}:{checkoutAttempt:attempt};
 await bookings.updateOne({_id:oid,paymentStatus:'unpaid',...attemptFilter,checkoutStartedAt:{$exists:false}},{$set:{checkoutStartedAt:new Date()}});
 const locked=await bookings.findOne({_id:oid,paymentStatus:'unpaid',...attemptFilter});if(!locked?.checkoutStartedAt)throw new HttpError(409,'Checkout changed; refresh');
 if(locked.checkoutSessionId){const session=await api.checkout.sessions.retrieve(locked.checkoutSessionId);if(session.status==='open'&&session.url)return {url:session.url,sessionId:session.id};throw new HttpError(409,'Checkout changed; refresh')}
 if(Date.now()-locked.checkoutStartedAt.getTime()>20*60*60*1000)throw new HttpError(409,'Checkout requires reconciliation before retrying');
 const session=await api.checkout.sessions.create({mode:'payment',customer_email:actor.email,line_items:[{price_data:{currency:'usd',unit_amount:amount,product_data:{name:b.serviceTitle}},quantity:1}],metadata:{bookingId:String(oid),customerEmail:actor.email},success_url:env.CLIENT_ORIGIN+'/payment/success?session_id={CHECKOUT_SESSION_ID}',cancel_url:env.CLIENT_ORIGIN+'/payment/cancel'},{idempotencyKey:'fixmate-booking-'+oid.toHexString()+'-'+attempt});
 await bookings.updateOne({_id:oid,status:'completed',paymentStatus:'unpaid',...(attempt===0?{$or:[{checkoutAttempt:0},{checkoutAttempt:{$exists:false}}]}:{checkoutAttempt:attempt})},{$set:{checkoutSessionId:session.id}});
 return {url:session.url,sessionId:session.id};
}
export async function finalize(s:Stripe.Checkout.Session,owner?:string){
 if(s.livemode||s.mode!=='payment'||s.payment_status!=='paid'||s.currency!=='usd'||!s.metadata?.bookingId||!s.metadata.customerEmail)throw new HttpError(409,'Payment not verified');
 const bookingId=s.metadata.bookingId;const customerEmail=s.metadata.customerEmail;if(owner&&owner!==customerEmail)throw new HttpError(403,'Payment does not belong to you');
 const transactionId=typeof s.payment_intent==='string'?s.payment_intent:s.payment_intent?.id;if(!transactionId)throw new HttpError(409,'Missing payment intent');
 const tx=client.startSession();try{return await tx.withTransaction(async()=>{
 const b=await bookings.findOne({_id:id(bookingId),customerEmail,status:'completed'},{session:tx});if(!b||s.amount_total!==moneyCents(b.finalAmount))throw new HttpError(409,'Booking or amount does not match');
 const previous=await payments.findOne({bookingId},{session:tx});if(previous){if(previous.stripeSessionId!==s.id)throw new HttpError(409,'A different payment already exists for this booking');return previous}
 if(b.paymentStatus!=='unpaid')throw new HttpError(409,'Booking already paid');
 const doc={bookingId,serviceTitle:b.serviceTitle,customerName:b.customerName,customerEmail:b.customerEmail,technicianName:b.technicianName,technicianEmail:b.technicianEmail,amount:b.finalAmount,currency:'usd',transactionId,stripeSessionId:s.id,paymentStatus:'paid',paidAt:new Date()};
 const result=await payments.insertOne(doc,{session:tx});const update=await bookings.updateOne({_id:b._id,paymentStatus:'unpaid',status:'completed'},{$set:{paymentStatus:'paid'},$push:{statusHistory:{status:'paid',changedAt:new Date()}}},{session:tx});if(update.modifiedCount!==1)throw new HttpError(409,'Payment state changed');
 return {...doc,_id:result.insertedId};
 })}finally{await tx.endSession()}
}
export async function verify(actor:Actor,sessionId:string){if(!/^cs_test_[A-Za-z0-9_]+$/.test(sessionId))throw new HttpError(400,'Invalid test session ID');const s=await configured().checkout.sessions.retrieve(sessionId);return finalize(s,actor.email)}
export async function webhook(raw:Buffer,signature:string|undefined){
 const api=configured();if(!env.STRIPE_WEBHOOK_SECRET)throw new HttpError(503,'Webhook not configured');if(!signature)throw new HttpError(400,'Missing signature');
 let event:Stripe.Event;try{event=api.webhooks.constructEvent(raw,signature,env.STRIPE_WEBHOOK_SECRET)}catch{throw new HttpError(400,'Invalid webhook signature')}
 if(event.type==='checkout.session.completed'||event.type==='checkout.session.async_payment_succeeded'){const s=event.data.object;if(s.payment_status==='paid')await finalize(s)}
 return {received:true};
}
export const mine=(actor:Actor)=>payments.find({customerEmail:actor.email}).sort({paidAt:-1}).toArray();
export const all=()=>payments.find().sort({paidAt:-1}).toArray();
