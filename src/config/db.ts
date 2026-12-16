import {MongoClient,ObjectId,type Document} from 'mongodb';
import {env} from './env.js';
import type {BookingDoc} from '../models/domain.js';
export const client=new MongoClient(env.MONGODB_URI,{serverSelectionTimeoutMS:10000});
export const db=client.db(env.MONGODB_DB);
export const users=db.collection<Document>('users'),services=db.collection<Document>('services'),bookings=db.collection<BookingDoc>('bookings'),payments=db.collection<Document>('payments');
export const objectId=(value:string)=>new ObjectId(value);
export async function connectDB(){
 await client.connect();await db.command({ping:1});
 await Promise.all([
 users.createIndex({email:1},{unique:true}),
 db.collection('session').createIndex({token:1},{unique:true}),
 services.createIndex({approvalStatus:1,isAvailable:1,category:1,createdAt:-1}),
 services.createIndex({technicianEmail:1}),
 services.createIndex({approvalStatus:1,isAvailable:1,basePrice:1,_id:1}),
 services.createIndex({approvalStatus:1,isAvailable:1,createdAt:-1,_id:-1}),
 bookings.createIndex({customerEmail:1,serviceId:1},{unique:true,partialFilterExpression:{active:true}}),
 bookings.createIndex({technicianEmail:1,status:1}),bookings.createIndex({customerEmail:1,createdAt:-1}),
 bookings.createIndex({serviceId:1,paymentStatus:1,rating:1}),
 payments.createIndex({customerEmail:1,paidAt:-1}),
 payments.createIndex({paidAt:-1}),
 payments.createIndex({bookingId:1},{unique:true}),payments.createIndex({stripeSessionId:1},{unique:true}),
 payments.createIndex({transactionId:1},{unique:true})
 ]);
}
