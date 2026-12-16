import {connectDB,client,users} from './config/db.js';
import {auth} from './config/auth.js';
import {env} from './config/env.js';
try{
 if(!env.ADMIN_EMAIL||!env.ADMIN_PASSWORD||!/(?=.*[A-Z])(?=.*[a-z]).{8,}/.test(env.ADMIN_PASSWORD))throw new Error('Set ADMIN_EMAIL and a strong ADMIN_PASSWORD in .env');
 await connectDB();const email=env.ADMIN_EMAIL.trim().toLowerCase();const existing=await users.findOne({email});if(existing){if(existing.role==='admin')console.log('Admin already exists; password unchanged.');else throw new Error('Email already belongs to a non-admin account; choose a dedicated unused admin email.')}else{await auth.api.signUpEmail({body:{email,password:env.ADMIN_PASSWORD,name:'FixMate Admin'}});const r=await users.updateOne({email},{$set:{role:'admin'}});if(r.modifiedCount!==1)throw new Error('Admin creation failed');console.log('Admin created. Sign in with your configured email and password.')}
}catch(e){console.error(e instanceof Error?e.message:'Admin seed failed');process.exitCode=1}finally{await client.close()}
