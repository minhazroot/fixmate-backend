import type {Request,Response,NextFunction} from 'express';
import {z,ZodError} from 'zod';
import {MongoServerError,ObjectId,type Document} from 'mongodb';
export class HttpError extends Error{constructor(public status:number,message:string){super(message)}}
export const parse=<T extends z.ZodTypeAny>(schema:T,data:unknown):z.infer<T>=>schema.parse(data);
export function id(value:unknown){if(typeof value!=='string'||!/^[0-9a-f]{24}$/i.test(value))throw new HttpError(400,'Invalid ID');return new ObjectId(value)}
export function emailId(value:string){return value.trim().toLowerCase()}
export const safeUser=(u:Document)=>({_id:String(u._id),id:String(u._id),name:u.name,email:u.email,image:u.image||'',phone:u.phone||'',area:u.area||'',bio:u.bio||'',role:u.role||'customer',plan:u.plan||'free',createdAt:u.createdAt});
export function notFound(_req:Request,res:Response){res.status(404).json({message:'Route not found'})}
export function errors(err:unknown,_req:Request,res:Response,_next:NextFunction){if(res.headersSent){_next(err);return}if(err&&typeof err==='object'&&'type' in err&&err.type==='entity.parse.failed'){res.status(400).json({message:'Malformed JSON request'});return}if(err&&typeof err==='object'&&'type' in err&&err.type==='entity.too.large'){res.status(413).json({message:'Request body is too large'});return}if(err instanceof HttpError){res.status(err.status).json({message:err.message});return}if(err instanceof ZodError){res.status(400).json({message:'Validation failed',errors:err.issues.map(i=>({field:i.path.join('.'),message:i.message}))});return}if(err instanceof MongoServerError&&err.code===11000){res.status(409).json({message:'A matching record already exists'});return}if(typeof err==='object'&&err&&'code' in err&&err.code==='LIMIT_FILE_SIZE'){res.status(413).json({message:'Image is too large'});return}console.error('Request failed:',err instanceof Error?err.name:'unknown');res.status(500).json({message:'Internal server error'})}
