import assert from 'node:assert/strict'
const api='http://127.0.0.1:8787/'
const headers={Origin:'http://localhost:8000','Content-Type':'application/json'}
const write=data=>fetch(api,{method:'POST',headers,body:JSON.stringify(data)})
const list=async()=> (await fetch(api,{headers})).json()
for(const wanted of [false,true]){
 const data={action:'post',wanted,item:'Servo',area:'Campus',details:'1 unit'}
 assert.equal((await write({...data,item:' '})).status,400)
 const {id,secret}=await (await write(data)).json()
 assert.ok(secret)
 try{
  assert.equal((await write({action:'close',id,secret:'wrong'})).status,403)
  for(const token of [undefined,secret]){
   assert.ok((await write({action:'reply',id,text:'Hello',secret:token})).ok)
  }
  const row=(await list()).find(r=>r.id===id)
  assert.equal(row.secret,undefined)
  assert.deepEqual(row.replies.map(r=>r.author),[false,true])
 }finally{
  assert.ok((await write({action:'close',id,secret})).ok)
 }
 assert.ok(!(await list()).some(r=>r.id===id))
}
console.log('Guest offers, requests, replies and ownership passed')
