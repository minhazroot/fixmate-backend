import {z} from 'zod';
import {categories,roles,statuses,moneyCents} from '../models/domain.js';
export function dhakaToday(now=new Date()){const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Dhaka',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);return ['year','month','day'].map(k=>parts.find(p=>p.type===k)?.value).join('-')}
const text=(min:number,max:number)=>z.string().trim().min(min).max(max);
const money=z.number().finite().positive().max(999999).refine(n=>{try{moneyCents(n);return true}catch{return false}},'Use at most two decimal places');
const phone=text(7,30).refine(s=>/^[+()\d\s-]+$/.test(s)&&s.replace(/\D/g,'').length>=7&&s.replace(/\D/g,'').length<=15,'Invalid phone');
const image=z.string().url().max(2048).refine(v=>new URL(v).protocol==='https:','HTTPS image required');
export const serviceBody=z.object({title:text(3,120),category:z.enum(categories),description:text(10,3000),image,basePrice:money,estimatedDuration:text(1,100),serviceMode:z.enum(['Home Visit','Shop Drop-off']),serviceArea:text(2,150)}).strict();
export const servicePatch=serviceBody.partial().refine(b=>Object.keys(b).length>0,'No changes supplied');
export const availability=z.object({isAvailable:z.boolean()}).strict();
export const approval=z.object({approvalStatus:z.enum(['approved','rejected'])}).strict();
export const rolePatch=z.object({role:z.enum(roles)}).strict();
export const profile=z.object({name:text(2,100).optional(),phone:phone.or(z.literal('')).optional(),area:text(0,150).optional(),bio:text(0,1000).optional(),image:image.or(z.literal('')).optional()}).strict().refine(v=>Object.keys(v).length>0,'No changes supplied');
export const bookingBody=z.object({serviceId:z.string().regex(/^[0-9a-f]{24}$/i),customerPhone:phone,address:text(5,500),preferredDate:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(s=>{const d=new Date(s+'T00:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===s&&s>=dhakaToday()},'Choose today or a future date'),problemDescription:text(20,3000)}).strict();
export const statusBody=z.object({status:z.enum(statuses),finalAmount:money.optional()}).strict().superRefine((b,ctx)=>{if(b.status==='completed'&&b.finalAmount===undefined)ctx.addIssue({code:'custom',path:['finalAmount'],message:'Final amount required'});if(b.status!=='completed'&&b.finalAmount!==undefined)ctx.addIssue({code:'custom',path:['finalAmount'],message:'Only completion can set final amount'})});
export const reviewBody=z.object({rating:z.number().int().min(1).max(5),review:text(3,500)}).strict();
export const listQuery=z.object({search:z.string().trim().max(100).optional(),category:z.enum(categories).optional(),serviceMode:z.enum(['Home Visit','Shop Drop-off']).optional(),sort:z.enum(['newest','price-low','price-high']).default('newest'),page:z.coerce.number().int().min(1).max(100000).default(1),limit:z.coerce.number().int().min(1).max(50).default(9)});
