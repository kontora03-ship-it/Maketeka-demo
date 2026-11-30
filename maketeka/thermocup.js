// Millimetres, Y down. Closed 82 × 189 mm travel cup; no moving lid parts.
export const thermocupSpec={name:'Термокружка',details:'Ø 82 × 189 мм',width:36*Math.PI,height:126,accent:'Цвет крышки',span:210};

export function buildThermocup(face,shadow,body='#ffffff',lid='#111111'){
 const steps=192,tau=Math.PI*2;
 function lathe(profile,color,group,{finish='',print=false,sx=1,sz=1,z=0}={}){
  const silhouette=[];
  for(let j=1;j<profile.length;j++){
   const [r0,y0]=profile[j-1],[r1,y1]=profile[j];
   const printable=print&&y0>=-57&&y1<=69&&y1>y0;
   const smooth=y0===y1?group+'-flat-'+j:group;
   const point=(r,y,a)=>[r*Math.sin(a)*sx,y,r*Math.cos(a)*sz+z];
   for(let i=0;i<steps;i++){
    const a=i*tau/steps-Math.PI/2,b=(i+1)*tau/steps-Math.PI/2;
    const q=[point(r0,y0,a),point(r0,y0,b),point(r1,y1,b),point(r1,y1,a)];
    const u=(i%(steps/2))/(steps/2),v=u+2/steps;
    const uv=printable?[[u,(y0+57)/126],[v,(y0+57)/126],[v,(y1+57)/126],[u,(y1+57)/126]]:null;
    if(r0===0)face([q[0],q[2],q[3]],color,null,null,false,smooth,finish);
    else if(r1===0)face([q[0],q[1],q[2]],color,null,null,false,smooth,finish);
    else face(q,color,uv,printable?(i<steps/2?'front':'back'):null,false,smooth,finish);
    silhouette.push(q[0],q[2]);
   }
  }
  shadow.push(silhouette);
 }
 // Body print coordinates cover only the outer tapered wall, never the lid/base.
 lathe([[0,-72],[37,-72],[38.4,-71],[39,-69],[39,-66],[38.6,-57],[33.1,69],[32.5,82],[32,85],[30,87],[0,87]],body,'cup-body',{print:true});
 lathe([[0,85.5],[30,85.5],[31.5,87],[32,89],[31.7,92],[30,94.5],[0,94.5]],'#252b2b','cup-base',{finish:'rubber'});
 lathe([[0,-76],[38.4,-76],[39.5,-75],[39.8,-73.5],[39.8,-70.5],[39,-69],[0,-69]],'#bfc7ca','cup-rim',{finish:'metal'});
 lathe([[0,-88.8],[29,-88.8],[31,-89],[32,-90.4],[34,-91],[36,-90.7],[38,-89.5],[39.7,-87.5],[40.7,-85],[41,-83],[41,-81.5],[40.3,-81],[40.3,-80],[41,-79.5],[40.7,-78],[39,-76],[0,-76]],lid,'cup-lid',{finish:'plastic'});
 // Fine gasket below the grip ring makes the lid/body joint legible.
 lathe([[0,-76.5],[38.8,-76.5],[39.5,-76],[39.5,-75.3],[38.8,-74.8],[0,-74.8]],'#080808','cup-gasket',{finish:'rubber'});
 // Inset drinking port and a short oval slider sit on the top of the lid.
 lathe([[0,-89.3],[6,-89.3],[7,-89],[0,-89]],'#020303','cup-port',{sx:1.6,sz:.65,z:22,finish:'rubber'});
 lathe([[0,-94],[6,-94],[8,-93.7],[9.4,-93.5],[10,-92.5],[10,-90],[9,-89],[0,-89]],lid,'cup-slider',{sx:.72,sz:1.45,z:0,finish:'plastic'});
 // Three raised grip ribs on the slider, modeled rather than painted.
 for(const offset of [-5,0,5])lathe([[0,-94.5],[1,-94.5],[1.3,-94.1],[0,-94.1]],'#252525','cup-slider-rib-'+offset,{sx:3.7,sz:.55,z:offset,finish:'plastic'});
}
