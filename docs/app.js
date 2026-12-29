import {needs,match,parse} from './match.mjs'
const $=id=>document.getElementById(id)
const repo='zaidansr/repart', url='https://github.com/'+repo+'/issues'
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
 $('status').textContent=mode===2?'Examples only · These items cannot be claimed.':state|| (results.length?results.length+' listing(s) · Public replies on GitHub':mode?'No matching requests yet.':'No matching offers yet. Request parts or explore Examples.')
 if(!results.length&&mode===2)$('status').textContent='No examples match. Try Robot arm.'
 for(const r of results){
 const card=add($('cards'),'article','')
 add(card,'small',r.area)
 add(card,'h3',r.item)
 add(card,'p',r.details.slice(0,500))
 if(r.hits.length)add(card,'p','Mentions · '+r.hits.join(', '))
 if(r.maybe.length)add(card,'p','Possible salvage · '+r.maybe.join(', ')+' (unverified)')
 if(r.id)add(card,'a',r.wanted?'Offer help on GitHub ↗':'Request on GitHub ↗').href=url+'/'+r.id+'#new_comment_field'
 }
}
async function load(){
 try{
 const response=await fetch('https://api.github.com/repos/'+repo+'/issues?per_page=100&state=open')
 if(!response.ok)throw Error()
 rows=(await response.json()).map(parse).filter(Boolean)
 state=''
 }catch{state='Inventory unavailable. Use the Community board link below.'}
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
$('post').onsubmit=e=>{
 e.preventDefault()
 const params=new URLSearchParams({title:(wanted?'[Wanted] ':'[Offer] ')+$('item').value.trim(),body:'Area: '+$('area').value.trim()+'\n\n'+$('details').value.trim()})
 location.href=url+'/new?'+params
}
load()
window.addEventListener('pageshow',e=>{if(e.persisted)load()})
