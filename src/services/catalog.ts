import {services,users,bookings} from '../config/db.js';
import {publicServiceFilter,type Actor} from '../models/domain.js';
import {id,HttpError,parse,safeUser} from '../utils/http.js';
import {listQuery,serviceBody,servicePatch,availability,approval} from '../validators/schemas.js';
import type {Document} from 'mongodb';
function escapeRegex(s:string){return s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}
export async function browse(query:unknown){
 const q=parse(listQuery,query);const filter:Document={...publicServiceFilter};
 if(q.search){const pattern=escapeRegex(q.search);filter.$or=[{title:{$regex:pattern,$options:'i'}},{category:{$regex:pattern,$options:'i'}}]}
 if(q.category)filter.category=q.category;if(q.serviceMode)filter.serviceMode=q.serviceMode;
 const sort:Record<string,1|-1>=q.sort==='price-low'?{basePrice:1,_id:1}:q.sort==='price-high'?{basePrice:-1,_id:1}:{createdAt:-1,_id:-1};
 const [data,total]=await Promise.all([services.find(filter).sort(sort).skip((q.page-1)*q.limit).limit(q.limit).toArray(),services.countDocuments(filter)]);
 const ids=data.map(s=>String(s._id));
 const stats=ids.length?await bookings.aggregate<{_id:string;averageRating:number;reviewCount:number}>([{$match:{serviceId:{$in:ids},paymentStatus:'paid',rating:{$exists:true}}},{$group:{_id:'$serviceId',averageRating:{$avg:'$rating'},reviewCount:{$sum:1}}}]).toArray():[];
 const byId=new Map(stats.map(r=>[r._id,r]));
 return {data:data.map(s=>({...s,averageRating:byId.get(String(s._id))?.averageRating??null,reviewCount:byId.get(String(s._id))?.reviewCount??0})),total,page:q.page,limit:q.limit,totalPages:Math.ceil(total/q.limit)};
}
export async function detail(serviceId:string){
 const s=await services.findOne({_id:id(serviceId),...publicServiceFilter});if(!s)throw new HttpError(404,'Service not found');
 const [u,reviews]=await Promise.all([users.findOne({email:s.technicianEmail,role:'technician'}),bookings.find({serviceId:String(s._id),paymentStatus:'paid',rating:{$exists:true}},{projection:{_id:0,customerName:1,rating:1,review:1}}).toArray()]);
 return {...s,technician:u?{name:u.name,image:u.image,area:u.area,bio:u.bio}:null,reviews,averageRating:reviews.length?reviews.reduce((sum,r)=>sum+(r.rating||0),0)/reviews.length:null};
}
export async function create(actor:Actor,body:unknown){const data=parse(serviceBody,body);const doc={...data,technicianName:actor.name,technicianEmail:actor.email,approvalStatus:'pending',isAvailable:true,createdAt:new Date()};const result=await services.insertOne(doc);return {...doc,_id:result.insertedId}}
export const mine=(actor:Actor)=>services.find({technicianEmail:actor.email}).sort({createdAt:-1}).toArray();
export const all=()=>services.find().sort({approvalStatus:-1,createdAt:-1}).toArray();
export async function edit(actor:Actor,serviceId:string,body:unknown){const data=parse(servicePatch,body);const s=await services.findOneAndUpdate({_id:id(serviceId),technicianEmail:actor.email},{$set:{...data,approvalStatus:'pending',updatedAt:new Date()}},{returnDocument:'after'});if(!s)throw new HttpError(404,'Owned service not found');return s}
export async function toggle(actor:Actor,serviceId:string,body:unknown){const data=parse(availability,body);const s=await services.findOneAndUpdate({_id:id(serviceId),technicianEmail:actor.email},{$set:data},{returnDocument:'after'});if(!s)throw new HttpError(404,'Owned service not found');return s}
export async function remove(actor:Actor,serviceId:string){const r=await services.deleteOne({_id:id(serviceId),technicianEmail:actor.email});if(!r.deletedCount)throw new HttpError(404,'Owned service not found');return {message:'Service deleted'}}
export async function moderate(serviceId:string,body:unknown){const data=parse(approval,body);const s=await services.findOneAndUpdate({_id:id(serviceId)},{$set:data},{returnDocument:'after'});if(!s)throw new HttpError(404,'Service not found');return s}
