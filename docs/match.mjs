const builds=[
 [/robot|rover|arm\b/i,['motor','controller','driver','power supply']],
 [/weather|greenhouse/i,['controller','sensor','display']],
 [/cnc|plotter|3d print/i,['stepper','driver','rail','controller']],
 [/server|nas\b/i,['computer','storage','memory']],
 [/drone/i,['motor','controller','propeller']]
]
const aliases={motor:/motor|servo|stepper/i,controller:/arduino|esp32|pico|microcontroller|controller/i,sensor:/sensor|dht22|bme280/i,display:/display|lcd|oled/i,computer:/laptop|desktop|raspberry pi/i,storage:/ssd|hdd/i,memory:/ram\b/i}
export function needs(q){
 return builds.find(([re])=>re.test(q))?.[1] || q.toLowerCase().split(/[ ,]+/).filter(Boolean)
}
export function match(row,q){
 const source=row.item+' '+row.details
 const possible=/printer|scanner/i.test(row.item)?['motor','stepper','rail']:[]
 const hits=[], maybe=[]
 for(const part of needs(q)){
 if(source.toLowerCase().includes(part)||aliases[part]?.test(source)) hits.push(part)
 else if(possible.includes(part)) maybe.push(part)
 }
 return {hits,maybe,score:hits.length*3+maybe.length}
}
export function parse(issue){
 const m=issue.title.match(/^\[(Offer|Wanted)\] (.+)$/)
 const b=issue.body?.replaceAll('\r','').match(/^Area: (.+)\n\n([\s\S]+)/)
 if(!issue.pull_request&&m&&b)return {wanted:m[1]==='Wanted',item:m[2],area:b[1],details:b[2],id:issue.number}
}
