import Link from "next/link";
import Image from "next/image";

export function RouteMap({names,selected,photo,href}:{names:string[];selected:number;photo?:number;href:(index:number)=>string}){
 const heights=[76,40,64,25,55,20];
 const positions=names.map((_,i)=>({x:names.length===1?50:6+88*i/(names.length-1),y:heights[i%heights.length]}));
 return <section className="route-map" aria-label="Sơ đồ thứ tự chặng">
 {photo&&<Image className="map-bg" fill sizes="650px" src={'/heritage/'+photo+'.jpg'} alt=""/>}
 <nav aria-label="Chọn điểm trong hành trình" className="map-markers">
 <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points={positions.map(p=>p.x+','+p.y).join(' ')} fill="none" stroke="#92400e" strokeWidth="2" vectorEffect="non-scaling-stroke"/></svg>
 {positions.map((p,i)=><Link key={i} aria-label={'Chặng '+(i+1)+': '+names[i]} aria-current={i===selected?'step':undefined}
 style={{left:p.x+'%',top:p.y+'%'}} href={href(i)}><span>{i+1}</span></Link>)}</nav>
 <div><small>CHẶNG {String(selected+1).padStart(2,"0")} / {String(names.length).padStart(2,"0")}</small><strong>{names[selected]}</strong></div></section>
}
