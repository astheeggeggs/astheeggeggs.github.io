(function(){
 // is there anywhere to hide? stand at many places, tapping left and right, with the whole panel worried: seconds until somebody gets there
 var bad=[],n=0,all=[];for(var x=-46;x<=14;x+=3)[-15.5,-14.1,-12.6,-9.5,-4,1,6].forEach(function(z){var g=mk({god:true});g.start('b');var d=g.debug,P=d.P;if(d.blocked(x,z,.45,0)){g.stop();return}P.x=x;P.z=z;n++;var h=d.st.hits,t=0;
  while(t<40&&d.st.hits===h){var i=Math.floor(t*2)%8;BOT.key('KeyA',i===0);BOT.key('KeyD',i===4);d.heat=3;g.update(1/30);t+=1/30;if(Math.hypot(P.x-x,P.z-z)>2)P.x=x,P.z=z}BOT.none();all.push(t);if(t>=39.9)bad.push(x+','+z+' ('+d.RV.filter(function(r){return r.mode==='chase'}).length+' chasing)');g.stop()});
 all.sort(function(a,b){return a-b});return n+' places, median '+all[n>>1].toFixed(1)+' s; never caught in 40 s at '+bad.length+': '+bad.join('  ')})()
