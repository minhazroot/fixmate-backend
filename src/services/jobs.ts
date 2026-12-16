import {MongoServerError} from 'mongodb';
import {services,bookings} from '../config/db.js';
import {publicServiceFilter,canTransition,activeStatuses,type Actor,type Status} from '../models/domain.js';
import {HttpError,id,parse} from '../utils/http.js';
import {bookingBody,statusBody,reviewBody} from '../validators/schemas.js';
export async function create(actor:Actor,body:unknown){
 const data=parse(bookingBody,body);const s=await services.findOne({_id:id(data.serviceId),...publicServiceFilter});if(!s)throw new HttpError(404,'Service unavailable');
 const doc={...data,serviceTitle:s.title,serviceImage:s.image,category:s.category,basePrice:s.basePrice,technicianName:s.technicianName,technicianEmail:s.technicianEmail,customerName:actor.name,customerEmail:actor.email,status:'requested',finalAmount:s.basePrice,paymentStatus:'unpaid',active:true,createdAt:new Date(),statusHistory:[{status:'requested',changedAt:new Date()}]};
 try{const result=await bookings.insertOne(doc);return {...doc,_id:result.insertedId}}catch(e){if(e instanceof MongoServerError&&e.code===11000)throw new HttpError(409,"You already have an active request for this service");throw e}
}
export const mine=(actor:Actor)=>bookings.find({customerEmail:actor.email}).sort({createdAt:-1}).toArray();
export const technician=(actor:Actor)=>bookings.find({technicianEmail:actor.email}).sort({createdAt:-1}).toArray();
export const all=()=>bookings.find().sort({createdAt:-1}).toArray();
export async function cancel(actor:Actor,bookingId:string){const b=await bookings.findOneAndUpdate({_id:id(bookingId),customerEmail:actor.email,status:'requested'},{$set:{status:'cancelled',active:false},$push:{statusHistory:{status:'cancelled',changedAt:new Date()}}},{returnDocument:'after'});if(!b)throw new HttpError(409,'Only your requested booking can be cancelled');return b}
export async function change(actor:Actor,bookingId:string,body:unknown){
 const data=parse(statusBody,body);const existing=await bookings.findOne({_id:id(bookingId),technicianEmail:actor.email});if(!existing)throw new HttpError(404,'Owned booking not found');
 if(!canTransition(existing.status,data.status))throw new HttpError(409,'Invalid job status transition');
 const b=await bookings.findOneAndUpdate({_id:existing._id,technicianEmail:actor.email,status:existing.status,paymentStatus:'unpaid'},{$set:{status:data.status,active:activeStatuses.includes(data.status as typeof activeStatuses[number]),...(data.finalAmount!==undefined?{finalAmount:data.finalAmount}:{})},$push:{statusHistory:{status:data.status,changedAt:new Date()}}},{returnDocument:'after'});if(!b)throw new HttpError(409,'Booking status changed; refresh');return b;
}
export async function review(actor:Actor,bookingId:string,body:unknown){const data=parse(reviewBody,body);const b=await bookings.findOneAndUpdate({_id:id(bookingId),customerEmail:actor.email,status:'completed',paymentStatus:'paid',rating:{$exists:false}},{$set:{...data,reviewedAt:new Date()}},{returnDocument:'after'});if(!b)throw new HttpError(409,'Review allowed once after payment');return b}
