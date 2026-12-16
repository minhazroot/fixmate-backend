import {betterAuth} from 'better-auth';
import {APIError,createAuthMiddleware} from 'better-auth/api';
import {mongodbAdapter} from 'better-auth/adapters/mongodb';
import {db,client} from './db.js';
import {env} from './env.js';
export const auth=betterAuth({
 database:mongodbAdapter(db,{client}),
 baseURL:env.BETTER_AUTH_URL,basePath:'/api/auth',secret:env.BETTER_AUTH_SECRET,
 trustedOrigins:[env.CLIENT_ORIGIN],
 hooks:{before:createAuthMiddleware(async(ctx)=>{if(ctx.path==='/sign-up/email'){const p=ctx.body?.password;if(typeof p!=='string'||!/(?=.*[A-Z])(?=.*[a-z]).{6,}/.test(p))throw new APIError('BAD_REQUEST',{message:'Password requires at least six characters, uppercase and lowercase'});}})},
 emailAndPassword:{enabled:true,minPasswordLength:6,maxPasswordLength:128},
 user:{modelName:'users',additionalFields:{
 role:{type:'string',required:false,defaultValue:'customer',input:true},
 phone:{type:'string',required:false,defaultValue:'',input:false},
 area:{type:'string',required:false,defaultValue:'',input:false},
 bio:{type:'string',required:false,defaultValue:'',input:false},
 plan:{type:'string',required:false,defaultValue:'free',input:false}
 }},
 databaseHooks:{user:{create:{before:async(user)=>({data:{...user,role:user.role==='technician'?'technician':'customer',plan:'free'}})},update:{before:async(user)=>{const {role:_role,plan:_plan,...allowed}=user;return {data:allowed}}}}}
});
