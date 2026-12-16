import test from 'node:test';
import assert from 'node:assert/strict';
import Stripe from 'stripe';
Object.assign(process.env,{MONGODB_URI:'mongodb://127.0.0.1:27017',MONGODB_DB:'fixmate_test',BETTER_AUTH_URL:'http://localhost:5000',BETTER_AUTH_SECRET:'fixture-auth-secret-not-for-production-123',JWT_SECRET:'fixture-jwt-secret-not-for-production-456',CLIENT_ORIGIN:'http://localhost:3000',STRIPE_SECRET_KEY:'sk_test_fixture_not_real',STRIPE_WEBHOOK_SECRET:'whsec_fixture_not_real'});
test('webhook rejects missing and forged signature, accepts signed unrelated event',async()=>{
 const {webhook}=await import('../src/services/billing.js');
 const raw=JSON.stringify({id:'evt_fixture',type:'payment_intent.created',data:{object:{id:'pi_fixture'}}});
 const stripe=new Stripe('sk_test_fixture_not_real');const signature=stripe.webhooks.generateTestHeaderString({payload:raw,secret:'whsec_fixture_not_real'});
 await assert.rejects(()=>webhook(Buffer.from(raw),undefined),/Missing signature/);
 await assert.rejects(()=>webhook(Buffer.from(raw),'t=1,v1=invalid'),/Invalid webhook signature/);
 await assert.rejects(()=>webhook(Buffer.from(raw+' '),signature),/Invalid webhook signature/);
 assert.deepEqual(await webhook(Buffer.from(raw),signature),{received:true});
});
