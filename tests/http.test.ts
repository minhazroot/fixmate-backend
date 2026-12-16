import {test} from 'node:test';
import assert from 'node:assert/strict';
Object.assign(process.env,{MONGODB_URI:'mongodb://127.0.0.1:27017',MONGODB_DB:'fixmate_test',BETTER_AUTH_URL:'http://localhost:5000',BETTER_AUTH_SECRET:'test-only-auth-secret-not-for-production-123',JWT_SECRET:'test-only-jwt-secret-not-for-production-456',CLIENT_ORIGIN:'http://localhost:3000',STRIPE_SECRET_KEY:'',IMGBB_API_KEY:''});
test('HTTP routing, missing JWT, validation and no configured Stripe',async()=>{
 const {app}=await import('../src/app.js');const {client}=await import('../src/config/db.js');const server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r));const port=(server.address() as {port:number}).port;const url='http://127.0.0.1:'+port;
 try{
 assert.equal((await fetch(url+'/api/health')).status,200);
 assert.equal((await fetch(url+'/missing')).status,404);
 assert.equal((await fetch(url+'/api/bookings',{method:'POST',headers:{'Content-Type':'application/json'},body:'{bad'})).status,400);
 for(const path of ['/api/bookings/my','/api/admin/users','/api/services/my','/api/users/me'])assert.equal((await fetch(url+path)).status,401);
 assert.equal((await fetch(url+'/api/bookings/my',{headers:{Authorization:'Bearer invalid'}})).status,401);
 assert.equal((await fetch(url+'/api/services?category=bogus')).status,400);
 assert.equal((await fetch(url+'/api/payments/webhook',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).status,503);
 const response=await fetch(url+'/api/health',{headers:{Origin:'http://localhost:3000'}});assert.equal(response.headers.get('access-control-allow-origin'),'http://localhost:3000');
 }finally{await new Promise<void>(r=>server.close(()=>r()));await client.close()}
});
