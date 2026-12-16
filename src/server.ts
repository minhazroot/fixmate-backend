import {app} from './app.js';
import {connectDB,client} from './config/db.js';
import {env} from './config/env.js';
try{
 await connectDB();const server=app.listen(env.PORT,()=>console.log('FixMate API listening on port '+env.PORT));
 const stop=()=>server.close(()=>{void client.close().finally(()=>process.exit(0))});process.on('SIGTERM',stop);process.on('SIGINT',stop);
}catch(e){console.error('Startup failed. Check your Atlas URI, credentials, network access and database permissions.',e instanceof Error?e.name:'');await client.close();process.exit(1)}
