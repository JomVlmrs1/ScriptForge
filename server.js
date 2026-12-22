"use strict";
const http = require("node:http");
const { generate, validateGenerated } = require("./engine");
const PORT = Number(process.env.PORT || 3000);
function normalizeOrigin(value) { try { return new URL(value.trim()).origin; } catch { return ""; } }
const allowedOrigins = new Set(["https://jomvlmrs1.github.io", ...(process.env.ALLOWED_ORIGINS || "").split(",").map(normalizeOrigin)].filter(Boolean));
const limits = new Map();
function reply(res,status,data,origin) {
  const headers={"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","Vary":"Origin","X-Content-Type-Options":"nosniff"};
  if(origin && allowedOrigins.has(origin)) headers["Access-Control-Allow-Origin"]=origin;
  res.writeHead(status,headers); res.end(JSON.stringify(data));
}
function readBody(req) {
  return new Promise((resolve,reject)=>{
    let raw="";
    req.on("data",chunk=>{raw+=chunk;if(raw.length>12000){reject(new Error("Request too large."));req.destroy();}});
    req.on("end",()=>{try{resolve(JSON.parse(raw||"{}"));}catch{reject(new Error("Invalid JSON."));}});
    req.on("error",reject);
  });
}
http.createServer(async(req,res)=>{
  const requestOrigin=req.headers.origin||"", origin=requestOrigin?normalizeOrigin(requestOrigin):"";
  if(requestOrigin && !allowedOrigins.has(origin)) return reply(res,403,{error:"This website origin is not allowed by the ScriptForge API."},"");
  if(req.method==="OPTIONS"){
    if(requestOrigin&&!origin)return reply(res,403,{error:"Invalid request origin."},"");
    res.writeHead(204,{...(origin?{"Access-Control-Allow-Origin":origin}:{}),"Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type","Access-Control-Max-Age":"86400","Vary":"Origin"});return res.end();
  }
  const path=new URL(req.url,"http://localhost").pathname;
  if(req.method==="GET"&&path==="/health") return reply(res,200,{status:"ok",service:"bedrock-scriptforge-native-engine",engine:"scriptforge-native",externalProvider:false,supportedFeatures:["player join","block break/place/interact","item use and rewards","repeating timers","teleport","weather","time","scoreboard","entity damage/spawn","custom script events"]},origin);
  if(req.method!=="POST"||path!=="/api/generate")return reply(res,404,{error:"Route not found. Use GET /health or POST /api/generate."},origin);
  const ip=(req.headers["x-forwarded-for"]||req.socket.remoteAddress||"unknown").split(",")[0].trim(),now=Date.now(),previous=limits.get(ip);
  if(!previous||now-previous.time>60000)limits.set(ip,{time:now,count:1});else previous.count++;
  if(limits.get(ip).count>20)return reply(res,429,{error:"Too many requests. Wait one minute and try again."},origin);
  let input;try{input=await readBody(req);}catch(error){return reply(res,400,{error:error.message},origin);}
  const description=typeof input.description==="string"?input.description.trim():"",version=typeof input.apiVersion==="string"?input.apiVersion:"";
  if(!description||description.length>6000)return reply(res,400,{error:"Enter a description up to 6,000 characters."},origin);
  if(!/^2\.\d+\.\d+$/.test(version))return reply(res,400,{error:"Select a stable Script API 2.x version."},origin);
  try{
    const result=validateGenerated(generate(description,version));
    return reply(res,200,{code:result.code,apiVersion:result.apiVersion,engine:"scriptforge-native",feature:result.feature,supported:result.supported},origin);
  }catch(error){return reply(res,400,{error:error.message||"Native generation failed."},origin);}
}).listen(PORT,"0.0.0.0",()=>{console.log("ScriptForge Native Engine listening on "+PORT);console.log("External AI provider: disabled");console.log("CORS origins enabled: "+[...allowedOrigins].join(", "));});
