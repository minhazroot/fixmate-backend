import type {Request,Response,NextFunction} from 'express';
import jwt from 'jsonwebtoken';
import {fromNodeHeaders} from 'better-auth/node';
import {auth} from '../config/auth.js';
import {db,users} from '../config/db.js';
import {env} from '../config/env.js';
import {roles,type Actor,type Role} from '../models/domain.js';
import {id,HttpError,safeUser} from '../utils/http.js';
declare global {namespace Express{interface Request{actor?:Actor}}}
const issuer='fixmate-api',audience='fixmate-client';
export async function issueToken(req:Request,res:Response){
 const session=await auth.api.getSession({headers:fromNodeHeaders(req.headers)});
 if(!session)throw new HttpError(401,'Sign in first');
 const u=await users.findOne({_id:id(session.user.id)});if(!u||!roles.includes(u.role))throw new HttpError(401,'Account unavailable');
 const token=jwt.sign({sid:session.session.id},env.JWT_SECRET,{subject:session.user.id,issuer,audience,algorithm:'HS256',expiresIn:'15m'});
 res.set('Cache-Control','no-store').json({token,expiresIn:900,user:safeUser(u)});
}
export async function verifyToken(req:Request,_res:Response,next:NextFunction){
 const header=req.headers.authorization;if(!header?.startsWith('Bearer '))throw new HttpError(401,'Missing access token');
 let payload:jwt.JwtPayload;
 try{const result=jwt.verify(header.slice(7),env.JWT_SECRET,{issuer,audience,algorithms:['HS256']});if(typeof result==='string'||typeof result.sub!=='string'||typeof result.sid!=='string')throw Error();payload=result}catch{throw new HttpError(401,'Invalid or expired access token')}
 // Check the current session and current user role, not an untrusted JWT role claim.
 const session=await db.collection('session').findOne({_id:id(payload.sid),userId:id(payload.sub),expiresAt:{$gt:new Date()}});
 const u=session?await users.findOne({_id:id(payload.sub)}):null;
 if(!u||!roles.includes(u.role))throw new HttpError(401,'Session expired or account unavailable');
 req.actor={id:String(u._id),email:u.email,name:u.name,role:u.role};next();
}
export const requireRole=(role:Role)=>(req:Request,_res:Response,next:NextFunction)=>{if(req.actor?.role!==role)throw new HttpError(403,'Forbidden');next()};
export const verifyCustomer=requireRole('customer'),verifyTechnician=requireRole('technician'),verifyAdmin=requireRole('admin');
