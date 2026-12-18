function clean(raw) {
  const seen = new Set(), keyed = new Set(), rows = []
  for (const r of raw) {
    const id = JSON.stringify(r)
    if (seen.has(id)) continue
    seen.add(id)
    const service = r.service.trim().toLowerCase()
    const key = [service,r.region,r.date].join('/')
    if (keyed.has(key)) throw Error('Unresolved conflict '+key)
    keyed.add(key)
    rows.push({...r,service,cost_usd:r.cost_usd<0 ? null : r.cost_usd})
  }
  return rows
}
// Resolve only the reviewed source anomaly, independent of row order.
const rows = clean(require('./service-usage.json').filter(r =>
  !(r.service==='Payments-API' && r.date==='2026-10-19' && r.requests===588035)))
const dates = [...new Set(rows.map(r=>r.date))].sort()
const services = [...new Set(rows.map(r=>r.service))].sort()
function summary(list) {
  const requests = list.reduce((n,r)=>n+r.requests,0)
  const errors = list.reduce((n,r)=>n+r.errors,0)
  const latency = list.map(r=>r.p95_ms).filter(Number.isFinite)
  const costs = list.map(r=>r.cost_usd).filter(Number.isFinite)
  return {requests:list.length?requests:null, errors:list.length?errors:null,
    rate:requests?100*errors/requests:null, count:list.length,
    peak:latency.length?Math.max(...latency):null,
    cost:costs.length?costs.reduce((n,v)=>n+Math.round(v*100),0)/100:null,
    priced:costs.length}
}
function dashboard(service='',from=dates[0],to=dates.at(-1)) {
  if ((service&&!services.includes(service))||!dates.includes(from)||!dates.includes(to)||from>to) return null
  const days = dates.filter(d=>d>=from&&d<=to)
  const selected = rows.filter(r=>days.includes(r.date)&&(!service||service===r.service))
  const table = (service?[service]:services).map(name=>{
    const list=selected.filter(r=>r.service===name)
    const recent=summary(list.filter(r=>days.slice(-7).includes(r.date)))
    const prior=summary(list.filter(r=>days.slice(-14,-7).includes(r.date)))
    const delta=recent.count===7&&prior.count===7&&recent.rate!=null&&prior.rate!=null ? recent.rate-prior.rate:null
    return {name,...summary(list),recent,prior,delta}
  }).sort((a,b)=>(b.delta??-Infinity)-(a.delta??-Infinity)||b.errors-a.errors)
  return {dates,services,table,total:summary(selected),
    trend:days.map(date=>({date,...summary(selected.filter(r=>r.date===date))}))}
}
module.exports={clean,summary,dashboard}
