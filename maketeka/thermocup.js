// Millimetres, Y down. Closed 82 × 189 mm travel cup; no moving lid parts.
export const thermocupSpec={name:'Термокружка',details:'Ø 82 × 189 мм',width:36*Math.PI,height:126,accent:'Цвет крышки',span:210};

export function buildThermocup(face,shadow,body='#236c68',lid='#343434'){
 const steps=128,tau=Math.PI*2;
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
 lathe([[0,-90.5],[30,-90.5],[34,-90],[37.8,-88.5],[40,-86],[41,-83],[41,-80],[40.4,-77.5],[39,-76],[0,-76]],lid,'cup-lid',{finish:'plastic'});
 // Inset drinking port and a short oval slider sit on the top of the lid.
 lathe([[0,-90.8],[6,-90.8],[7,-90.4],[0,-90.4]],'#111918','cup-port',{sx:1.6,sz:.65,z:23,finish:'rubber'});
 lathe([[0,-94.5],[6,-94.5],[8.5,-94],[10,-92.5],[10,-91],[8,-90.3],[0,-90.3]],lid,'cup-slider',{sx:.72,sz:1.45,z:2,finish:'plastic'});
}
