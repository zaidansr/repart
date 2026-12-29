import {needs,match} from './match.mjs'
const $=id=>document.getElementById(id)
const api=location.hostname==='localhost'?'http://127.0.0.1:8787':'https://repart-board.osmo-acks.workers.dev'
async function write(data){
 const response=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
 if(!response.ok)throw Error(response.status===429?'Too many posts. Wait a minute.':'Could not save. Check the fields or refresh and retry.')
 return response.json()
}
const samples=[
 {item:'Inkjet printer',area:'Campus lab',details:'Paper feed jammed. Internal parts untested.'},
 {item:'Arduino Uno and motor driver',area:'Robotics club',details:'One working board and a spare driver.'},
 {item:'ESP32 weather kit',area:'Maker club',details:'Includes a BME280 sensor and OLED display.'}
]
let rows=[],mode=0,query='',state='Checking inventory…',wanted=false
function add(parent,tag,content){
 const el=document.createElement(tag)
 el.textContent=content
 parent.append(el)
 return el
}
function render(){
 $('cards').replaceChildren()
 $('plan').hidden=!query
 $('plan').textContent='Look for · '+needs(query).join(' + ')+' — Verify model, condition and compatibility with the donor.'
 const list=mode===2?samples:rows.filter(r=>r.wanted===Boolean(mode))
 const results=list.map(r=>({...r,...match(r,query)})).filter(r=>!query||r.score).sort((a,b)=>b.score-a.score)
 $('status').textContent=mode===2?'Examples only · These items cannot be claimed.':state|| (results.length?results.length+' listing(s) · Public replies':mode?'No matching requests yet.':'No matching offers yet. Request parts or explore Examples.')
 if(!results.length&&mode===2)$('status').textContent='No examples match. Try Robot arm.'
 for(const r of results){
 const card=add($('cards'),'article','')
 add(card,'small',r.area)
 add(card,'h3',r.item)
 add(card,'p',r.details.slice(0,500))
 if(r.hits.length)add(card,'p','Mentions · '+r.hits.join(', '))
 if(r.maybe.length)add(card,'p','Possible salvage · '+r.maybe.join(', ')+' (unverified)')
 if(!r.id)continue
 const secret=localStorage.getItem('owner-'+r.id)
 for(const reply of r.replies)add(card,'p',(reply.author?'Poster':'Guest')+' ? '+reply.text)
 const form=add(card,'form','')
 const input=add(form,'input','')
 input.placeholder='Public reply ? No contact details'
 input.required=true
 input.maxLength=300
 const send=add(form,'button','Reply')
 form.onsubmit=async e=>{
  e.preventDefault()
  send.disabled=true
  try{await write({action:'reply',id:r.id,text:input.value,secret});await load()}
  catch(error){alert(error.message);send.disabled=false}
 }
 if(secret)add(card,'button','Close listing').onclick=async()=>{
  if(!confirm('Remove this listing and its replies?'))return
  try{await write({action:'close',id:r.id,secret});localStorage.removeItem('owner-'+r.id);await load()}
  catch(error){alert(error.message)}
 }
 }
}
async function load(){
 try{
 const response=await fetch(api)
 if(!response.ok)throw Error()
 rows=await response.json()
 state=''
 }catch{state='Inventory unavailable. Please refresh to retry.'}
 render()
}
document.querySelectorAll('nav button').forEach((button,i)=>button.onclick=()=>{
 document.querySelector('[aria-pressed=true]').setAttribute('aria-pressed','false')
 button.setAttribute('aria-pressed','true')
 mode=i
 render()
})
$('search').onsubmit=e=>{
 e.preventDefault()
 query=$('q').value.trim()
 render()
 $('plan').parentElement.querySelector('.bar').scrollIntoView({block:'center'})
}
$('q').oninput=()=>{if(!$('q').value){query='';render()}}
for(const button of $('chips').querySelectorAll('button'))button.onclick=()=>{
 $('q').value=button.textContent
 $('search').requestSubmit()
}
for(const id of ['give','ask','how'])$(id).onclick=()=>{
 wanted=id==='ask'
 $('guide').hidden=id!=='how'
 $('post').hidden=id==='how'
 $('title').textContent=$(id).textContent.replace('+ ','')
 $('post').reset()
 if(wanted)$('item').value=query
 $('modal').showModal()
}
$('close').onclick=()=>$('modal').close()
$('post').onsubmit=async e=>{
 e.preventDefault()
 const button=e.submitter
 button.disabled=true
 try{
  localStorage.setItem('storage-check','1')
  const row=await write({action:'post',wanted,item:$('item').value,area:$('area').value,details:$('details').value})
  localStorage.setItem('owner-'+row.id,row.secret)
  $('modal').close()
  query=$('q').value=''
  document.querySelectorAll('nav button')[Number(wanted)].click()
  await load()
  $('status').scrollIntoView({block:'center'})
 }catch(error){alert(error.message)}
 finally{button.disabled=false}
}
load()
window.addEventListener('pageshow',e=>{if(e.persisted)load()})
