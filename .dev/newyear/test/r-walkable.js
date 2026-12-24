(function(){
 // where can he walk, without and with jumping? flood fill at .25 m from the start
 var g=mk({god:true});g.start('a');var d=g.debug,P=d.P,S=.25,seen={},q=[[Math.round(12.5/S),Math.round(-9.6/S)]];
 function free(x,z){return x>=-52&&x<=40.1&&z>=-17&&z<=16&&!d.blocked(x,z,.41,0)}
 seen[q[0]]=1;while(q.length){var c=q.pop();[[1,0],[-1,0],[0,1],[0,-1]].forEach(function(o){var n=[c[0]+o[0],c[1]+o[1]];if(!seen[n]&&free(n[0]*S,n[1]*S)){seen[n]=1;q.push(n)}})}
 var tot=0,pk={},list=[];for(var x=-52;x<=40;x+=S)for(var z=-17;z<=16;z+=S)if(free(x,z)){tot++;var k=[Math.round(x/S),Math.round(z/S)];if(!seen[k])list.push([x,z])}
 var out=['free cells '+tot+' reachable on foot '+Object.keys(seen).length+' cut off '+list.length];
 // cluster pockets
 var L={};list.forEach(function(p){L[[Math.round(p[0]/S),Math.round(p[1]/S)]]=p});var pockets=[];Object.keys(L).forEach(function(k){if(!L[k])return;var st=[k],b=[];while(st.length){var t=st.pop();if(!L[t])continue;b.push(L[t]);var a=t.split(',').map(Number);L[t]=0;[[1,0],[-1,0],[0,1],[0,-1]].forEach(function(o){st.push([a[0]+o[0],a[1]+o[1]].join())})}pockets.push(b)});
 pockets.sort(function(a,b){return b.length-a.length});pockets.slice(0,12).forEach(function(b){var xs=b.map(function(p){return p[0]}),zs=b.map(function(p){return p[1]});out.push('pocket '+b.length+' cells x '+Math.min.apply(0,xs)+'..'+Math.max.apply(0,xs)+' z '+Math.min.apply(0,zs)+'..'+Math.max.apply(0,zs))});
 out.push('reports '+d.reports.map(function(r){return r.d.x+','+r.d.z+':'+!!seen[[Math.round(r.d.x/S),Math.round(r.d.z/S)]]}).join(' '));
 // a drunk who jumps all the time: does he ever get into a pocket, and out again?
 BOT.tap('KeyG');for(var i=0;i<40;i++)g.update(1/30);out.push('mode '+d.mode);var ks=['KeyW','KeyA','KeyS','KeyD'],inP={},stuck=0,maxs=0,where='',jumpsInto=0,was=true;
 for(i=0;i<30*60*25;i++){if(i%9===0){ks.forEach(function(k){BOT.key(k,Math.random()<.35)});if(Math.random()<.6)BOT.tap('Space')} if(i%1800===0){P.x=-50+Math.random()*88;P.z=-16+Math.random()*31;P.y=0} d.reports.forEach(function(r){r.x=-300});P.hearts=5;g.update(1/30);var xx=P.x,zz=P.z,ok=false;for(var a=-1;a<2;a++)for(var b=-1;b<2;b++)if(seen[[Math.round(xx/S)+a,Math.round(zz/S)+b]])ok=true;if(!ok&&!P.air){stuck++;if(stuck===1)jumpsInto++;if(stuck>maxs){maxs=stuck;where=xx.toFixed(1)+','+zz.toFixed(1)}}else stuck=0}
 out.push('drunk 25 min: got off the walkable map '+jumpsInto+' times, longest '+(maxs/30).toFixed(1)+' s at '+where+' mode '+d.mode);BOT.none();return out.join('\n')})()
