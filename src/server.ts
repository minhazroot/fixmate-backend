import {app} from './app.js';
import {connectDB,client} from './config/db.js';
import {env} from './config/env.js';
try{
 await connectDB();const server=app.listen(env.PORT,()=>console.log('FixMate API listening on port '+env.PORT));
 let stopping=false;const stop=()=>{if(stopping)return;stopping=true;const timer=setTimeout(()=>{console.error('Graceful shutdown timed out');process.exit(1)},15000);timer.unref();server.close(()=>{void client.close().finally(()=>{clearTimeout(timer);process.exit(0)})})};process.on('SIGTERM',stop);process.on('SIGINT',stop);
}catch(e){console.error('Startup failed. Check your Atlas URI, credentials, network access and database permissions.',e instanceof Error?e.name:'');await client.close();process.exit(1)}
