const $=s=>document.querySelector(s)
const num=n=>n==null?'—':n.toLocaleString('en-US')
const pct=n=>n==null?'—':n.toFixed(2)+'%'
const change=n=>n==null?'—':(Math.abs(n)<0.005?'0.00':(n>0?'↑ +':'↓ ')+n.toFixed(2))+' pp'
const day=d=>'Oct '+Number(d.slice(-2))
let data,version=0
async function load(){
  const request=++version
  $('#results').hidden=true
  $('#message').textContent='Loading…'
  const q=new URLSearchParams()
  for(const id of ['service','from','to']) if($('#'+id).value) q.set(id,$('#'+id).value)
  try{
    const response=await fetch('/api/dashboard?'+q)
    if(!response.ok) throw Error(response.status===400?'Choose a valid date range within October 1–30.':'Unable to load data. Try Reset.')
    const result=await response.json()
    if(request!==version)return
    if(!data) for(const name of result.services) $('#service').add(new Option(name,name))
    data=result
    for(const id of ['from','to']){
      const input=$('#'+id)
      input.min=data.dates[0]
      input.max=data.dates.at(-1)
      input.value ||= id==='from'?input.min:input.max
    }
    $('#message').textContent=data.total.count?'':'No reports for this selection. Try another date or service.'
    if(!data.total.count)return
    $('#results').hidden=false
    render()
  }catch(e){if(request===version)$('#message').textContent=e.message}
}
function render(){
  const {table,total:t,trend}=data
  const expected=trend.length*table.length
  $('#cards').innerHTML=[
    ['Requests',num(t.requests),t.count+' / '+expected+' service days reported'],
    ['Error rate',pct(t.rate),'Total errors ÷ total requests'],
    ['Errors',num(t.errors),num(Math.round(t.errors/trend.length))+' per selected day']
  ].map(([label,value,note])=>'<article>'+label+'<strong>'+value+'</strong>'+note+'</article>').join('')
  const top=table[0]
  const alert=top.delta>=0.5
  $('#focus').classList.toggle('alert',alert)
  $('#focus').innerHTML='<small>'+(alert?'●  INVESTIGATE FIRST':'WEEKLY CHECK')+'</small>'+
    (alert?'<h2>'+top.name+'</h2><strong>'+change(top.delta)+'</strong><p>Error rate rose from '+pct(top.prior.rate)+' to '+pct(top.recent.rate)+' in the final week. Check error logs and recent releases.</p><button id="inspect">'+(table.length===1?'View all services':'Inspect service')+' →</button>':
    '<h2>'+(top.delta==null?'More data needed':'No large increases')+'</h2><p>We flag increases of at least 0.50 percentage points. Each service needs 14 consecutive daily reports ending on the selected date.</p>')
  if(alert)$('#inspect').onclick=()=>select(table.length===1?'':top.name)
  plot()
  breakdown()
}
function select(name){$('#service').value=name;$('#search').value='';load()}

const fields=['name','requests','errors','rate','delta','peak','cost']
const headers=[...document.querySelectorAll('th')]
let sortIndex=4, direction=-1
headers.forEach((th,index)=>{
  const button=document.createElement('button')
  button.textContent=th.textContent.replace(' ↓','')
  th.replaceChildren(button)
  button.onclick=()=>{
    direction=sortIndex===index?-direction:index===0?1:-1
    sortIndex=index
    breakdown()
  }
})
function breakdown(){
  headers.forEach((th,i)=>th.setAttribute('aria-sort',i!==sortIndex?'none':direction===1?'ascending':'descending'))
  const key=fields[sortIndex]

  const rows=data.table.filter(r=>r.name.includes($('#search').value.trim().toLowerCase()))
  rows.sort((a,b)=>{
    if(a[key]==null||b[key]==null)return Number(a[key]==null)-Number(b[key]==null)
    return direction*(key==='name'?a.name.localeCompare(b.name):a[key]-b[key])
  })
  $('tbody').innerHTML=rows.map(r=>'<tr><td><button>'+r.name+'</button></td><td>'+num(r.requests)+'</td><td>'+num(r.errors)+'</td><td>'+pct(r.rate)+'</td><td class="'+(r.delta>=0.5?'warn':r.delta<=-0.005?'better':'')+'">'+change(r.delta)+'</td><td>'+(r.peak==null?'—':num(r.peak)+' ms')+'</td><td>'+(r.cost==null?'—':r.cost.toLocaleString('en-US',{style:'currency',currency:'USD'})+(r.priced<r.count?'*':''))+'</td></tr>').join('')||'<tr><td colspan="7">No matching services</td></tr>'
  document.querySelectorAll('td button').forEach(b=>b.onclick=()=>select(b.textContent))
}
function plot(){
  const points=data.trend,key=$('#metric').value
  const fmt=key==='rate'?pct:num
  const max=Math.max(...points.map(p=>p[key]||0))||1
  const axis=n=>key==='rate'?pct(n):num(Math.round(n))
  const ticks=[1,.75,.5,.25,0].map((v,i)=>'<span style="top:'+i*25+'%">'+axis(v*max)+'</span>').join('')
  const stride=Math.max(1,Math.ceil(points.length/4))
  const labels=points.map((p,i)=>i%stride===0||i===points.length-1?
    (i!==points.length-1&&points.length-1-i<stride/2?'':'<span style="left:'+100*(i+.5)/points.length+'%">'+day(p.date)+'</span>'):'').join('')
  const describe=p=>day(p.date)+' · '+fmt(p[key])+(p.count<data.table.length?' · '+p.count+'/'+data.table.length+' services reported':'')
  $('#plot').innerHTML=points.map(p=>'<button aria-label="'+describe(p)+'" data-tip="'+describe(p)+'"><i style="height:'+100*p[key]/max+'%"></i></button>').join('')
  $('#plot').insertAdjacentHTML('beforeend','<div class="scale">'+ticks+'</div><div class="dates">'+labels+'</div>')
  const show=p=>$('#readout').textContent=describe(p)
  $('#plot').querySelectorAll('button').forEach((b,i)=>b.onfocus=b.onmouseenter=b.onclick=()=>show(points[i]))
  show(points.at(-1))
}
$('form').onchange=()=>{$('#search').value='';load()}
$('#reset').onclick=()=>{HTMLFormElement.prototype.reset.call($('form'));$('#metric').selectedIndex=0;select('')}
$('#search').oninput=breakdown
$('#metric').onchange=plot
load()

