const http=require('node:http')
const fs=require('node:fs')
const {dashboard}=require('./metrics')
const files={'/':['index.html','text/html'],'/app.js':['app.js','text/javascript'],'/style.css':['style.css','text/css']}
const server=http.createServer((req,res)=>{
  const {pathname,searchParams:q}=new URL(req.url,'http://localhost')
  function send(status,body,type='application/json'){
    res.writeHead(status,{'Content-Type':type+'; charset=utf-8'})
    res.end(body)
  }
  if(Object.hasOwn(files,pathname)){
    const [file,type]=files[pathname]
    return send(200,fs.readFileSync(__dirname+'/'+file),type)
  }
  if(pathname==='/api/dashboard'){
    const data=dashboard(q.get('service')||'',q.get('from')??undefined,q.get('to')??undefined)
    return data?send(200,JSON.stringify(data)):send(400,'{"error":"Invalid filters"}')
  }
  send(404,'{"error":"Not found"}')
})
if(require.main===module) server.listen(Number(process.env.PORT||3000),()=>console.log('http://localhost:'+server.address().port))
module.exports=server
