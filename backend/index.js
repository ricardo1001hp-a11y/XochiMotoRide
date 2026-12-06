import express from 'express';
import cors from 'cors';
import fs from 'fs';
const app = express();
app.use(cors());
app.use(express.json());
let drivers = [];
let rides = [];
let id = 1;
try { if(fs.existsSync('data.json')){ let d=JSON.parse(fs.readFileSync('data.json')); drivers=d.drivers||[]; rides=d.rides||[]; id=d.id||1; } } catch(e){}
function save(){ fs.writeFileSync('data.json', JSON.stringify({drivers, rides, id})); }
function distKm(a,b,c,d){ const R=6371; const x=(c-a)*Math.PI/180; const y=(d-b)*Math.PI/180; const h=Math.sin(x/2)**2+Math.cos(a*Math.PI/180)*Math.cos(c*Math.PI/180)*Math.sin(y/2)**2; return 2*R*Math.asin(Math.sqrt(h)); }
app.get('/', (req,res)=>res.json({mensaje:'XochiMotoRide jalando 🔥'}));
app.post('/drivers',(req,res)=>{ const {nombre,moto,lat,lng}=req.body; let ex=drivers.find(d=>d.nombre===nombre); if(ex){ ex.moto=moto; ex.lat=lat; ex.lng=lng; ex.disponible=true; save(); return res.json(ex);} const driver={id:id++,nombre,moto,lat,lng,disponible:true}; drivers.push(driver); save(); res.json(driver); });
app.get('/drivers',(req,res)=>res.json(drivers.filter(d=>d.disponible)));
app.post('/rides',(req,res)=>{
  const {pasajero,lat,lng,destino,destLat,destLng}=req.body;
  const libres=drivers.filter(d=>d.disponible);
  if(!libres.length) return res.json({error:'No hay motos libres ahorita'});
  let mejor=libres[0], mejorDist=999999;
  for(let d of libres){ let dist=distKm(lat,lng,d.lat,d.lng); if(dist<mejorDist){mejorDist=dist; mejor=d;} }
  mejor.disponible=false;
  let kmViaje = destLat ? distKm(lat,lng,destLat,destLng) : 2.5;
  let precio = Math.round(25 + kmViaje*12);
  if(precio<35) precio=35;
  const ride={id:id++,pasajero,destino,driver:mejor,estado:'asignado',precio,km:+kmViaje.toFixed(1),fecha:new Date().toLocaleString('es-MX'),comision:Math.round(precio*0.15)};
  rides.push(ride); save(); res.json(ride);
});
app.post('/rides/:id/finish',(req,res)=>{ const ride=rides.find(r=>r.id==req.params.id); if(!ride) return res.json({error:'No existe'}); ride.estado='terminado'; ride.driver.disponible=true; save(); res.json(ride); });
app.get('/admin',(req,res)=>{
  let hoy=rides.filter(r=>r.estado==='terminado');
  res.json({totalViajes:rides.length, viajesHoy:hoy.length, gananciaTotal: hoy.reduce((s,r)=>s+r.precio,0), tuComision: hoy.reduce((s,r)=>s+r.comision,0), conductores:drivers.length, viajes:rides.slice(-20).reverse()});
});
app.listen(3000,()=>console.log('Backend en puerto 3000'));
