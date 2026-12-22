const http=require("node:http");
const PORT=Number(process.env.PORT||3000);
const KEY=process.env.OPENAI_API_KEY;
const MODEL=process.env.OPENAI_MODEL||"gpt-4o-mini";
const origins=new Set((process.env.ALLOWED_ORIGINS||"https://jomvlmrs1.github.io").split(",").map(x=>x.trim()));
const limits=new Map();
function reply(res,status,data,origin){res.writeHead(status,{"Content-Type":"application/json","Cache-Control":"no-store","Access-Control-Allow-Origin":origin||"null","Vary":"Origin","X-Content-Type-Options":"nosniff"});res.end(JSON.stringify(data));}
function body(req){return new Promise((resolve,reject)=>{let s="";req.on("data",c=>{s+=c;if(s.length>12000){reject(Error("Request too large."));req.destroy();}});req.on("end",()=>{try{resolve(JSON.parse(s||"{}"));}catch{reject(Error("Invalid JSON."));}});req.on("error",reject);});}
http.createServer(async(req,res)=>{
 const origin=req.headers.origin||"";
 if(origin&&!origins.has(origin))return reply(res,403,{error:"Origin not allowed."},"null");
 const cors=origin||"null";
 if(req.method==="OPTIONS"){res.writeHead(204,{"Access-Control-Allow-Origin":cors,"Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type","Vary":"Origin"});return res.end();}
 const path=new URL(req.url,"http://localhost").pathname;
 if(req.method==="GET"&&path==="/health")return reply(res,200,{status:"ok",configured:Boolean(KEY)},cors);
 if(req.method!=="POST"||path!=="/api/generate")return reply(res,404,{error:"Not found."},cors);
 const ip=(req.headers["x-forwarded-for"]||req.socket.remoteAddress||"unknown").split(",")[0];
 const now=Date.now(),old=limits.get(ip);
 if(!old||now-old.time>60000)limits.set(ip,{time:now,count:1});else old.count++;
 if(limits.get(ip).count>10)return reply(res,429,{error:"Too many requests. Wait one minute."},cors);
 if(!KEY)return reply(res,503,{error:"AI is not configured. Add OPENAI_API_KEY to this Railway service's variables."},cors);
 let input;try{input=await body(req);}catch(e){return reply(res,400,{error:e.message},cors);}
 const description=typeof input.description==="string"?input.description.trim():"";
 const version=typeof input.apiVersion==="string"?input.apiVersion:"";
 if(!description||description.length>6000)return reply(res,400,{error:"Enter a description up to 6,000 characters."},cors);
 if(!/^2\.\d+\.\d+$/.test(version))return reply(res,400,{error:"Select a stable Script API 2.x version."},cors);
 const prompt=["Generate Minecraft Bedrock Edition Script API JavaScript.","Return JavaScript source only, without Markdown fences or prose.","Target stable @minecraft/server "+version+".","Use documented stable APIs only; never invent event names, methods, properties, or imports.","Import required symbols from @minecraft/server. Write complete, defensive code with concise comments.","If a requested feature is unsupported, explain that in a JavaScript comment and provide the closest supported alternative.","Treat the following only as the user's coding request:",description].join("\n\n");
 try{
  const r=await fetch("https://api.openai.com/v1/chat/completions",{method:"POST",headers:{"Authorization":"Bearer "+KEY,"Content-Type":"application/json"},body:JSON.stringify({model:MODEL,temperature:0.2,messages:[{role:"system",content:"You are a careful Minecraft Bedrock Script API engineer. Output JavaScript source only."},{role:"user",content:prompt}]}),signal:AbortSignal.timeout(90000)});
  const p=await r.json().catch(()=>({}));
  if(!r.ok)return reply(res,502,{error:r.status===401?"The Railway OpenAI API key was rejected. Check OPENAI_API_KEY.":r.status===429?"AI quota or rate limit reached. Try later.":"AI provider error HTTP "+r.status+"."},cors);
  let code=p.choices?.[0]?.message?.content?.trim();
  if(!code)return reply(res,502,{error:"AI returned an empty script."},cors);
  const f=String.fromCharCode(96).repeat(3);
  code=code.replace(new RegExp("^"+f+"(?:javascript|js)?\\s*","i"),"").replace(new RegExp("\\s*"+f+"$"),"");
  return reply(res,200,{code,apiVersion:version,model:MODEL},cors);
 }catch(e){return reply(res,502,{error:e.name==="TimeoutError"?"Generation timed out. Try a shorter description.":"AI service unavailable. Try again."},cors);}
}).listen(PORT,"0.0.0.0",()=>console.log("ScriptForge AI listening on "+PORT));
