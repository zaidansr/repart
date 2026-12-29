import {DurableObject} from 'cloudflare:workers'
export default {
 async fetch(req,env){
  const origin=req.headers.get('Origin')
  if(!['https://zaidansr.github.io','http://localhost:8000'].includes(origin))return new Response(null,{status:403})
  const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, GET','Access-Control-Allow-Headers':'Content-Type','Cache-Control':'no-store'}
  const send=(data,status=200)=>Response.json(data,{headers,status})
  if(req.method==='OPTIONS')return send({})
  const board=env.BOARD.getByName('public')
  if(req.method==='GET')return send(await board.list())
  if(req.method!=='POST'||req.headers.get('Content-Type')!=='application/json'||Number(req.headers.get('Content-Length')??Infinity)>4096)return send({},400)
  let data
  try{data=await req.json()}catch{return send({},400)}
  const key=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(req.headers.get('CF-Connecting-IP')||'local'))
  const result=await board.write(data,new Uint8Array(key).join('-'))
  return send(result,result.status||200)
 }
}
export class Board extends DurableObject{
 constructor(ctx,env){
  super(ctx,env)
  this.sql=ctx.storage.sql
  this.sql.exec('CREATE TABLE IF NOT EXISTS posts(id TEXT PRIMARY KEY, secret TEXT, created INTEGER, content TEXT)')
  this.sql.exec('CREATE TABLE IF NOT EXISTS limits(k TEXT PRIMARY KEY, n INTEGER, expires INTEGER)')
 }
 list(){
  return this.sql.exec('SELECT content FROM posts WHERE created>? ORDER BY created DESC LIMIT 100',Date.now()-30*86400000).toArray().map(row=>JSON.parse(row.content))
 }
 write(data,key){
  const now=Date.now(), sql=this.sql
  sql.exec('DELETE FROM limits WHERE expires<=?',now)
  sql.exec('DELETE FROM posts WHERE created<?',now-30*86400000)
  if(!data||typeof data!=='object')return {status:400}
  const {action,id,secret}=data
  const valid=(s,n)=>typeof s==='string'&&s.trim()&&s.length<=n
  if(action==='close'){
   const deleted=sql.exec('DELETE FROM posts WHERE id=? AND secret=?',String(id),String(secret))
   return {status:deleted.rowsWritten?200:403}
  }
  if(sql.exec('INSERT INTO limits VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET n=n+1 RETURNING n',key,now+60000).one().n>10)return {status:429}
  if(action==='post'){
   const {wanted,item,area,details}=data
   if(typeof wanted!=='boolean'||!valid(item,75)||!valid(area,50)||!valid(details,450))return {status:400}
   const row={id:crypto.randomUUID(),wanted,item,area,details,replies:[]}
   const token=crypto.randomUUID()
   sql.exec('INSERT INTO posts VALUES(?,?,?,?)',row.id,token,now,JSON.stringify(row))
   return {id:row.id,secret:token}
  }
  if(action!=='reply'||!valid(data.text,300))return {status:400}
  const post=sql.exec('SELECT * FROM posts WHERE id=?',String(id)).toArray()[0]
  if(!post)return {status:404}
  const row=JSON.parse(post.content)
  if(row.replies.length>=30)return {status:409}
  row.replies.push({text:data.text,author:secret===post.secret})
  sql.exec('UPDATE posts SET content=? WHERE id=?',JSON.stringify(row),id)
  return {}
 }
}

