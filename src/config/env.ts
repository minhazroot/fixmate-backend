import 'dotenv/config';
import {z} from 'zod';
const schema=z.object({
 PORT:z.coerce.number().int().min(1).max(65535).default(5000),
 TRUST_PROXY_HOPS:z.coerce.number().int().min(0).max(5).default(0),
 MONGODB_URI:z.string().min(1),MONGODB_DB:z.string().regex(/^[a-zA-Z0-9_-]+$/).default('fixmate'),
 BETTER_AUTH_URL:z.string().url(),BETTER_AUTH_SECRET:z.string().min(32),JWT_SECRET:z.string().min(32),
 CLIENT_ORIGIN:z.string().url(),IMGBB_API_KEY:z.string().optional(),
 STRIPE_SECRET_KEY:z.string().optional(),STRIPE_WEBHOOK_SECRET:z.string().optional(),
 ADMIN_EMAIL:z.string().email().optional().or(z.literal('')),ADMIN_PASSWORD:z.string().optional()
});
const parsed=schema.safeParse(process.env);
if(!parsed.success){console.error('Missing or invalid environment variables:',parsed.error.issues.map(i=>i.path.join('.')).join(', '));throw new Error('Invalid server configuration. See .env.example.')}
export const env=parsed.data;
for(const key of ['CLIENT_ORIGIN','BETTER_AUTH_URL'] as const){
 const u=new URL(env[key]);if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.pathname!=='/'||u.search||u.hash)throw new Error(key+' must be an HTTP(S) origin without a path');
 env[key]=u.origin;
}
if(env.STRIPE_WEBHOOK_SECRET&&!env.STRIPE_WEBHOOK_SECRET.startsWith('whsec_'))throw new Error('Invalid Stripe webhook signing secret.');
if(env.JWT_SECRET===env.BETTER_AUTH_SECRET)throw new Error('Use two distinct authentication secrets.');
if(env.STRIPE_SECRET_KEY && !/^sk_test_/.test(env.STRIPE_SECRET_KEY))throw new Error('Only Stripe test keys are accepted.');
