import {auth} from './config/auth.js';
import {client,connectDB,users,services,bookings} from './config/db.js';
import {env} from './config/env.js';
import {categories} from './models/domain.js';
const password=process.env.DEMO_PASSWORD;
try{
 if(!password||!/(?=.*[A-Z])(?=.*[a-z]).{8,}/.test(password))throw new Error('Set DEMO_PASSWORD to a strong demo-only password.');
 await connectDB();
 const seedUsers=[{name:'Demo Customer',email:'customer@fixmate.demo',role:'customer'},{name:'Demo Rafi',email:'technician@fixmate.demo',role:'technician'},{name:'Demo Nadia',email:'nadia@fixmate.demo',role:'technician'}] as const;
 for(const u of seedUsers){const existing=await users.findOne({email:u.email});if(existing){if(existing.demoSeed!==true||existing.role!==u.role)throw new Error('Seed email already exists and is not a matching demo account');continue}await auth.api.signUpEmail({body:{...u,password}});await users.updateOne({email:u.email},{$set:{demoSeed:true,area:'Dhaka, Bangladesh',bio:'Assignment demonstration account'}})}
 const titles=['Smartphone screen replacement','Laptop diagnostic service','AC deep cleaning','Refrigerator diagnostic','LED TV repair','Washing machine servicing','Electrical inspection','Phone battery replacement','Laptop keyboard repair','AC performance check','Fridge maintenance','TV display diagnostic'];
 for(let i=0;i<titles.length;i++){const category=categories[i<7?i:[0,1,2,3,4][i-7]];const technician=seedUsers[i%2+1];await services.updateOne({demoKey:'seed-service-'+i},{$setOnInsert:{title:titles[i],category,description:'Demo listing for repair assessment and servicing.',image:env.CLIENT_ORIGIN+'/service-'+categories.indexOf(category)+'.webp',basePrice:25+i*5,estimatedDuration:'2–3 hours',serviceMode:i%2?'Shop Drop-off':'Home Visit',serviceArea:'Dhaka, Bangladesh',technicianEmail:technician.email,technicianName:technician.name,approvalStatus:'approved',isAvailable:true,createdAt:new Date()}},{upsert:true})}
 for(const [i,status] of ['requested','accepted','in-progress','completed','rejected'].entries()){const s=await services.findOne({demoKey:'seed-service-'+i});if(!s)continue;await bookings.updateOne({demoKey:'seed-job-'+i},{$setOnInsert:{serviceId:String(s._id),serviceTitle:s.title,serviceImage:s.image,category:s.category,basePrice:s.basePrice,technicianName:s.technicianName,technicianEmail:s.technicianEmail,customerName:seedUsers[0].name,customerEmail:seedUsers[0].email,customerPhone:'+8801700000000',address:'Demo address, Dhaka',preferredDate:new Date(Date.now()+7*86400000).toISOString().slice(0,10),problemDescription:'Sample booking for assignment demonstration only.',status,finalAmount:s.basePrice,paymentStatus:'unpaid',active:['requested','accepted','in-progress'].includes(status),createdAt:new Date(),statusHistory:[{status,changedAt:new Date()}]},$set:{demoKey:'seed-job-'+i}},{upsert:true})}
 // Refresh only original seed asset URLs, preserving custom ImgBB uploads.
 for(const s of await services.find({demoKey:{$exists:true}}).toArray()){
  if(typeof s.image!=='string'||!/^https?:\/\/[^/]+\/service-[0-6]\.webp$/.test(s.image))continue;
  const image=env.CLIENT_ORIGIN+new URL(s.image).pathname;
  if(image!==s.image){await services.updateOne({_id:s._id,image:s.image},{$set:{image}});await bookings.updateMany({serviceId:String(s._id),serviceImage:s.image},{$set:{serviceImage:image}})}
 }
 console.log('Demo accounts and service/booking records seeded. No payments fabricated.');
}catch(e){console.error(e instanceof Error?e.message:'Seed failed');process.exitCode=1}finally{await client.close()}
