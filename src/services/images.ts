import {env} from '../config/env.js';
import {HttpError} from '../utils/http.js';
export async function upload(file:Express.Multer.File|undefined){
 if(!env.IMGBB_API_KEY)throw new HttpError(503,'ImgBB not configured');if(!file)throw new HttpError(400,'Image file required');
 const b=file.buffer;const jpeg=b.length>3&&b[0]===255&&b[1]===216&&b[2]===255;const png=b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));const webp=b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP';if(!jpeg&&!png&&!webp)throw new HttpError(400,'JPEG, PNG or WebP required');
 const body=new FormData();body.set('key',env.IMGBB_API_KEY);body.set('image',b.toString('base64'));try{const res=await fetch('https://api.imgbb.com/1/upload',{method:'POST',body,signal:AbortSignal.timeout(30000)});const result=await res.json() as {success?:boolean;data?:{url?:string}};if(!res.ok||!result.success||!result.data?.url||new URL(result.data.url).protocol!=='https:')throw new Error('Rejected image response');return {url:result.data.url}}catch{throw new HttpError(502,'Image host could not complete the upload. Please retry.')}
}
