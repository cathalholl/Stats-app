// ---- Match day helper (no account): a code for one match. Everything it stores is kept apart from a coach's data on the same phone. ----
var HPK='gaatracker.helper.v1',HP=hpBoot();
function hpBoot(){var o=lsGet(HPK),m=/^#h=([A-Za-z0-9-]{6,14})$/.exec(location.hash);
  if(m){var c=m[1].toUpperCase().replace(/[^A-Z0-9]/g,'');if(!o||o.code!=c){o={code:c,name:o&&o.name||''};lsSet(HPK,o);try{localStorage.removeItem('gaatracker.helper.match')}catch(e){}}try{history.replaceState(null,'',location.pathname)}catch(e){}}
  if(!o)try{Object.keys(localStorage).forEach(function(k){if(/^gaatracker\.helper\./.test(k))localStorage.removeItem(k)})}catch(e){}
  return o}
function hk(k){return HP?k.replace('gaatracker.','gaatracker.helper.'):k}
var K=HP?'gaatracker.helper.match':'gaatracker.v1',tab='live',sel=null,pend=null,pc=null,plT=-1,plOn={},hmS=1,hmP=1,mapS=0,fr=false,poT=0,poV=0,poH=0,poOff={},mapT=0,mapH=0,mapOff={},toast='',tt=0,app=document.getElementById('app'),last=Date.now();
var ROWS=[[1],[2,3,4],[5,6,7],[8,9],[10,11,12],[13,14,15]];
function blank(){var a=[];for(var i=0;i<30;i++)a.push('');return a}
function start(){var a=[];for(var i=1;i<=15;i++)a.push(i);return a}
function def(){return{teams:[{name:'Home',players:blank()},{name:'Away',players:blank()}],stats:[{n:'Goal',p:3,loc:1},{n:'Point',p:1,loc:1},{n:'Wide',p:0,loc:1},{n:'Puckout',p:0,loc:1,po:1},{n:'Delivery',p:0,loc:1},{n:'Assist',p:0},{n:'Free won',p:0},{n:'Free conceded',p:0},{n:'Turnover for',p:0},{n:'Turnover against',p:0},{n:'Possession',p:0},{n:'Tackle',p:0},{n:'Block/hook',p:0},{n:'Yellow card',p:0},{n:'Red card',p:0}],ev:[],per:1,sec:0,run:false,team:0,noBlack:1,poMig:1,dlMig:1,posMig:1,subs:[],mode:'detailed',pitch:[start(),start()],mid:Date.now()}}
var REN={'Possession won':'Turnover for','Possession lost':'Turnover against','Block':'Block/hook'};
function ren(m){if(!m)return m;(m.stats||[]).forEach(function(x){if(REN[x.n])x.n=REN[x.n]});(m.ev||[]).forEach(function(e){if(REN[e.stat])e.stat=REN[e.stat]});return m}
function load(){try{var s=JSON.parse(localStorage.getItem(K));if(s&&s.teams&&s.teams.length==2){s.teams.forEach(function(t){while(t.players.length<30)t.players.push('')});if(!s.mode)s.mode='detailed';if(!s.mid)s.mid=(s.ev&&s.ev.length?s.ev[0].id:Date.now());if(!s.subs)s.subs=[];if(s.team==null)s.team=0;if(!s.pitch)s.pitch=[start(),start()];s.stats.forEach(function(x){if(x.loc===undefined)x.loc=/^(goal|point|wide)$/i.test(x.n)});ren(s);if(!s.noBlack){var used=(s.ev||[]).some(function(e){return e.stat=='Black card'});if(!used)s.stats=s.stats.filter(function(x){return x.n!='Black card'});s.noBlack=1}if(!s.poMig){if(!s.stats.some(function(x){return/^(puckout|kickout)$/i.test(x.n)})){var wi=s.stats.findIndex(function(x){return x.n=='Wide'});s.stats.splice(wi<0?s.stats.length:wi+1,0,{n:'Puckout',p:0,loc:1,po:1})}s.poMig=1}s.stats.forEach(function(x){if(/^(puckout|kickout)$/i.test(x.n)){x.po=1;x.loc=1}});if(!s.dlMig){if(!s.stats.some(isDl)){var pi=s.stats.findIndex(function(x){return/^(puckout|kickout)$/i.test(x.n)});s.stats.splice(pi<0?s.stats.length:pi+1,0,{n:'Delivery',p:0,loc:1})}s.dlMig=1}if(!s.posMig){if(!s.stats.some(function(x){return/^possession$/i.test(x.n)})){var ti=s.stats.findIndex(function(x){return/^tackle$/i.test(x.n)});s.stats.splice(ti<0?s.stats.length:ti,0,{n:'Possession',p:0})}s.posMig=1}return s}}catch(e){}return null}
function save(){vidStamp();try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}try{archive()}catch(e){}}
var S=load()||def();
// S.vu = when this phone last changed the video, its sync points or trims. Team merges use it so a save by another coach can't undo them.
var vidWas=vidSig();
function vidSig(){return S.mid+'|'+(S.vid?JSON.stringify(S.vid):'')}
function vidStamp(){var n=vidSig(),same=vidWas.split('|')[0]==String(S.mid);if(n!==vidWas&&same)S.vu=Date.now();vidWas=n}
function mergeVid(B,L,R){var lv=L.vu||0,rv=R.vu||0,W=lv==rv?(B.vid?B:(L.vid?L:R)):(rv>lv?R:L),O=W===R?L:R,v=W.vid?JSON.parse(JSON.stringify(W.vid)):null;
  if(v&&O.vid&&O.vid.src==v.src&&O.vid.id==v.id&&O.vid.cl)v.cl=Object.assign({},O.vid.cl,v.cl); // keep both coaches' trims
  if(v)B.vid=v;else delete B.vid;if(lv||rv)B.vu=Math.max(lv,rv)}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
// ---- Player access (view only). Needs supabase/players.sql; everything here stays hidden until it is run. ----
var PK=hk('gaatracker.player.v1'),PL=lsGet(PK)||{teams:[],m:{}},plTab='me',plSub='ov',plBk='me',plCur=null,plOpen={},plMX={},plMF='',plMT=false,plMH=0,plOff={},pj={code:'',name:'',msg:'',busy:false},cpo={},cpx=null,cpAll={};
function savePL(){lsSet(PK,PL)}
function isPlayer(){return!!(AU&&!(SY.teams||[]).length&&!SY.role&&(PL.teams||[]).length)}
function loadPlayerSide(){
  var a=sbFetch('/rest/v1/rpc/team_players_admin',{method:'POST',auth:1,body:{}}).then(function(r){var o={};(r||[]).forEach(function(x){o[x.team_id]=x});SY.cp=o;saveSY()},function(){});
  var b=sbFetch('/rest/v1/rpc/player_teams',{method:'POST',auth:1,body:{}}).then(function(r){PL.teams=r||[];var ids=PL.teams.map(function(t){return t.team_id});Object.keys(PL.m||{}).forEach(function(k){if(ids.indexOf(k)<0)delete PL.m[k]});PL.m=PL.m||{};Object.keys(PL.yl||{}).forEach(function(k){if(ids.indexOf(k)<0)delete PL.yl[k]});
    return Promise.all(PL.teams.filter(function(t){return t.status=='approved'}).map(function(t){return sbFetch('/rest/v1/rpc/player_matches',{method:'POST',auth:1,body:{p_team:t.team_id}}).then(function(rows){PL.m[t.team_id]=(rows||[]).map(function(x){return x.data}).filter(Boolean)},function(){}).then(function(){return sbFetch('/rest/v1/rpc/player_playlists',{method:'POST',auth:1,body:{p_team:t.team_id}})}).then(function(r){PL.yl=PL.yl||{};PL.yl[t.team_id]=Array.isArray(r)?r:[]},function(){})}))}).then(savePL,function(){});
  // Playlists for players need supabase/playlists.sql; until it is run, coaches don't see the option.
  var c=!SY.ylp&&(SY.teams||[]).length?sbFetch('/rest/v1/rpc/player_playlists',{method:'POST',auth:1,body:{p_team:SY.teams[0].id}}).then(function(r){if(Array.isArray(r)){SY.ylp=Math.max(SY.ylp||0,1);saveSY()}},function(){}):null;
  // Playlists for chosen players need supabase/playerplaylists.sql.
  var d=!(SY.ylp>1)&&(SY.teams||[]).length?sbFetch('/rest/v1/rpc/playlists_version',{method:'POST',auth:1,body:{}}).then(function(r){if(r>1){SY.ylp=r;saveSY()}},function(){}):null;
  return Promise.all([a,b,c,d])}
function plCall(fn,body,ok){if(!navigator.onLine){pj.msg='You need signal for that.';return render()}pj.busy=true;pj.msg='';render();
  return fresh().then(function(){return sbFetch('/rest/v1/rpc/'+fn,{method:'POST',auth:1,body:body})}).then(function(j){if(ok)ok(j);return syncNow()})
  .catch(function(e){pj.msg=/function|schema cache|404/i.test(e.message||'')?'Player access isn\'t switched on yet. Ask the app admin.':e.message}).then(function(){pj.busy=false;render()})}
function plDate(mid){try{return new Date(+mid).toLocaleDateString('en-IE',{day:'numeric',month:'short',year:'numeric'})}catch(e){return''}}
function plMine(m){var me=m.me||{};if(me.num==null)return null;return(m.ev||[]).filter(function(e){return e.team==me.team&&e.num==me.num})}
function plShot(m,e){var st=(m.stats||S.stats).filter(function(x){return x.n==e.stat})[0];return st?!!(st.loc&&!st.po&&!isDl(st)):/^(goal|point|wide)$/i.test(e.stat)}
function plScore(E){var g=0,p=0;E.forEach(function(e){if(isG(e.stat))g++;else p+=(+e.p||0)});return g+'-'+String(p).padStart(2,'0')}
function plMins(m){var me=m.me||{};if(me.num==null)return 0;try{return Math.round((minsOf(m,me.team)[me.num]||0)/60)}catch(e){return 0}}
var obK='';
function onbView(){if(SY.onb==2)return'<div class="card" style="margin-top:20px"><h3>Account created</h3><div class="mut">Linking you to your team…'+(SY.err?'<br><span style="color:var(--b)">'+esc(SY.err)+'</span>':'')+'</div><div class="row"><button data-a="sync">Try again</button></div></div>';
  var c=function(k,l,d){return'<button data-a="obk" data-v="'+k+'" class="'+(obK==k?'on':'')+'" style="padding:16px 10px;text-align:left"><b>'+l+'</b><br><span class="mut" style="font-size:.9rem">'+d+'</span></button>'};
  var h='<div class="card" style="margin-top:20px"><h3 style="font-size:1.3rem">Welcome to Stats tracker</h3><div class="mut" style="margin-bottom:12px">Signed in as <b>'+esc(AU.user.email)+'</b>. Enter the code you were given to link this account to your team.</div><div class="sg" style="grid-template-columns:1fr 1fr">'+c('coach','I\'m a coach','Log stats and see the team\'s matches')+c('player','I\'m a player','See your own stats and clips')+'</div>';
  if(obK=='coach')h+='<label for="tjc" style="margin-top:12px">Coach code</label><input id="tjc" maxlength="8" autocapitalize="characters" placeholder="K7Q-4FM" value="'+esc(tm.code)+'"><div class="row"><button data-a="tjn" class="on"'+(tm.busy?' disabled':'')+'>'+(tm.busy?'Please wait…':'Join team as a coach')+'</button></div>'+(tm.msg?'<div class="mut" style="margin-top:8px;color:var(--b)">'+esc(tm.msg)+'</div>':'')+'<div class="mut" style="margin-top:8px">The team owner finds the coach code in Teams.</div>';
  if(obK=='player')h+='<div style="margin-top:12px">'+plJoinForm()+'</div><div class="mut" style="margin-top:8px">Your coach finds the player code in Teams &gt; Players. A coach approves you before you see anything.</div>';
  return h+'<div class="row" style="margin-top:16px"><button data-a="obs">No code yet: use the app on my own</button></div><div class="mut" style="margin-top:6px">You can join a team later from the Teams tab.</div></div>'}
function plJoinForm(){return'<label for="pjc">Player code</label><input id="pjc" maxlength="8" autocapitalize="characters" placeholder="P7Q-4FM" value="'+esc(pj.code)+'"><label for="pjn">Your name, as on the team sheet</label><input id="pjn" maxlength="60" autocomplete="name" placeholder="e.g. Sean Dunne" value="'+esc(pj.name)+'"><div class="row"><button data-a="pjo" class="on"'+(pj.busy?' disabled':'')+'>'+(pj.busy?'Please wait…':'Join as a player')+'</button></div>'+(pj.msg?'<div class="mut" style="margin-top:8px;color:var(--b)">'+esc(pj.msg)+'</div>':'')}
function plJoinCard(){if(!AU||(SY.teams||[]).length||SY.role)return'';return'<div class="card"><h3>Are you a player?</h3><div class="mut" style="margin-bottom:8px">Enter the player code your coach gave you to see your own stats. A coach approves you first. Players can view but never change anything.</div>'+plJoinForm()+'</div>'}
function plView(){
  var T=PL.teams;if(!plCur||!T.some(function(t){return t.team_id==plCur}))plCur=T[0].team_id;var t=T.filter(function(x){return x.team_id==plCur})[0];
  var tabs=[['me','My stats']].concat(t.status=='approved'&&plVidMatches(t).length?[['cl','Clips']]:[]).concat(t.status=='approved'&&((PL.yl||{})[plCur]||[]).length?[['yl','Playlists']]:[]);if(plTab!='ac'&&!tabs.some(function(x){return x[0]==plTab}))plTab='me';var ac=plTab=='ac';
  var h=updBar()+'<div class="mbar"><div class="mode" role="group" aria-label="Section">'+tabs.map(function(x){return'<button data-a="pvt" data-v="'+x[0]+'" class="'+(plTab==x[0]?'on':'')+'" aria-pressed="'+(plTab==x[0])+'">'+x[1]+'</button>'}).join('')+'</div><button data-a="pgr" class="gear'+(ac?' on':'')+'" aria-label="Account" title="Account" aria-pressed="'+ac+'">'+GEAR+'</button></div>';
  if(ac)return h+'<div class="seth"><h2>Account</h2><button data-a="pgr">Done</button></div><div class="tc tc-set">'+acctCard()+plTeamsCard()+verCard()+'</div>';
  if(T.length>1)h+='<div class="chp" style="margin:0 0 10px">'+T.map(function(x){return'<button data-a="plc" data-v="'+x.team_id+'" class="'+(x.team_id==plCur?'on':'')+'">'+esc(x.team_name)+'</button>'}).join('')+'</div>';
  if(t.status!='approved')return h+'<div class="card"><h3>'+esc(t.team_name)+'</h3><div class="mut" style="margin-bottom:8px">Waiting for a coach to approve you as <b>'+esc(t.name)+'</b>. Your stats appear here once they do.</div><div class="row" style="margin-top:0"><button data-a="sync">Check again</button></div></div>';
  if(plTab=='yl')return h+'<div class="tc tc-vid tc-yl">'+ylView()+'</div>';
  if(plTab=='cl'){var pc=plClips(t);return h+'<div class="tc tc-vid'+(plAll?' tc-yl':'')+'">'+pc+'</div>'}
  return h+subTabs('pvs',[['ov','Overview'],['mp','Maps'],['gm','Matches']],plSub)+(plSub=='mp'?plMe(t):'<div class="tc plg plg-'+plSub+'">'+(plSub=='gm'?plMatches(t):plMe(t))+'</div>')}
function plMe(t){
  var M=(PL.m[t.team_id]||[]).slice().sort(function(a,b){return b.mid-a.mid}),P=M.filter(function(m){var e=plMine(m);return e&&(e.length||plMins(m)>0)});
  if(!P.length)return'<div class="card"><h3>'+esc(t.name)+'</h3><div class="mut">'+esc(t.team_name)+'</div><div class="mut" style="margin-top:8px">No stats for you yet. They appear here after a match where you are on the team sheet as <b>'+esc(t.name)+'</b>.</div></div>';
  var E=[],EM=[],mins=0;P.forEach(function(m){plMine(m).forEach(function(e){E.push(e);EM.push(m)});mins+=plMins(m)});
  var sh=E.filter(function(e,i){return plShot(EM[i],e)}),sc=sh.filter(function(e){return isG(e.stat)||(+e.p||0)>0}),c={};E.forEach(function(e){c[e.stat]=(c[e.stat]||0)+1});
  var tile=function(l,v){return'<div style="background:var(--bg);border-radius:10px;padding:10px"><div class="mut">'+l+'</div><b style="font-size:1.5rem">'+v+'</b></div>'};
  if(plSub=='mp'){if(plMF&&!P.some(function(m){return m.mid==plMF}))plMF='';
    var on=function(e){var i=E.indexOf(e);return(!plMF||EM[i].mid==plMF)&&(!plMH||e.per==plMH)},w=(plMF?'This match':'All games')+(plMH?', '+(plMH==1?'1st':'2nd')+' half':''),any=P.some(function(m){return m.maps}),tm=any&&plMT,who=tm?'Team':'Your';
    // Team maps: the server has already taken out who did what.
    if(tm){E=[];EM=[];P.forEach(function(m){if(m.maps)(m.ev||[]).forEach(function(e){if(e.team==m.me.team){E.push(e);EM.push(m)}})});sh=E.filter(function(e,i){return plShot(EM[i],e)})}
    return(any?'<div class="seg plmt" role="group" aria-label="Whose maps"><button data-a="pmt" data-v="0" class="'+(tm?'':'on')+'" aria-pressed="'+!tm+'">Mine</button><button data-a="pmt" data-v="1" class="'+(tm?'on':'')+'" aria-pressed="'+tm+'">Team</button></div>':'')+'<div class="plmf"><label for="plmf">Match<select id="plmf"><option value="">All games ('+P.length+')</option>'+P.map(function(m){return'<option value="'+m.mid+'"'+(m.mid==plMF?' selected':'')+'>v '+esc(plOpp(m))+' · '+plDate(m.mid)+'</option>'}).join('')+'</select></label><label for="plmh">Half<select id="plmh">'+['Full game','1st half','2nd half'].map(function(x,i){return'<option value="'+i+'"'+(plMH==i?' selected':'')+'>'+x+'</option>'}).join('')+'</select></label></div><div class="tc plg plg-mp">'+(plShotMap(sh.filter(on),w,who)+plMaps(E.filter(on),w,who)||none('Maps','No shots, puckouts or deliveries'+(tm?'':' of yours')+' have a spot on the pitch '+(plMF||plMH?'for this choice.':'yet.')))+'</div>'}
  var h='<div class="card"><h3>'+esc(t.name)+'</h3><div class="mut">'+esc(t.team_name)+'</div>';
  h+='<div class="sg" style="grid-template-columns:1fr 1fr;margin-top:10px">'+tile('Games',P.length)+tile('Minutes',mins)+tile('Score',plScore(E))+tile('Shot accuracy',sh.length?Math.round(sc.length/sh.length*100)+'%':'–')+'</div></div>';
  var ord=(S.stats||[]).map(function(x){return x.n});Object.keys(c).forEach(function(k){if(ord.indexOf(k)<0)ord.push(k)});
  h+='<div class="card"><h3>Your totals</h3><table><tr><th style="text-align:left">Stat</th><th>Total</th><th>Per game</th></tr>'+ord.filter(function(k){return c[k]}).map(function(k){return'<tr><td style="text-align:left">'+esc(k)+'</td><td>'+c[k]+'</td><td>'+(Math.round(c[k]/P.length*10)/10)+'</td></tr>'}).join('')+'</table></div>';
  return h}
// Filter buttons on the player's maps: k is s, p or d (shots, puckouts, deliveries). Tap one to hide or show its dots.
function plChip(k,v,c,l,n){var on=!plOff[k+'|'+v];return'<button data-a="pmf" data-v="'+esc(k+'|'+v)+'" class="'+(on?'on':'')+'" aria-pressed="'+on+'"><span style="color:'+c+(c=='#ffffff'?';-webkit-text-stroke:1px #667085':'')+'">●</span> '+esc(l)+' '+n+'</button>'}
function plShotMap(sh,w,who){
  var col=function(e){return isG(e.stat)?'#ffe600':(+e.p||0)>0?'#ffffff':'#e5484d'},loc=sh.filter(function(e){return e.x!=null}),sc=loc.filter(function(e){return isG(e.stat)||(+e.p||0)>0}).length;
  if(!loc.length)return'';
  var ks=[];loc.forEach(function(e){if(ks.indexOf(e.stat)<0)ks.push(e.stat)});var rk=function(k){return isG(k)?0:/^point$/i.test(k)?1:/^wide$/i.test(k)?2:3};ks.sort(function(a,b){return rk(a)-rk(b)||(a<b?-1:1)});
  var dots=loc.filter(function(e){return!plOff['s|'+e.stat]}).map(function(e){return'<circle cx="'+e.x*145+'" cy="'+e.y*90+'" r="1.9" fill="'+col(e)+'" stroke="#000" stroke-width=".3"/>'}).join('');
  return'<div class="card"><h3>'+who+' shot map</h3><div class="mut" style="margin-bottom:6px">'+w+', attacking right.<br>'+sc+' scored of '+loc.length+' ('+Math.round(sc/loc.length*100)+'%)</div><div class="chp">'+ks.map(function(k){var L=loc.filter(function(e){return e.stat==k}),c=col(L[0]);return plChip('s',k,c=='#ffe600'?'#d4b800':c,k,L.length)}).join('')+'</div>'+flipBox('pls',pitch(dots),secPitch(0,loc.map(function(e){return{d:(1-e.x)*145,y:e.y,e:e}}),SEC_SH,function(e){return isG(e.stat)||(+e.p||0)>0},'scores / shots in each sector',who))+'</div>'}
function plHow(L,row){return L.some(function(e){return e.how})?'<h3 style="margin-top:12px">Clean or breaking ball</h3>'+[['clean','Clean'],['break','Breaking ball']].map(function(k){return row(k[1],L.filter(function(e){return e.how==k[0]}))}).join(''):''}
function plMaps(E,w,who){
  // Spots are stored attacking right for both teams, so none are mirrored here.
  var h='',
  wl=function(k,v,w,n){return plChip(k,v,'#1f6feb','Won',w)+plChip(k,'lost','#e5484d','Lost',n-w)},
  pct=function(n,d){return d?Math.round(n/d*100)+'%':'–'};
  var po=E.filter(function(e){return e.res}),pl=po.filter(function(e){return e.x!=null}),pw=po.filter(function(e){return e.res=='won'}).length;
  if(po.length){var d=pl.filter(function(e){return!plOff['p|'+e.res]}).map(function(e){return'<circle cx="'+e.x*145+'" cy="'+e.y*90+'" r="1.9" fill="'+(e.res=='won'?'#1f6feb':'#e5484d')+'" stroke="#fff" stroke-width=".4"/>'}).join('');
    h+='<div class="card"><h3>'+who+' puckout map</h3><div class="mut" style="margin-bottom:6px">'+w+', attacking right.<br>'+pw+' won of '+po.length+' ('+pct(pw,po.length)+')</div><div class="chp">'+wl('p','won',pw,po.length)+'</div>'+(pl.length?flipBox('plp',pitch(d),secPitch(0,pl.map(function(e){return{d:e.x*145,y:e.y,e:e}}),SEC_PO,function(e){return e.res=='won'},'won / taken in each sector',who)):'')+plHow(po,prow)+'</div>'}
  var dl=E.filter(function(e){return e.ret}),dll=dl.filter(function(e){return e.x!=null}),dr=dl.filter(function(e){return e.ret=='retained'}).length,ld=dll.filter(function(e){return e.tx!=null});
  if(dl.length){var d2=dll.filter(function(e){return!plOff['d|'+e.ret]}).map(function(e){var c=e.ret=='retained'?'#1f6feb':'#e5484d',ax=e.x*145,ay=e.y*90;if(e.tx==null)return'<circle cx="'+ax+'" cy="'+ay+'" r="1.9" fill="'+c+'" stroke="#fff" stroke-width=".4"/>';var bx=e.tx*145,by=e.ty*90;return(dlNoLn?'':'<line x1="'+ax+'" y1="'+ay+'" x2="'+bx+'" y2="'+by+'" stroke="'+c+'" stroke-width=".7" opacity=".85"/>')+'<circle cx="'+ax+'" cy="'+ay+'" r="1.1" fill="none" stroke="'+c+'" stroke-width=".5"/><circle cx="'+bx+'" cy="'+by+'" r="1.7" fill="'+c+'" stroke="#fff" stroke-width=".4"/>'}).join('');
    h+='<div class="card"><h3>'+who+' delivery map</h3><div class="mut" style="margin-bottom:6px">'+w+', attacking right. Ring = taken from, dot = where it landed.<br>'+dr+' won of '+dl.length+' ('+pct(dr,dl.length)+')</div>'+'<div class="chp">'+wl('d','retained',dr,dl.length)+(ld.length?dlLnBtn():'')+'</div>'+(ld.length?flipBox('pld',pitch(d2),secPitch(0,ld.map(function(e){return{d:(1-e.tx)*145,y:e.ty,e:e}}),SEC_SH,function(e){return e.ret=='retained'},'won / landed in each sector',who)):pitch(d2))+plHow(dl,drow)+'</div>'}
  return h}
function plMatches(t){
  var M=(PL.m[t.team_id]||[]).slice().sort(function(a,b){return b.mid-a.mid});
  if(!M.length)return'<div class="card"><h3>Matches</h3><div class="mut">No matches yet.</div></div>';
  var vid=plVidMatches(t);
  return(t.show_team?'':'<div class="mut" style="margin:0 4px 8px">Your coach shares scores and your own stats.</div>')+'<div class="plml">'+M.map(function(m,i){var e=plMine(m),op=plOpen[m.mid],k=(m.me||{}).team,on=plMX[m.mid]!=null?plMX[m.mid]:i==0;
    // The word Won or Lost waits until the match has had time to finish.
    var a=mScore(m,k||0),b=mScore(m,1-(k||0)),d=e?plPts(m,k)-plPts(m,1-k):0,done=Date.now()-m.mid>3*36e5,r=!e?'':!done?'':d>0?'Won':d<0?'Lost':'Drew';
    var h='<div class="card plm"><button class="plh" data-a="plx" data-v="'+m.mid+'|'+(on?0:1)+'" aria-expanded="'+on+'"><span class="pln"><b>'+(e?'v '+esc(plOpp(m)):esc(m.teams[0].name)+' v '+esc(m.teams[1].name))+'</b><span class="mut">'+plDate(m.mid)+(on&&m.comp?' · '+esc(m.comp):'')+(on&&e?' · '+plMins(m)+'&nbsp;mins':'')+'</span></span><span class="plr"><span class="plw '+r.toLowerCase()+'">'+(r?r+' ':'')+a+' to '+b+'</span>'+(!on&&e?'<span class="mut">You: '+plScore(e)+'</span>':'')+'</span><span class="plc" aria-hidden="true">'+(on?'▴':'▾')+'</span></button>';
    if(!on)return h+'</div>';
    if(e){var sh=e.filter(function(x){return plShot(m,x)}),sc=sh.filter(function(x){return isG(x.stat)||(+x.p||0)>0}).length,cc={};e.forEach(function(x){if(!isG(x.stat)&&!(+x.p>0))cc[x.stat]=(cc[x.stat]||0)+1});
      h+='<div class="plk"><div><b>'+plScore(e)+'</b>Your score</div><div><b>'+(sh.length?Math.round(sc/sh.length*100)+'%':'–')+'</b>Shot accuracy</div></div>';
      var ks=Object.keys(cc).sort(function(x,y){return cc[y]-cc[x]});if(ks.length)h+='<div class="plq">'+ks.map(function(s){return'<div><b>'+cc[s]+'</b>'+esc(cc[s]>1?plCap(alPl(s)):s)+'</div>'}).join('')+'</div>'}
    else h+='<div class="mut" style="margin-top:8px">You weren\'t on the team sheet.</div>';
    var hm=e&&e.some(function(x){return x.x!=null}),hc=e&&vid.indexOf(m)>=0&&e.some(function(x){return vAtM(m,x)!=null});
    if(hm||hc||t.show_team)h+='<div class="row plb">'+(hm?'<button data-a="plg" data-v="'+m.mid+'">Maps for this match</button>':'')+(hc?'<button data-a="plk" data-v="'+m.mid+'">My clips</button>':'')+(t.show_team?'<button data-a="plo" data-v="'+m.mid+'">'+(op?'Hide team stats':'Team stats')+'</button>':'')+'</div>';
    if(op&&t.show_team){var st=(m.stats||S.stats).map(function(x){return x.n}),n=function(k,s){return(m.ev||[]).filter(function(x){return x.team==k&&x.stat==s}).length};
      h+='<table class="ptt" style="margin:6px 0 10px"><tr><th style="text-align:left">Stat</th><th class="t0">'+esc(m.teams[0].name)+'</th><th class="t1">'+esc(m.teams[1].name)+'</th></tr>'+st.filter(function(s){return n(0,s)||n(1,s)}).map(function(s){return'<tr><td style="text-align:left">'+esc(s)+'</td><td>'+n(0,s)+'</td><td>'+n(1,s)+'</td></tr>'}).join('')+'</table>'}
    return h+'</div>'}).join('')+'</div>'}
function plOpp(m){return((m.teams||[])[1-((m.me||{}).team||0)]||{}).name||'?'}
function plPts(m,k){return(m.ev||[]).reduce(function(n,e){return e.team==k?n+(isG(e.stat)?3:+e.p||0):n},0)}
function plCap(w){return w.charAt(0).toUpperCase()+w.slice(1)}
function plTeamsCard(){return'<div class="card"><h3>Your teams</h3>'+PL.teams.map(function(t){return'<div class="ev"><span><b>'+esc(t.team_name)+'</b><br><span class="mut">'+esc(t.name)+' · '+(t.status=='approved'?'Approved':'Waiting for approval')+'</span></span><button data-a="plv" data-v="'+t.team_id+'">'+(cpx==t.team_id?'Tap again to leave':'Leave')+'</button></div>'}).join('')+'<h3 style="margin-top:14px">Join another team</h3>'+plJoinForm()+'</div>'}
// Coaches: Players section inside each team in Teams
function plNames(tid){var o={};(SQ||[]).forEach(function(q){if(q.tid==tid)(q.players||[]).forEach(function(p){if(p.name)o[p.name]=1})});H.forEach(function(m){if(m.tid==tid)(m.teams||[]).forEach(function(x){(x.players||[]).forEach(function(n){if(n)o[n]=1})})});return Object.keys(o).sort()}
function plCoach(t){var c=SY.cp&&SY.cp[t.id];if(!c)return'';var P=c.players||[],pend=P.filter(function(p){return p.status!='approved'}),ok=P.filter(function(p){return p.status=='approved'}),own=t.owner==AU.user.id,open=cpo[t.id]!=null?cpo[t.id]:pend.length>0;
  var h='<div style="margin-top:10px;border-top:1px solid var(--bd);padding-top:8px"><div class="vrow"><span><b>Players</b> <span class="mut">'+ok.length+' approved'+(pend.length?' · <b style="color:var(--b)">'+pend.length+' waiting</b>':'')+'</span></span><button data-a="cpo" data-v="'+t.id+'" style="flex:none;padding:8px 12px">'+(open?'Hide':'Show')+'</button></div>';
  if(!open)return h+'</div>';
  h+=codeBox(c.player_code,'Player code')+'<div class="mut">Players join with this code. It is different from the coach code, and only lets players view.</div><div class="row" style="margin-top:6px"><button data-a="cpsh" data-v="'+t.id+'">Share player code</button>'+(own?'<button data-a="cpnc" data-v="'+t.id+'">New player code</button>':'')+'</div>';
  if(pend.length){var dl='cpdl_'+t.id;h+='<datalist id="'+dl+'">'+plNames(t.id).map(function(n){return'<option value="'+esc(n)+'">'}).join('')+'</datalist><div style="margin-top:10px"><b>Waiting for approval</b></div><div class="mut">Check the name matches the team sheet exactly, so their stats line up.</div>'+pend.map(function(p){return'<div style="border:1px solid var(--bd);border-radius:10px;padding:8px;margin-top:6px"><div class="mut">'+esc(p.email||'')+'</div><input id="cpn_'+p.user_id+'" list="'+dl+'" maxlength="60" value="'+esc(p.name)+'"><div class="row"><button data-a="cpa" data-v="'+t.id+'|'+p.user_id+'" class="on">Approve</button><button data-a="cprm" data-v="'+t.id+'|'+p.user_id+'">Decline</button></div></div>'}).join('')}
  if(ok.length)h+='<div style="margin-top:10px"><b>Approved</b></div>'+ok.map(function(p){var k=t.id+'|'+p.user_id;return'<div class="ev"><span>'+esc(p.name)+'<br><span class="mut">'+esc(p.email||'')+'</span></span><button data-a="cprm" data-v="'+k+'">'+(cpx==k?'Tap again to remove':'Remove')+'</button></div>'}).join('');
  var ps=c.pset||{},hid=(ps.hidden||[]).map(String);
  h+='<div style="margin-top:10px"><b>Players can see</b></div><div class="chp"><button data-a="cpst" data-v="'+t.id+'|0" class="'+(ps.team?'':'on')+'">Only their own stats</button><button data-a="cpst" data-v="'+t.id+'|1" class="'+(ps.team?'on':'')+'">Their own + team stats</button></div><div class="mut">'+('maps' in ps?'Scores are always shown. Team stats are totals, without names.':'Scores are always shown. Other players\' names and stats are only sent to players if you choose team stats.')+'</div>'+('maps' in ps?'<div style="margin-top:10px"><b>Team maps</b></div><div class="chp"><button data-a="cpmp" data-v="'+t.id+'|0" class="'+(ps.maps?'':'on')+'">Off</button><button data-a="cpmp" data-v="'+t.id+'|1" class="'+(ps.maps?'on':'')+'">On, without names</button></div><div class="mut">Your team\'s shots, puckouts and deliveries as dots on the pitch, with no names or numbers.</div>':'')+'<div style="margin-top:10px"><b>Video clips players see</b></div><div class="chp">'+[['none','None'],['own','Only their own'],['team','Whole team']].map(function(x){var cur=ps.clips||'own';return'<button data-a="cpcl" data-v="'+t.id+'|'+x[0]+'" class="'+(cur==x[0]?'on':'')+'">'+x[1]+'</button>'}).join('')+'</div><div class="mut">Only for matches with a YouTube video. A video file on your phone can\'t be shared.'+('maps' in ps?' Whole team clips can show who is in each clip.':'')+'</div>';
  var TM=H.filter(function(m){return m.tid==t.id&&m.mid>=0&&!m.deleted}).sort(function(a,b){return b.mid-a.mid}),all=cpAll[t.id];
  if(TM.length)h+='<div style="margin-top:10px"><b>Matches players see</b></div>'+(all?TM:TM.slice(0,6)).map(function(m){var hd=hid.indexOf(String(m.mid))>=0;return'<div class="ev"><span>'+esc(m.teams[0].name)+' v '+esc(m.teams[1].name)+'<br><span class="mut">'+plDate(m.mid)+'</span></span><button data-a="cphd" data-v="'+t.id+'|'+m.mid+'"'+(hd?' style="color:var(--b);border-color:var(--b)"':'')+'>'+(hd?'Hidden':'Shown')+'</button></div>'}).join('')+(TM.length>6&&!all?'<div class="row"><button data-a="cpal" data-v="'+t.id+'">Show all '+TM.length+' matches</button></div>':'');
  return h+'</div>'}
function plAct(a,v){
  if(a=='pvt'){plTab=v;cpx=null;ylSel=null}
  else if(a=='pgr'){if(plTab=='ac')plTab=plBk;else{plBk=plTab;plTab='ac'}cpx=null}
  else if(a=='pvs')plSub=v
  else if(a=='obk'){obK=v;tm.msg='';pj.msg=''}
  else if(a=='obs'){SY.onb=0;saveSY();tab='live'}
  else if(a=='plc'){plMF='';if(PP.on)ylClose();plCur=v;plAll=false;ylSel=null}
  else if(a=='plo')plOpen[v]=!plOpen[v];
  else if(a=='plx'){var xv=v.split('|');plMX[xv[0]]=xv[1]=='1'}
  else if(a=='pmt')plMT=v=='1';
  else if(a=='pmf')plOff[v]=!plOff[v];
  else if(a=='plg'){plMF=v;plMH=0;plSub='mp';window.scrollTo(0,0)}
  else if(a=='plk'){plCF='me';plSF='';plTab='cl';plClipAct('pvm',v);window.scrollTo(0,0)}
  else if(a=='pjo'){var cd=pj.code.replace(/[^a-z0-9]/gi,'');if(cd.length!=6){pj.msg='Player codes have 6 letters and numbers.';return true}if(pj.name.trim().length<2){pj.msg='Enter your name as it is on the team sheet.';return true}
    plCall('join_as_player',{p_code:cd,p_name:pj.name.trim()},function(r){var x=r&&r[0];pj.code='';pj.name='';if(x){plCur=x.team_id;plTab='me'}})}
  else if(a=='plv'){if(cpx!=v){cpx=v;return true}cpx=null;plCall('player_leave',{p_team:v},function(){PL.teams=PL.teams.filter(function(t){return t.team_id!=v});delete PL.m[v];savePL()})}
  else if(a=='cpo'){var cur=cpo[v]!=null?cpo[v]:((SY.cp[v]||{}).players||[]).some(function(p){return p.status!='approved'});cpo[v]=!cur}
  else if(a=='cpal')cpAll[v]=1;
  else if(a=='ccp')copyCode(v);
  else if(a=='cpsh'){var t=myTeam(v),c=SY.cp[v],txt=inviteTxt('player',t.name,c.player_code);
    if(navigator.share)navigator.share({text:txt}).catch(function(){});else{try{navigator.clipboard.writeText(txt).then(function(){tm.msg='Player invite copied. Paste it into WhatsApp or a text.';render()},function(){tm.msg=txt;render()})}catch(e){tm.msg=txt}}}
  else if(a=='cpnc')teamCall('new_player_code',{p_team:v});
  else if(a=='cpa'){var q=v.split('|'),el=document.getElementById('cpn_'+q[1]),nm=el?el.value.trim():'';if(!nm){tm.msg='Enter the player\'s name.';return true}teamCall('approve_player',{p_team:q[0],p_user:q[1],p_name:nm})}
  else if(a=='cprm'){var q2=v.split('|'),c2=SY.cp[q2[0]],p2=c2&&(c2.players||[]).filter(function(p){return p.user_id==q2[1]})[0];if(p2&&p2.status=='approved'&&cpx!=v){cpx=v;return true}cpx=null;teamCall('remove_player',{p_team:q2[0],p_user:q2[1]})}
  else if(a=='cpst'){var q3=v.split('|'),c3=SY.cp[q3[0]],ps=Object.assign({team:false,hidden:[]},c3.pset||{});ps.team=q3[1]=='1';c3.pset=ps;teamCall('set_player_settings',{p_team:q3[0],p_set:ps})}
  else if(a=='cpmp'){var q6=v.split('|'),c6=SY.cp[q6[0]],ps6=Object.assign({team:false,clips:'own',hidden:[]},c6.pset||{});ps6.maps=q6[1]=='1';c6.pset=ps6;teamCall('set_player_settings',{p_team:q6[0],p_set:ps6})}
  else if(a=='cpcl'){var q5=v.split('|'),c5=SY.cp[q5[0]],ps5=Object.assign({team:false,clips:'own',hidden:[]},c5.pset||{});ps5.clips=q5[1];c5.pset=ps5;teamCall('set_player_settings',{p_team:q5[0],p_set:ps5})}
  else if(a=='cphd'){var q4=v.split('|'),c4=SY.cp[q4[0]],ps4=Object.assign({team:false,hidden:[]},c4.pset||{}),hd=(ps4.hidden||[]).map(String),i=hd.indexOf(q4[1]);if(i>=0)hd.splice(i,1);else hd.push(q4[1]);ps4.hidden=hd;c4.pset=ps4;teamCall('set_player_settings',{p_team:q4[0],p_set:ps4})}
  else return false;
  return true}
app.addEventListener('input',function(ev){var id=ev.target.id;if(id=='pjc')pj.code=ev.target.value;else if(id=='pjn')pj.name=ev.target.value});
function plVidMatches(t){return(PL.m[t.team_id]||[]).filter(function(m){return m.vid&&m.vid.src=='yt'&&m.vid.s&&m.vid.s[1]!=null}).sort(function(a,b){return b.mid-a.mid})}
var plCF='me',plSF='',plAll=false,plAC={};
// Every match's clips as one list, played with the playlist player. Kept until the matches or filters change.
function plAllP(){var M=PL.m[plCur]||[],k=plCur+'|'+plCF+'|'+plSF;if(plAC.k==k&&plAC.m===M)return plAC.p;
  var o=[],c={};plVidMatches({team_id:plCur}).forEach(function(m){plClipList(m).sort(function(a,b){return(a.per-b.per)||(a.sec-b.sec)}).forEach(function(e){c[e.stat]=(c[e.stat]||0)+1;if(plSF&&e.stat!=plSF)return;var x=ylSnap(m,e);if(x)o.push(x)})});
  var on=PP.on&&PP.id=='_all'&&plAC.p&&plAC.p.items[PP.i];plAC={k:k,m:M,p:{id:'_all',name:'All matches',items:o},c:c};
  if(on){var i=o.findIndex(function(x){return x.k==on.k});if(i>=0)PP.i=i;else setTimeout(function(){if(PP.id=='_all'){ylClose();render()}},0)}
  return plAC.p}
function plClipList(m){var me=m.me||{};return(m.ev||[]).filter(function(e){if(vAtM(m,e)==null)return false;var mine=me.num!=null&&e.team==me.team&&e.num==me.num;return plCF=='all'&&m.clips=='team'?true:mine})}
function plClipShown(m){var L=plClipList(m);return vSo(m,plSF?L.filter(function(e){return e.stat==plSF}):L)}
function vAtM(m,e){var s=(m.vid&&m.vid.s)||{};if(e.per<2)return s[1]!=null?s[1]+e.sec:null;return s[2]!=null?s[2]+(e.sec-1800):null}
function plClips(t){
  var L=plVidMatches(t);if(L.length<2)plAll=false;
  if(!L.length){if(V.m){V.m=null;vReset()}return'<div class="card"><h3>Clips</h3><div class="mut">No match videos yet. When your coach adds a YouTube video to a match and shares clips, they appear here.</div></div>'}
  var cur=V.m&&L.filter(function(m){return m.mid==V.m.mid})[0];if(!cur){cur=L[0];V.m=cur;vReset();V.m=cur}else V.m=cur;
  var h='',opp=function(m){var o=m.teams[1-((m.me&&m.me.team)||0)]||{};return'v '+esc(o.name||'?')+' · '+plDate(m.mid)};
  var mSel=function(){return'<label for="plm">Match<select id="plm">'+(L.length>1?'<option value="all"'+(plAll?' selected':'')+'>All matches ('+L.length+')</option>':'')+L.map(function(m){return'<option value="'+m.mid+'"'+(!plAll&&m.mid==cur.mid?' selected':'')+'>'+opp(m)+'</option>'}).join('')+'</select></label>'};
  if(plAll)return plAllView(L,mSel());
  if(V.open)h+='<div class="card vpan vpanel">'+(V.err?'<div class="mut" style="color:var(--b)">'+esc(V.err)+'</div>':'')+'<div class="vrow"><b id="vtm">'+vTimeTxt()+'</b></div>'+vCtl()+''+(V.q?'<div class="vrow vqr"><span>Playing clip <b>'+(V.qi+1)+'</b> of '+V.q.length+'</span><span class="row" style="margin:0"><button data-a="vqn">Next</button><button data-a="vqs">Stop</button></span></div>':'')+'</div>';
  h+='<div class="card vclips">'+(V.open?'':'<button data-a="vshow" class="on" style="width:100%;margin-bottom:10px">Show video</button>');
  var team=cur.clips=='team'&&plCF=='all',me=cur.me||{},nm=(cur.teams[me.team]&&cur.teams[me.team].players||[])[me.num-1]||'You';
  if(cur.clips=='team')h+='<div class="seg" role="group" aria-label="Whose clips"><button data-a="pcf" data-v="me" class="'+(team?'':'on')+'">My clips</button><button data-a="pcf" data-v="all" class="'+(team?'on':'')+'">Whole team</button></div>';
  var A=plClipList(cur),pc={};A.forEach(function(e){pc[e.stat]=(pc[e.stat]||0)+1});if(plSF&&!pc[plSF])plSF='';
  var ord=(cur.stats||S.stats).map(function(x){return x.n});Object.keys(pc).forEach(function(k){if(ord.indexOf(k)<0)ord.push(k)});
  h+='<div class="vfl">'+mSel()+'<label for="plst">Stat<select id="plst"><option value="">All stats ('+A.length+')</option>'+ord.filter(function(k){return pc[k]}).map(function(k){return'<option value="'+esc(k)+'"'+(plSF==k?' selected':'')+'>'+esc(k)+' ('+pc[k]+')</option>'}).join('')+'</select></label></div>';
  var C=plClipShown(cur),pn=function(e){return(cur.teams[e.team].players||[])[e.num-1]||(e.num?'#'+e.num:'')};
  h+=vSum(team?esc(cur.teams[me.team].name)+' · whole team':'Your clips <span class="mut">('+esc(nm)+')</span>',plSF?esc(plSF):'All stats',C.length,'<button data-a="pvq" class="on"'+(C.length?'':' disabled')+'>'+ppIco(0,1)+'Play all</button>');
  h+='<div class="vcl" style="margin-top:8px">'+(C.length?vRows(cur,C,false,pn):'<div class="mut">'+(team?'No clips in this match.':'No clips of you in this match.')+'</div>')+'</div></div>';
  return h}
function plAllView(L,ms){var p=plAllP(),n=p.items.length,anyT=L.some(function(m){return m.clips=='team'}),team=anyT&&plCF=='all',c=plAC.c,tot=0,ord=Object.keys(c).sort();ord.forEach(function(k){tot+=c[k]});if(plSF&&!c[plSF]){plSF='';return plAllView(L,ms)}
  var h=(PP.on&&PP.id=='_all'?ylPanel(p):'')+'<div class="card vclips">'+(anyT?'<div class="seg" role="group" aria-label="Whose clips"><button data-a="pcf" data-v="me" class="'+(team?'':'on')+'">My clips</button><button data-a="pcf" data-v="all" class="'+(team?'on':'')+'">Whole team</button></div>':'');
  h+='<div class="vfl">'+ms+'<label for="plst">Stat<select id="plst"><option value="">All stats ('+tot+')</option>'+ord.map(function(k){return'<option value="'+esc(k)+'"'+(plSF==k?' selected':'')+'>'+esc(k)+' ('+c[k]+')</option>'}).join('')+'</select></label></div>';
  h+=vSum(team?'Whole team':'Your clips',(plSF?esc(plSF):'All stats')+' · '+ylLen(p.items),n,'<button data-a="yl-play" data-v="0" class="on"'+(n?'':' disabled')+'>'+ppIco(0,1)+'Play all</button>');
  return h+'<div class="vcl" style="margin-top:8px">'+(n?p.items.map(function(it,i){return ylRow(p,it,i)}).join(''):'<div class="mut">No clips to show.</div>')+'</div></div>'}
function plClipAct(a,v){
  if((a=='pvm'||a=='pcf')&&PP.on)ylClose();
  if(a=='pvm'&&v=='all'){vReset();plAll=true;plSF=''}
  else if(a=='pvm'){plAll=false;var t=PL.teams.filter(function(x){return x.team_id==plCur})[0],m=t&&plVidMatches(t).filter(function(x){return String(x.mid)==v})[0];if(m){vReset();V.m=m}}
  else if(a=='pcf'){plCF=v;plSF=''}
  else if(a=='pcs')plSF=v;
  else if(a=='pvq'){if(!V.m)return true;var C=plClipShown(V.m);if(!C.length)return true;vOpen();V.q=C.map(function(e){return e.id});V.qi=0;vWhenReady(vPlayClip)}
  else return false;
  return true}
// ---- Voice tagging (video analysis): tap the mic, say "hook number 10" ----
var VO={dbg:[],on:false,t:null,heard:'',msg:'',rec:null,wp:false};
var NUMW={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19,twenty:20,thirty:30};
function voSup(){return window.SpeechRecognition||window.webkitSpeechRecognition}
function voNoTxt(){var hs=navigator.standalone||(window.matchMedia&&matchMedia('(display-mode: standalone)').matches);return hs?'Voice doesn\'t work in the app. It only works when you open Stats tracker in a web browser: Safari on iPhone, or Chrome or Edge on a laptop.':'Voice doesn\'t work in this browser. Open Stats tracker in Safari on iPhone, or Chrome or Edge on a laptop.'}
function voParse(raw){var t=' '+String(raw).toLowerCase().replace(/puck[\s-]?outs?|kick[\s-]?outs?/g,'puckout').replace(/no\.|num\.|#/g,' number ').replace(/[^a-z0-9\/ ]+/g,' ').replace(/\s+/g,' ')+' ';
  // common mishearings of hurling words, and of numbers said after "number"
  var SND={hope:'hook',hooked:'hook',hooks:'hook',look:'hook',book:'hook',took:'hook',hug:'hook',huck:'hook',pint:'point',points:'point',joint:'point',appoint:'point',goals:'goal',gold:'goal',gole:'goal',white:'wide',wides:'wide',wild:'wide',tackled:'tackle',tackles:'tackle',tackling:'tackle',blocked:'block',blocks:'block',yellows:'yellow',possessions:'possession',deliveries:'delivery',assists:'assist'};
  t=t.replace(/[a-z]+/g,function(w){return SND[w]||w}).replace(/\bnumber (to|too|tu)\b/g,'number 2').replace(/\bnumber (for|fore)\b/g,'number 4').replace(/\bnumber ate\b/g,'number 8').replace(/\bnumber (won|juan)\b/g,'number 1').replace(/\bnumber (tin|tan)\b/g,'number 10');
  // numbers: "twenty one" -> 21, words -> digits
  t=t.replace(/\b(twenty) (one|two|three|four|five|six|seven|eight|nine)\b/g,function(m,a,b){return' '+(20+NUMW[b])+' '}).replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty)\b/g,function(m){return NUMW[m]});
  var has=function(k){return(' '+t+' ').indexOf(' '+k+' ')>=0};
  // stat: full names, parts of names split by "/", and unique first words
  var first={};S.stats.forEach(function(x){var w=String(x.n).toLowerCase().split(/\s+/)[0];first[w]=(first[w]||0)+1});
  var best=null,bl=0;S.stats.forEach(function(x,i){var n=String(x.n).toLowerCase(),keys=[n].concat(n.split('/')),w=n.split(/\s+/)[0];if(first[w]==1)keys.push(w);if(x.po)keys.push('puckout');if(isDl(x))keys.push('ball in');
    keys.forEach(function(k){k=k.trim();if(k&&has(k)&&k.length>bl){best=i;bl=k.length}})});
  var num=null,m=t.match(/number (\d{1,2})\b/)||t.match(/\b(\d{1,2})\b(?!.*\b\d{1,2}\b)/);if(m)num=+m[1];
  var team=S.team;S.teams.forEach(function(x,k){var n=String(x.name||'').toLowerCase().trim();if(n.length>=3&&has(n))team=k});
  if(/\b(their|them|they|opposition|opponents?|other team)\b/.test(t))team=1-S.team;
  var res=null;if(best!=null){var st=S.stats[best];if(st.po)res=/\blost\b/.test(t)?'lost':/\b(won|win)\b/.test(t)?'won':null;else if(isDl(st))res=/\blost\b/.test(t)?'lost':/\b(won|win|retained|kept)\b/.test(t)?'retained':null}
  return{stat:best,num:num,team:team,free:/\bfree\b/.test(t)&&best!=null&&!/^free/i.test(S.stats[best].n),res:res}}
function voMsg(m){VO.msg=m;VO.on=false;render()}
// One recogniser, reused: iPhone Safari stops hearing if a new one is made for every attempt.
function voRec(){var SR=voSup();if(VO.rec)return VO.rec;var r=new SR();VO.rec=r;r.interimResults=true;r.maxAlternatives=5;r.continuous=true;
  r.onresult=function(ev){VO.dbg.push('result');if(VO.h)VO.h.res(ev)};['audiostart','soundstart','speechstart','speechend','soundend','audioend','nomatch'].forEach(function(k){r['on'+k]=function(){VO.dbg.push(k.replace('start','↑').replace('end','↓'))}});r.onerror=function(ev){VO.dbg.push('error:'+ev.error);if(VO.h)VO.h.err(ev)};r.onstart=function(){VO.busy=true;VO.dbg.push('start')};
  r.onend=function(){VO.dbg.push('end');VO.busy=false;var h=VO.h;if(VO.pend){var g=VO.pend;VO.pend=null;g();return}if(h)h.end()};return r}
function voStart(){var SR=voSup();
  if(!SR)return voMsg(voNoTxt());
  if(VO.on){if(VO.fin)VO.fin();else{VO.h=null;try{VO.rec.abort()}catch(e){}VO.on=false;VO.t=null;render()}return}
  var vc=vClock();if(!vc)return voMsg('Sync the throw-in first, so stats can be timed from the video.');
  VO.t={sec:vc.sec,per:vc.per};VO.wp=!!vPlaying();vPause();VO.heard='';VO.msg='';VO.live='';VO.on=true;
  var r=voRec(),nl=String(navigator.language||'');VO.n=(VO.n||0)+1;VO.dbg=['#'+VO.n];r.continuous=!(/iphone|ipad|ipod/i.test(navigator.userAgent));r.lang=/^en/i.test(nl)?nl:'en-IE';
  var done=false,last=null,quiet=null,cap=null;
  var fin=function(){if(done)return;done=true;VO.fin=null;VO.h=null;clearTimeout(quiet);clearTimeout(cap);try{r.abort()}catch(e){}
    if(last&&last.length&&String(last[0]).trim())voHeard(last);else{VO.t=null;voMsg('Didn\'t hear anything. '+voHelp())}};
  VO.fin=fin;
  var h={res:function(ev){var pre='',R=ev.results;for(var k=0;k<R.length-1;k++)pre+=R[k][0].transcript+' ';var lr=R[R.length-1],alts=[];for(var j=0;j<lr.length;j++)alts.push((pre+lr[j].transcript).trim());var f1=!!lr.isFinal;last=alts;VO.live=alts[0]||'';
      var el=document.getElementById('volive');if(el)el.textContent='Hearing: "'+VO.live+'"';
      clearTimeout(quiet);var q=voParse(alts[0]||'');if(f1&&q.stat!=null&&q.num!=null)return fin();quiet=setTimeout(fin,f1?600:1500)},
    err:function(ev){if(ev.error=='no-speech'||ev.error=='aborted'){if(last)fin();return}if(done)return;done=true;VO.fin=null;VO.h=null;clearTimeout(quiet);clearTimeout(cap);VO.t=null;
      voMsg(ev.error=='not-allowed'||ev.error=='service-not-allowed'?'Microphone access is blocked. '+voHelp():ev.error=='audio-capture'?'No microphone found. '+voHelp():'Voice stopped ('+ev.error+'). Tap the mic to try again.')},
    end:function(){if(!done)fin()}};
  var go=function(){VO.h=h;cap=setTimeout(fin,10000);try{r.start();VO.busy=true}catch(e){VO.h=null;clearTimeout(cap);done=true;VO.fin=null;VO.t=null;voMsg('Couldn\'t start the microphone. '+voHelp())}};
  if(VO.busy){VO.h=null;VO.pend=go;try{r.abort()}catch(e){}setTimeout(function(){if(VO.pend){var g=VO.pend;VO.pend=null;VO.busy=false;g()}},700)}else go();
  render()}
function voHelp(){return/iphone|ipad|ipod/i.test(navigator.userAgent)?'On iPhone check: Siri is on (Settings > Siri), Dictation is on (Settings > General > Keyboard), and Safari can use the microphone (Settings > Apps > Safari > Microphone). Then tap the mic and speak straight away.':'Check this site is allowed to use the microphone (the icon in the address bar), then tap the mic and try again.'}
function voHeard(alts){var P=null,heard=alts[0]||'';for(var k=0;k<alts.length;k++){var q=voParse(alts[k]);if(q.stat!=null&&q.num!=null){P=q;heard=alts[k];break}if(!P&&q.stat!=null)P=q}
  VO.on=false;VO.heard=heard;
  if(!P||P.stat==null){VO.t=null;return voMsg('Heard "'+heard+'" but no stat in it. Try e.g. "hook number 10".')}
  if(P.num==null||P.num<1||P.num>40){VO.t=null;return voMsg('Heard "'+heard+'" but no player number. Try e.g. "'+S.stats[P.stat].n.toLowerCase()+' number 10".')}
  var st=S.stats[P.stat];tab='tag';S.team=P.team;sel=P.num;VO.t.i=P.stat;VO.t.num=P.num;VO.t.team=P.team;VO.msg='';
  if(st.loc||st.po||isDl(st)){pend=P.stat;pc=null;fr=!!P.free;VO.pr=P.res;VO.msg='Heard "'+heard+'". Tap where it happened on the pitch, or Skip location.';render();return}
  var sec=VO.t.sec,per=VO.t.per;logEv(P.stat);if(V.dup){V.dup.go=!!(VO.wp&&!(/iphone|ipad|ipod/i.test(navigator.userAgent)));render();return}toast='🎤 '+toast+' at '+(per<2?'1st ':'2nd ')+fmt(sec);save();if(VO.wp&&!(/iphone|ipad|ipod/i.test(navigator.userAgent)))vPlay();render()}
function voBox(){if(!V.tag)return'';if(!voSup())return'<div class="vomic"><button data-a="vmic" disabled>🎤 Say a stat</button><div class="mut" style="margin-top:4px">'+voNoTxt()+'</div></div>';return'<div class="vomic"><button data-a="vmic" class="'+(VO.on?'on lis':'on')+'" aria-label="Say a stat">'+(VO.on?'● Listening… tap when done':'🎤 Say a stat')+'</button><div class="mut" id="volive" style="margin-top:4px">'+(VO.on?(VO.live?'Hearing: "'+esc(VO.live)+'"':'Speak now…'):VO.msg?esc(VO.msg):VO.heard?'Last heard: "'+esc(VO.heard)+'"':'e.g. "hook number 10", "their point number 14 from a free". Space bar on a laptop.')+'</div>'+(SY.role=='admin'&&VO.dbg.length>1?'<div class="mut" style="font-size:.75rem;margin-top:2px">Mic check: '+esc(VO.dbg.join(' '))+'</div>':'')+'</div>'}
document.addEventListener('keydown',function(ev){if(ev.key!==' '&&ev.code!=='Space')return;if(!V.tag||!S.vid)return;var t=ev.target&&ev.target.tagName;if(/INPUT|TEXTAREA|SELECT/.test(t||''))return;ev.preventDefault();voStart()});
// ---- Keyboard tagging (Add tags on a laptop): stat letter, player number, Enter. "P5F" = point, #5, from a free ----
var KB={st:null,num:'',free:false,t:null,wp:false,msg:'',show:false,due:0},KBT=0,KBA=0,KBW=3000,
KBM=[['G',/^goal$/i],['P',/^point$/i],['W',/^wide$/i],['K',/^(puckout|kickout)$/i],['D',/^delivery$/i],['A',/^assist$/i],['T',/^tackle$/i],['H',/^block\/hook$/i],['B',/^possession$/i],['F',/^free won$/i],['C',/^free conceded$/i],['V',/^turnover for$/i],['L',/^turnover against$/i],['Y',/^yellow card$/i],['R',/^red card$/i]];
function kbHas(){return isWide()||!!(window.matchMedia&&matchMedia('(hover:hover) and (pointer:fine)').matches)}
function kbKey(n){var k=KBM.filter(function(x){return x[1].test(n)})[0];return k?k[0]:''}
function kbStat(c){for(var i=0;i<S.stats.length;i++)if(kbKey(S.stats[i].n)==c&&vis().indexOf(S.stats[i])>=0)return i;return-1}
function kbFree(i){var s=S.stats[i];return!!(s&&s.loc&&!s.po&&!isDl(s))}
function kbBadge(n){var k=tab=='tag'&&kbHas()?kbKey(n):'';return k?' <kbd>'+k+'</kbd>':''}
function kbReset(){KB.st=null;KB.num='';KB.free=false;KB.t=null;KB.due=0;clearTimeout(KBA)}
// Saves by itself when no key is pressed for 3 seconds, once a stat and a player number are in.
function kbAuto(){clearTimeout(KBA);KB.due=0;if(KB.st==null||!KB.num||+KB.num>40)return;KB.due=Date.now()+KBW;
  KBA=setTimeout(function(){KB.due=0;if(KB.st==null||!KB.num)return;if(V.tag&&tab=='tag'&&S.vid&&!VO.on&&!document.querySelector('.bd')){kbSave();save()}render()},KBW)}
function kbSay(m){KB.msg=m;clearTimeout(KBT);KBT=setTimeout(function(){KB.msg='';softRender()},3500)}
function kbCancel(){var go=KB.wp;kbReset();KB.msg='';if(go)vPlay()}
function kbSave(){if(!KB.num)return kbSay('Type the player number, then Enter. 0 is a team event.');
  var i=KB.st,s=S.stats[i],n=+KB.num;if(n>40)return kbSay('No player '+n+'. Backspace to fix it.');
  sel=n;VO.t={sec:KB.t.sec,per:KB.t.per,i:i,num:n,team:S.team,kb:1,wp:KB.wp};var f=KB.free;kbReset();KB.msg='';VO.msg='';VO.pr=null;
  if(s.loc||s.po||isDl(s)){pend=i;pc=null;fr=f}else logEv(i)}
function kbClick(q){var b=document.querySelector(q);if(b)b.dispatchEvent(new MouseEvent('click',{bubbles:true}));return!!b}
// Keys while a sheet is open: they press the matching button on it.
function kbSheet(k){
  if(V.dup)return k=='S'?kbClick('[data-a="dsk"]'):k=='A'?kbClick('[data-a="dad"]'):false;
  if(sel==null)return false;
  if(k=='Escape')return kbClick('.bd[data-a="close"]');
  if(pend==null){var i=/^[A-Z]$/.test(k)?kbStat(k):-1;return i>=0&&kbClick('.sheet [data-a="st"][data-v="'+i+'"]')}
  if(k=='Enter')return kbClick('.sheet [data-a="skip"]')||true;
  if(k=='F'&&kbFree(pend))return kbClick('.sheet [data-a="fr"][data-v="'+(fr?0:1)+'"]');
  var m={W:pend!=null&&isDl(S.stats[pend])?'[data-a="pw"][data-v="retained"]':'[data-a="pw"][data-v="won"]',L:'[data-a="pw"][data-v="lost"]',R:'[data-a="pw"][data-v="retained"]',C:'[data-a="pk"][data-v="clean"]',B:'[data-a="pk"][data-v="break"]'}[k];
  return!!m&&kbClick('.sheet '+m)}
function kbDown(ev){
  if(!V.tag||tab!='tag'||!S.vid||ev.repeat||ev.ctrlKey||ev.metaKey||ev.altKey||VO.on)return;
  if(/INPUT|TEXTAREA|SELECT/.test(ev.target&&ev.target.tagName||''))return;
  var k=ev.key.length==1?ev.key.toUpperCase():ev.key,on=KB.st!=null,used=true;
  if(document.querySelector('.bd')){if(kbSheet(k)){ev.preventDefault();ev.stopPropagation()}return}
  if(k=='?')KB.show=!KB.show;
  else if(k=='Tab'&&!ev.shiftKey){S.team=1-S.team;save()}
  else if(k=='Escape'){if(on)kbCancel();else if(KB.show)KB.show=false;else return}
  else if(k=='Enter'&&on)kbSave();
  else if(k=='Backspace'&&on){if(KB.free)KB.free=false;else if(KB.num)KB.num=KB.num.slice(0,-1);else kbCancel()}
  else if(/^[0-9]$/.test(k)&&on){if(KB.num.length<2)KB.num=KB.num=='0'?k:KB.num+k;KB.msg=''}
  else if(k=='F'&&on&&KB.num&&kbFree(KB.st))KB.free=!KB.free;
  else if(/^[A-Z]$/.test(k)&&!(on&&KB.num)){var i=kbStat(k);
    if(i<0)kbSay(KBM.some(function(x){return x[0]==k})?'That stat isn\'t on your stat buttons. Check the stats list in Setup.':'No stat on '+k+'. Press ? to see the keys.');
    else{if(!on){var c=vClock();if(!c)return;KB.t={sec:c.sec,per:c.per};KB.wp=!!vPlaying();vPause()}KB.st=i;KB.msg='';
      if(S.stats[i].po){KB.num=String(S.pitch[S.team][0]||1);kbSave()}}} // a puckout is always the goalkeeper
  else used=false;
  if(KB.st!=null)kbAuto();
  if(used){ev.preventDefault();ev.stopPropagation();save();render()}}
document.addEventListener('keydown',kbDown,true);
// Clicking the YouTube player moves the keyboard into it, so bring it back while tagging.
window.addEventListener('blur',function(){setTimeout(function(){var a=document.activeElement;if(V.tag&&kbHas()&&!document.fullscreenElement&&a&&a.tagName=='IFRAME'){a.blur();window.focus()}},150)});
function kbBox(){if(!V.tag||tab!='tag')return'';var on=KB.st!=null,h='';
  if(on)h='<div class="kbx" role="status"><div><b class="t'+S.team+'">'+esc(S.teams[S.team].name)+'</b> · <b>'+esc(S.stats[KB.st].n)+'</b> · '+(KB.num?'<b>'+esc(pname(S.team,+KB.num))+'</b>':'<span class="mut">player number?</span>')+(KB.free?' · from a free':'')+' <span class="mut">at '+fmt(KB.t.sec)+'</span></div><div class="mut">'+(KB.msg?esc(KB.msg):(KB.due?'Saves in 3 seconds, or press Enter':'Enter to save')+(kbFree(KB.st)&&KB.num&&!KB.free?' · F if from a free':'')+' · Tab for the other team · Esc to cancel')+'</div>'+(KB.due&&!KB.msg?'<i class="kbp" style="animation-delay:-'+Math.max(0,KBW-(KB.due-Date.now()))+'ms"></i>':'')+'</div>';
  else if(KB.msg)h='<div class="kbx" role="status">'+esc(KB.msg)+'</div>';
  if(KB.show)h+='<div class="kbk" role="dialog" aria-label="Keyboard keys"><div class="kbh"><h3>Keys</h3><button data-a="kbt">Close</button></div><div class="mut">Type a letter, then the player number. <b>P5</b> is a point by number 5. It saves after 3 seconds, or press Enter to save straight away.</div><div class="kbg">'+KBM.map(function(x){var i=kbStat(x[0]);return i<0?'':'<div><kbd>'+x[0]+'</kbd> '+esc(S.stats[i].n)+'</div>'}).join('')+'</div><div class="kbg one"><div><kbd>F</kbd> after the number: from a free (P5F)</div><div><kbd>K</kbd> puckout: no number needed</div><div><kbd>0</kbd> as the number: team event</div><div><kbd>Tab</kbd> switch team</div><div><kbd>Enter</kbd> save, or skip the location</div><div><kbd>Esc</kbd> cancel</div><div><kbd>Space</kbd> microphone</div><div><kbd>W</kbd> <kbd>L</kbd> won or lost, then <kbd>C</kbd> clean or <kbd>B</kbd> breaking</div><div><kbd>S</kbd> <kbd>A</kbd> duplicate warning: skip or add anyway</div></div></div>';
  return h}
// ---- Two modes: 'md' Match day (live logging) and 'pm' Analysis (video, review, add tags) ----
var MDK=hk('gaatracker.appmode.v1'),MS=loadMS(),MD=MS.on=='pm'?'pm':'md',pkMsg='';
function loadMS(){try{var m=JSON.parse(localStorage.getItem(MDK));return m&&typeof m=='object'?m:{}}catch(e){return{}}}
function saveMS(){MS.on=MD;try{localStorage.setItem(MDK,JSON.stringify(MS))}catch(e){}}
function modeTabs(){return MD=='pm'?[['pick','Matches'],['vid','Review'],['tag','Add tags'],['yl','Playlists'],['an','Stats']]:[['live','Live'],['lu','Line-ups'],['an','Stats'],['tms','Teams']]}
function openMatch(m){save();try{localStorage.setItem(K,JSON.stringify(m))}catch(e){}S=load()||def();newMatchUI()}
// Keep the match day match safe while another one is open in Analysis.
function stashMd(){MS.md={mid:S.mid,s:S.ev.length&&!S.noHist?null:JSON.parse(JSON.stringify(S))};saveMS()}
// Setup sits outside both modes; leaving it returns to the tab it was opened from.
var setBk='';
function homeTab(){return MD=='pm'?'pick':'live'}
function closeSetup(){tab=setBk||homeTab();setBk='';window.scrollTo(0,0)}
function setMode(k){if(k==MD){if(tab=='set')closeSetup();return}setBk='';sel=null;pend=null;warn=false;warn2=false;nm=false;subSt=null;showLog=false;edE=null;pkMsg='';V.tag=false;V.q=null;V.dq=null;vPause();
  if(k=='pm'){MS.md=null;MD='pm';tab='pick'}
  else{var o=MS.md;MD='md';tab='live';
    if(o&&o.mid!=S.mid){var m=H.filter(function(x){return x.mid==o.mid})[0]||o.s;if(m)openMatch(m);else{S.run=false;newMatch(true)}}
    MS.md=null}
  saveMS();window.scrollTo(0,0)}
function pickMatch(mid){pkMsg='';
  if(mid!=S.mid){
    if(S.run&&!follower()){pkMsg='The clock is still running on '+S.teams[0].name+' v '+S.teams[1].name+'. Switch to Match day in Setup (⚙) and pause it or tap Full time, then open another match here.';return}
    var m=H.filter(function(x){return x.mid==mid})[0];if(!m)return;if(!MS.md)stashMd();openMatch(m)}
  tab='vid';if(S.vid&&(S.vid.src=='yt'||V.fileURL))vOpen();window.scrollTo(0,0)}
var GEAR='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-2.82 1.17V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-2.9-1.08l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 3.09 14H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 7.18l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 10 3.09V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 2.82 1.17l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 20.91 10H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';
function modeBar(){var st=tab=='set',pm=MD=='pm',nm=pm?'Analysis':'Match day';
  return'<div class="mbar"><div class="msl'+(pm?' an':'')+'" role="switch" tabindex="0" aria-checked="'+pm+'" aria-label="Analysis mode"'+(st?' data-a="gear" title="Tap to go back to '+nm+', or slide to switch"':' title="Slide to switch to '+(pm?'Match day':'Analysis')+'"')+'><div class="mslh" aria-hidden="true">'+(pm?(S.run?'<i class="rdot"></i>Clock running':'‹ ‹ ‹'):'› › ›')+'</div><div class="mslk"><span>'+(st?'‹ ':'')+nm+'</span></div></div><button data-a="gear" class="gear'+(st?' on':'')+'" aria-label="Setup" title="Setup" aria-pressed="'+st+'">'+GEAR+'</button></div>'}
// Mode slider: drag the handle across to switch. A tap never switches, so a stray touch during a match does nothing.
var msl=null,mslAt=0;
function mslGo(k){setMode(k);save();render()}
app.addEventListener('pointerdown',function(ev){var k=ev.target.closest('.mslk');if(!k||ev.button)return;var w=k.parentNode,t=w.clientWidth-k.offsetWidth-6;
  msl={k:k,w:w,x:ev.clientX,id:ev.pointerId,t:t,o:MD=='pm'?t:0,p:MD=='pm'?t:0,mv:false};scrAt=Infinity;try{k.setPointerCapture(ev.pointerId)}catch(e){}});
app.addEventListener('pointermove',function(ev){if(!msl||ev.pointerId!=msl.id)return;var d=ev.clientX-msl.x;if(!msl.mv){if(Math.abs(d)<6)return;msl.mv=true;msl.w.classList.add('drag')}
  msl.p=Math.max(0,Math.min(msl.t,msl.o+d));msl.k.style.left=msl.p+3+'px';var pm=msl.p>msl.t/2;msl.w.classList.toggle('an',pm);msl.k.firstChild.textContent=pm?'Analysis':'Match day'});
function mslEnd(ev){if(!msl||ev.pointerId!=msl.id)return;var m=msl;msl=null;scrAt=Date.now();if(!m.mv)return;mslAt=Date.now();
  var to=ev.type=='pointercancel'?MD:m.p>m.t/2?'pm':'md';m.w.classList.remove('drag');m.w.classList.toggle('an',to=='pm');m.k.style.left='';if(to==MD){m.k.firstChild.textContent=MD=='pm'?'Analysis':'Match day';return}
  setTimeout(function(){mslGo(to)},160)}
app.addEventListener('pointerup',mslEnd);app.addEventListener('pointercancel',mslEnd);
app.addEventListener('click',function(ev){if(Date.now()-mslAt<350&&ev.target.closest('.msl')){ev.stopImmediatePropagation();ev.preventDefault()}},true);
app.addEventListener('keydown',function(ev){if(!ev.target.classList||!ev.target.classList.contains('msl'))return;var to=ev.key=='ArrowRight'?'pm':ev.key=='ArrowLeft'?'md':'';if(!to)return;ev.preventDefault();ev.stopPropagation();if(to!=MD){mslGo(to);var e=document.querySelector('.msl');if(e)e.focus()}});
// Opening screen: choose a mode. Skipped while a match clock is running and when the page only reloads (such as after an update).
var MQK='gaatracker.chosen',mq=!HP&&!mqSeen();
function mqSeen(){try{return!!sessionStorage.getItem(MQK)}catch(e){return false}}
function mqDone(){mq=false;try{sessionStorage.setItem(MQK,'1')}catch(e){}}
function mdMatch(){var o=MS.md;return MD=='md'||!o?S:o.s||H.filter(function(m){return m.mid==o.mid})[0]||S}
function mqLine(m){if(!m||!m.ev||!m.ev.length)return'';var sc=function(t){var g=0,p=0;m.ev.forEach(function(e){if(e.team!=t)return;if(isG(e.stat))g++;else p+=e.p||0});return tstr({g:g,p:p})};return esc(m.teams[0].name)+' '+sc(0)+' v '+sc(1)+' '+esc(m.teams[1].name)}
function mqView(){var a=mqLine(mdMatch()),b=function(k,ic,t,d,l){return'<button data-a="mqgo" data-v="'+k+'" class="mqb mq-'+k+'"><svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ic+'</svg><span><b>'+t+'</b><span>'+d+'</span>'+(l?'<em>'+l+'</em>':'')+'</span></button>'};
  return'<div class="mq"><h1>What are you doing today?</h1>'+b('md','<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/>','Match day','Log stats live while the game is on',a?'Open match: '+a:'')+b('pm','<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M10 9.2v5.6l4.6-2.8z"/>','Analysis','Review the video, fix and add tags, build playlists','')+'<div class="mut">You can switch any time in Setup, under the ⚙ button.</div></div>'}
function modeCard(){return'<div class="card"><h3>Mode</h3><div class="mode" role="group" aria-label="Mode" style="margin:0"><button data-a="appm" data-v="md" class="'+(MD=='md'?'on':'')+'" aria-pressed="'+(MD=='md')+'">Match day</button><button data-a="appm" data-v="pm" class="'+(MD=='pm'?'on':'')+'" aria-pressed="'+(MD=='pm')+'">Analysis</button></div><div class="mut" style="margin-top:8px">'+(MD=='md'?'Switch to Analysis to review video and tags.':'Switch to Match day to log a game live.')+' Your open match is kept.</div></div>'}
function pickTab(){var L=H.filter(function(m){return m.ev.length});if(S.ev.length&&!L.some(function(x){return x.mid==S.mid}))L.unshift(S);
  var st=function(m){var v=m.vid;return!v?'<span class="vst">No video yet</span>':v.s&&v.s[1]!=null?'<span class="vst ok">Video synced</span>':'<span class="vst mid">Video needs syncing</span>'};
  return'<div class="card"><h3>Pick a match to analyse</h3><div class="mut">Add its video, check the tags from the day, fix any that are wrong and add ones you missed.</div>'+(pkMsg?'<div class="vclip" style="border-color:var(--b)">'+esc(pkMsg)+'</div>':'')+'</div><div class="card">'+(L.length?L.map(function(m){var cur=m.mid==S.mid;return'<div class="ev"><span><b class="t0">'+esc(m.teams[0].name)+'</b> '+mSc(m)+' <b class="t1">'+esc(m.teams[1].name)+'</b><br><span class="mut">'+new Date(m.date||mDate(m)).toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short',year:'numeric'})+' · '+m.ev.length+' tags</span><br>'+st(cur?S:m)+'</span><button data-a="pmo" data-v="'+m.mid+'" class="'+(cur?'on':'')+'">'+(cur?'Continue':'Open')+'</button></div>'}).join(''):'<div class="mut">No matches yet. Log one in Match day and it will be listed here.</div>')+'</div>'}
function pmHead(){var t=S.teams;return'<div class="pmh"><span><b class="t0">'+esc(t[0].name)+'</b> '+mSc(S)+' <b class="t1">'+esc(t[1].name)+'</b></span><button data-a="tab" data-v="pick" class="lnk">Change match</button></div>'}
function offPitch(){var o={};(S.subs||[]).forEach(function(x){if(x.team==S.team){o[x.on]=1;o[x.off]=1}});return Object.keys(o).map(Number).filter(function(n){return S.pitch[S.team].indexOf(n)<0}).sort(function(a,b){return a-b})}
function tagTab(){var h=pmHead();
  if(!S.vid)return h+vCard();
  if(!vShown())return h+'<div class="card"><h3>Add tags from the video</h3><div class="mut" style="margin-bottom:8px">Show the video first. Each tag is timed from it.</div><button data-a="vshow" class="on" style="width:100%">Show video</button></div>';
  h+=vPanel();
  if(vS()[1]==null||!V.ready)return h;
  var T=S.teams,off=offPitch();
  h+='<div class="card tnear"><div class="vlab" style="margin-top:0">Already tagged around here</div><div id="vnear">'+nearHtml()+'</div></div>';
  h+='<div class="card tpick"><div class="row tt" style="margin-top:0">'+T.map(function(t,i){return'<button data-a="team" data-v="'+i+'" class="t'+i+(S.team==i?' on':'')+'">'+esc(t.name)+'</button>'}).join('')+'</div><div class="pitch">'+ROWS.map(function(r){return'<div class="pr">'+r.map(function(n){var pn=S.pitch[S.team][n-1];return'<button class="pb" data-a="pp" data-v="'+n+'"><b class="t'+S.team+'">'+pn+'</b><span>'+esc(T[S.team].players[pn-1]||(pn==1?'GK':' '))+'</span></button>'}).join('')+'</div>'}).join('')+'</div>'+(off.length?'<div class="vlab">Subbed on or off</div><div class="chp" style="margin:0">'+off.map(function(n){return'<button data-a="ppn" data-v="'+n+'">'+esc(pname(S.team,n))+'</button>'}).join('')+'</div>':'')+'<div class="row tev"><button data-a="pp" data-v="0">Team event</button></div></div>';
  var nw=(V.nw||[]).map(vEv).filter(Boolean).slice(-5).reverse();
  return h+'<div class="card tnew"><h3>Just added</h3>'+(nw.length?nw.map(function(e){return evrow(e,1)}).join(''):'<div class="mut">Tap a player when you see something. The video pauses while you pick the stat.</div>')+'</div>'}
// Change an event as a new copy, so a team match keeps the change when phones merge. Trims and lists follow it.
function vMoved(o,n){ylMoved(S.mid,o,n);S.ev.forEach(function(x){if(x.nd!=null&&String(x.nd)==String(o))x.nd=String(n)});Object.keys(dupOk).forEach(function(k){var q=k.split('|'),i=q.indexOf(String(o));if(i>=0){q[i]=String(n);delete dupOk[k];dupOk[q.sort().join('|')]=1}});saveDup();if(S.vid&&S.vid.cl&&S.vid.cl[String(o)]){S.vid.cl[String(n)]=S.vid.cl[String(o)];delete S.vid.cl[String(o)]}if(String(V.cur)==String(o))V.cur=n;if(V.nw)V.nw=V.nw.map(function(x){return String(x)==String(o)?n:x});V.q=null}
function vRetime(e){var c=vClock();if(!c)return;var n=JSON.parse(JSON.stringify(e));n.id=newId();n.dv=DV;n.by=me();n.sec=c.sec;n.per=c.per;S.ev=S.ev.filter(function(x){return x!==e});if(S.tid)S.del=(S.del||[]).concat(String(e.id));S.ev.push(n);S.ev.sort(function(a,b){return(a.per-b.per)||(a.sec-b.sec)||(a.id-b.id)});if(vAt(e)!=null)vShift(e,vAt(n)-vAt(e));vMoved(e.id,n.id);V.end=vRange(n)[1];toast='§Tag moved to '+(n.per<2?'1st ':'2nd ')+fmt(n.sec)}

// ---- Duplicate tags: same team, stat and half within 10s. Shots and puckouts match whoever the player is (one coach may
// have picked the wrong number); other stats come close together, so they need the same player.
var DPK='gaatracker.nodup.v1',DPS=10,dupOpen=false,dupOk=loadDup();
function loadDup(){try{var d=JSON.parse(localStorage.getItem(DPK));return d&&typeof d=='object'&&!Array.isArray(d)?d:{}}catch(e){return{}}}
function saveDup(){try{localStorage.setItem(DPK,JSON.stringify(dupOk))}catch(e){}}
function dupKey(a,b){return[String(a.id),String(b.id)].sort().join('|')}
function isDup(a,b){if(a.team!=b.team||a.stat!=b.stat||(a.per<2)!=(b.per<2)||Math.abs(a.sec-b.sec)>DPS)return false;
  var d=S.stats.filter(function(x){return x.n==a.stat})[0]||{},any=(d.loc||d.po)&&!isDl(d);
  return!!(any||(a.num||0)==(b.num||0)||!a.num||!b.num)}
function dupFind(e){return S.ev.filter(function(x){return isDup(e,x)}).sort(function(a,b){return Math.abs(a.sec-e.sec)-Math.abs(b.sec-e.sec)})[0]}
function dupPairs(){var L=S.ev.slice().sort(function(a,b){return(a.per-b.per)||(a.sec-b.sec)}),o=[];
  for(var i=0;i<L.length;i++)for(var j=i+1;j<L.length;j++){var a=L[i],b=L[j];if((a.per<2)==(b.per<2)&&b.sec-a.sec>DPS)break;if(isDup(a,b)&&String(a.nd)!=String(b.id)&&String(b.nd)!=String(a.id)&&!dupOk[dupKey(a,b)])o.push([a,b])}
  return o}
function dupLine(e){return'<b class="t'+e.team+'">'+esc(S.teams[e.team].name)+'</b> · '+esc(e.stat)+(e.src?' (free)':'')+(vRes(e)?' ('+vRes(e)+')':'')+' · '+esc(pname(e.team,e.num))+' <span class="mut">'+(e.per<2?'1st ':'2nd ')+fmt(e.sec)+'</span>'}
function dupBox(){var d=V.dup;if(!d||tab!='tag')return'';var o=vEv(d.of);if(!o)return'';return'<div class="bd"></div><div class="sheet"><h3>Is this already tagged?</h3><div class="vlab">Already there</div><div>'+dupLine(o)+'</div><div class="vlab">Your new tag</div><div>'+dupLine(d.e)+'</div><div class="sg" style="grid-template-columns:1fr 1fr;margin-top:14px"><button data-a="dsk" class="on">Same one, skip</button><button data-a="dad">Add anyway</button></div></div>'}
function nearHtml(){var c=V.ready&&vClock();if(!c)return'';var L=S.ev.filter(function(e){return(e.per<2)==(c.per<2)&&e.sec>=c.sec-30&&e.sec<=c.sec+15}).sort(function(a,b){return a.sec-b.sec});
  return L.length?L.map(function(e){return'<div>'+dupLine(e)+'</div>'}).join(''):'<div class="mut">Nothing tagged around this moment.</div>'}
setInterval(function(){var el=document.getElementById('vnear');if(!el)return;var h=nearHtml();if(el._h!==h){el._h=h;el.innerHTML=h}},400);
function dupCard(){var P=dupPairs();if(!P.length){dupOpen=false;return''}
  var h='<div class="card dupc"><div class="vrow" style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span><b>'+P.length+' possible duplicate'+(P.length==1?'':'s')+'</b></span><button data-a="dpo" style="flex:none;padding:8px 14px"'+(dupOpen?'':' class="on"')+'>'+(dupOpen?'Close':'Check')+'</button></div>';
  if(!dupOpen)return h+'</div>';
  h+='<div class="mut" style="margin-top:6px">Same stat for the same team within '+DPS+' seconds. Both may be real, so check before deleting.</div>';
  P.slice(0,20).forEach(function(q){h+='<div class="dpr">'+q.map(function(e){var id=esc(String(e.id));return'<div class="ev"><span>'+dupLine(e)+'</span><span style="display:flex;gap:6px;flex:none">'+(S.vid&&vAt(e)!=null?'<button data-a="vcp" data-v="'+id+'">Watch</button>':'')+(canDel(e)?'<button data-a="ddl" data-v="'+id+'">Delete</button>':'')+'</span></div>'}).join('')+'<button data-a="dkb" data-v="'+esc(dupKey(q[0],q[1]))+'" style="width:100%;margin-top:8px">Keep both</button></div>'});
  return h+(P.length>20?'<div class="mut" style="margin-top:8px">Showing the first 20.</div>':'')+'</div>'}
function dupAct(a,v){
  if(a=='dpo')dupOpen=!dupOpen;
  else if(a=='dkb'){dupOk[v]=1;saveDup()}
  else if(a=='ddl'){var e=vEv(v);if(!e||!canDel(e))return true;var k=String(e.id),cl=S.vid&&S.vid.cl&&S.vid.cl[k];S.ev=S.ev.filter(function(x){return x!==e});if(S.tid)S.del=(S.del||[]).concat(k);if(cl)delete S.vid.cl[k];if(String(V.cur)==k){V.cur=null;vPause()}V.q=null;V.ud={e:e,cl:cl,mid:S.mid};toast='Tag deleted: '+e.stat+' at '+fmt(e.sec);clearTimeout(tt);tt=setTimeout(function(){toast='';V.ud=null;softRender()},6000)}
  else if(a=='dsk'||a=='dad'){var d=V.dup;V.dup=null;if(!d)return true;if(a=='dad'){d.e.nd=String(d.of);addEv(d.e,'')}else{toast='§Skipped, already tagged';clearTimeout(tt);tt=setTimeout(function(){toast='';softRender()},3000)}if(d.go)vPlay()}
  else return false;
  return true}
function addEv(e,txt){S.ev.push(e);V.ud=null;if(V.tag)V.nw=(V.nw||[]).concat(e.id);toast=txt||e.stat+' · '+pname(e.team,e.num);clearTimeout(tt);tt=setTimeout(function(){toast='';softRender()},4000)}

// ---- Slow motion ----
function vCtl(){var r=vRNow();return'<div class="row vctl"><button data-a="vsk" data-v="-10">−10s</button><button data-a="vsk" data-v="-2">−2s</button><button data-a="vpp" class="on" id="vppb" aria-label="Play or pause">'+ppIco(vPlaying())+'</button><button data-a="vsk" data-v="2">+2s</button><button data-a="vsk" data-v="10">+10s</button><button data-a="yl-rate" id="vslb" class="'+(r<1?'on':'')+'" title="Slow motion: tap for half speed, quarter speed, then normal">'+vRTxt(r)+'</button></div>'}
function vRTxt(r){return r==1?'Slow':r==.5?'½×':'¼×'}
// YouTube goes back to normal speed when a new video loads, so keep checking.
// Speed saved with a clip: a list of [seconds from the tag, speed], each lasting until the next one or the end of the clip.
// Kept as the third part of the clip's trim ([before, after, speeds, 1 if the length is still the default]).
function vCl(m,e){var c=m.vid&&m.vid.cl;return c&&c[String(e.id)]||null}
function vSetCl(e,r,p){var d=VM().vid,L=vLen();d.cl=d.cl||{};p=p&&p.length?p:null;d.cl[String(e.id)]=r?(p?[r[0],r[1],p]:[r[0],r[1]]):p?[L[0],L[1],p,1]:null}
function vRAt(p,x){var r=1;(p||[]).forEach(function(q){if(q[0]<=x+.01)r=q[1]});return r}
function vRNow(){if(V.rate)return V.rate;var t=vT();if(PP.on){var p=ylGet(PP.id),i=p&&p.items[PP.i];return i&&i.s&&t<=i.b?vRAt(i.s,t):1}
  var e=V.cur!=null&&vEv(V.cur),c=e&&vCl(VM(),e),r=c&&c[2]&&vRange(e);return r&&t>=r[0]-.3&&t<=r[1]?vRAt(c[2],t-vAt(e)):1}
function vSlow(e){var c=vCl(VM(),e),p=c&&c[2],r=p&&vRange(e),t=vAt(e),o=[];if(!r)return'';p.forEach(function(q,i){var a=Math.max(r[0],t+q[0]),b=Math.min(r[1],p[i+1]?t+p[i+1][0]:r[1]);if(q[1]<1&&b>a)o.push(vRTxt(q[1])+' from '+Math.round(a-r[0])+'s to '+Math.round(b-r[0])+'s')});return o.join(', ')}
// Moving a tag in time keeps the slow motion on the same moment of the video.
function vShift(e,d){var c=vCl(S,e);if(d&&c&&c[2])c[2]=c[2].map(function(q){return[Math.round((q[0]-d)*10)/10,q[1]]})}
function vRateTap(){var now=vRNow(),r=now==1?.5:now==.5?.25:1,e=!PP.on&&!V.m&&tab=='vid'&&V.ready&&V.cur!=null&&vEv(V.cur),g=e&&vRange(e),t=vT();
  if(!g||t<g[0]-.3||t>=g[1]){V.rate=r;return vRate()} // watching only: lasts until the next clip
  var c=vCl(S,e),p=(c&&c[2]||[]).slice(),x=Math.round((t-vAt(e))*10)/10,L=V.slT;
  if(L&&L.id==e.id&&Date.now()-L.at<2000&&x>=L.x)x=L.x; // tapping through the speeds counts as one change
  p=p.filter(function(q){return q[0]<x});if(vRAt(p,x)!=r)p.push([x,r]);
  V.slT={id:e.id,at:Date.now(),x:x};V.rate=null;vSetCl(e,vTrim(e),p);vRate()}
function vRate(){var r=vRNow(),b=document.getElementById('vslb');if(b&&b.textContent!=vRTxt(r)){b.textContent=vRTxt(r);b.classList.toggle('on',r<1)}try{if(!V.ready)return;if(V.yt){if(V.yt.getPlaybackRate&&V.yt.getPlaybackRate()!=r)V.yt.setPlaybackRate(r)}else if(V.el&&V.el.playbackRate!=r)V.el.playbackRate=r}catch(e){}}
setInterval(vRate,150);

// ---- Playlists: clips saved from any match with a YouTube video ----
// Each clip carries what it needs to play (video, start, end, names), so players and other coaches don't need the match itself.
// Stored like squads: one row per account or team, with mid -2.
var YK2='gaatracker.playlists.v1',YL=lsGet(YK2)||[],PP={on:false,run:false,id:null,i:0,was:false,wt:0},ylSel=null,ylEd=false,ylAdd=null,ylNm='',ylF={t:'',p:'',s:'',m:''},ylFo=false,ylDq=false,ylW='',ylWs='';
function saveYL(){lsSet(YK2,YL)}
function ylDirty(tid){SY.yld=SY.yld||{};SY.yld[tid||'_']=newId();saveSY();if(AU)setTimeout(syncNow,1500)}
function ylLive(){return isPlayer()?((PL.yl||{})[plCur]||[]):YL.filter(function(p){return!p.del&&(!p.tid||myTeam(p.tid))}).sort(function(a,b){return(b.u||0)-(a.u||0)})}
function ylGet(id){return id=='_all'?plAllP():ylLive().filter(function(p){return p.id==id})[0]}
function ylTouch(p){p.u=Date.now();saveYL();ylDirty(p.tid)}
function ylIn(d,tid){var L=(d&&d.pls)||[],ch=false,push=false;
  L.forEach(function(r){r.tid=tid||null;var i=YL.findIndex(function(q){return q.id==r.id});if(i<0){YL.push(r);ch=true}else if((r.u||0)>(YL[i].u||0)){YL[i]=r;ch=true}else if((YL[i].u||0)>(r.u||0))push=true});
  if(YL.some(function(q){return(q.tid||null)===(tid||null)&&!L.some(function(r){return r.id==q.id})}))push=true;
  if(ch)saveYL();if(push){SY.yld=SY.yld||{};SY.yld[tid||'_']=newId();saveSY()}return ch}
function ylRows(sent,mine,byTeam){Object.keys(sent).forEach(function(k){var tid=k=='_'?null:k,data;if(tid&&!myTeam(tid))return;data={pls:YL.filter(function(q){return(q.tid||null)===tid})};
  if(tid)(byTeam[tid]=byTeam[tid]||[]).push({team_id:tid,mid:-2,data:data,deleted:false});else mine.push({user_id:AU.user.id,mid:-2,data:data,deleted:false})})}
function ylMatches(){var L=H.filter(function(m){return m.mid!=S.mid});L.push(S);return L.filter(function(m){return m.ev&&m.vid&&m.vid.src=='yt'&&m.vid.s&&m.vid.s[1]!=null}).sort(function(a,b){return a.mid-b.mid})}
function ylSnap(m,e){var t=m.vid&&m.vid.src=='yt'?vAtM(m,e):null;if(t==null)return null;var d=m.vid,w=vCl(m,e),c=w&&!w[3]?w:[d.b!=null?d.b:VB,d.a!=null?d.a:VA],n=(m.teams[e.team].players||[])[e.num-1];
  var o={k:m.mid+'|'+e.id,v:d.id,a:Math.round(Math.max(0,t-c[0])*10)/10,b:Math.round((t+c[1])*10)/10,st:e.stat,r:vRes(e),fr:e.src?1:0,w:e.num?(n?'#'+e.num+' '+n:'#'+e.num):'Team',t:e.team,tn:m.teams[e.team].name,vs:m.teams[1-e.team].name,d:mDate(m)};if(w&&w[2])o.s=w[2].map(function(q){return[Math.round((t+q[0])*10)/10,q[1]]});return o}
function ylFresh(it){var q=it.k.split('|'),m=String(S.mid)==q[0]?S:H.filter(function(x){return String(x.mid)==q[0]})[0],e=m&&(m.ev||[]).filter(function(x){return String(x.id)==q[1]})[0];return e&&ylSnap(m,e)||it}
function ylRefresh(p){if(isPlayer()||!p)return;var n=p.items.map(ylFresh);if(stab(n)!==stab(p.items)){p.items=n;ylTouch(p)}}
function ylMoved(mid,o,n){var a=mid+'|'+o;YL.forEach(function(p){if(!p.del&&p.items.some(function(i){return i.k==a})){p.items.forEach(function(i){if(i.k==a)i.k=mid+'|'+n});ylTouch(p)}})}
function ylLen(L){return fmt(L.reduce(function(a,i){return a+Math.max(0,i.b-i.a)},0))}
function ylN(n){return n+' clip'+(n==1?'':'s')}
function ylPut(p,items){var had={},n=0;p.items.forEach(function(i){had[i.k]=1});items.forEach(function(i){if(i&&!had[i.k]){had[i.k]=1;p.items.push(i);n++}});if(n)ylTouch(p);return n}
function ylNew(name){var p={id:'p'+newId(),name:name,tid:null,pl:0,items:[],u:Date.now()};YL.push(p);saveYL();ylDirty(null);return p}
function ylSay(t){toast='§'+t;clearTimeout(tt);tt=setTimeout(function(){toast='';softRender()},3500)}
// The playlist borrows the video box; Review and Add tags get their own video back afterwards.
function ylTab(){return isPlayer()?plTab=='yl'&&PP.id!='_all'||plTab=='cl'&&plAll:MD=='pm'&&tab=='yl'}
function curVid(){var p=PP.on&&ylGet(PP.id),it=p&&p.items[PP.i];return it?{src:'yt',id:it.v}:VM().vid}
function ylGo(){var p=ylGet(PP.id),it=p&&p.items[PP.i];if(!it){PP.run=false;vPause();return}
  if(!PP.on){PP.was=V.open;PP.wt=vT();PP.on=true}
  V.q=null;V.err='';V.rate=null;PP.run=true;V.end=it.b;V.qt=Date.now();var b=vBox(),k='yt:'+it.v,at=PP.i,id=PP.id;
  if(V.yt&&V.ready&&/^yt:/.test(b.getAttribute('data-k')||'')){V.open=true;if(b.getAttribute('data-k')!=k){b.setAttribute('data-k',k);V.yt.loadVideoById({videoId:it.v,startSeconds:it.a});return}vSeek(it.a);vPlay();return}
  vOpen();vWhenReady(function(){if(!PP.on||PP.i!=at||PP.id!=id)return;V.qt=Date.now();vSeek(it.a);vPlay()})}
function ylClose(){if(!PP.on)return;V.rate=null;var was=PP.was,t=PP.wt;PP.on=false;PP.run=false;V.open=false;var b=vBox();vPause();b.innerHTML='';b.setAttribute('data-k','');V.ready=false;V.yt=null;V.el=null;V.err='';
  if(was&&VM().vid&&(MD=='pm'||isPlayer())){vOpen();vWhenReady(function(){if(!PP.on)vSeek(t)})}}
function ylVidOk(){var p=ylGet(PP.id),it=p&&p.items[PP.i];try{return!!it&&(!V.yt.getVideoUrl||V.yt.getVideoUrl().indexOf(it.v)>=0)}catch(e){return true}}
function ylNext(){var p=ylGet(PP.id);if(p&&PP.i<p.items.length-1){PP.i++;ylGo()}else{PP.run=false;vPause()}}
setInterval(function(){if(!PP.on||!PP.run||!V.ready||!V.yt||Date.now()-(V.qt||0)<900||!ylVidOk())return;var end=false;try{end=V.yt.getPlayerState()===0}catch(e){}if(end||vT()>=V.end){ylNext();render()}},300);
function ylPanel(p){var it=p.items[PP.i];if(!it)return'';return'<div class="card vpan vpanel">'+(V.err?'<div class="mut" style="color:var(--b)">'+esc(V.err)+'</div>':'')+'<div class="vrow"><b id="vtm">'+vTimeTxt()+'</b></div>'+vCtl()+'<div class="vrow vqr"><span class="ylnow"><b class="t'+it.t+'">'+esc(it.w)+'</b> · '+esc(it.st)+'</span><span class="row" style="margin:0"><button data-a="yl-prev"'+(PP.i?'':' disabled')+' aria-label="Previous clip">◀</button><button data-a="yl-next"'+(PP.i<p.items.length-1?'':' disabled')+'>Next</button></span></div></div>'}
function ylRow(p,it,i){var on=PP.on&&PP.id==p.id&&PP.i==i;return'<div class="ylr"><button class="vci'+(on?' on':'')+'" data-a="yl-play" data-v="'+i+'"><span class="vcw"><b class="t'+it.t+'">'+esc(it.w)+'</b> <span class="mut">v '+esc(it.vs)+' · '+plDate(it.d)+'</span></span><span class="vrs'+(it.r=='lost'?' bad':'')+'">'+esc(it.st)+(it.fr?' (free)':'')+(it.r?' '+dlw(it.r):'')+'</span><span class="vct mut">'+Math.round(it.b-it.a)+'s</span></button>'+(ylEd?'<span class="ylm"><button data-a="yl-up" data-v="'+i+'"'+(i?'':' disabled')+' aria-label="Move up">▲</button><button data-a="yl-dn" data-v="'+i+'"'+(i<p.items.length-1?'':' disabled')+' aria-label="Move down">▼</button><button data-a="yl-rm" data-v="'+i+'" aria-label="Remove from playlist">✕</button></span>':'')+'</div>'}
function ylView(){var ro=isPlayer(),p=ylSel&&ylGet(ylSel);if(!p){ylSel=null;return ylListView(ro)}
  var n=p.items.length,h=(PP.on&&PP.id==p.id?ylPanel(p):'')+'<div class="card vclips"><div class="ylh"><button data-a="yl-back" class="lnk">← All playlists</button>'+(ro?'':'<button data-a="yl-ed" class="lnk">'+(ylEd?'Done editing':'Edit')+'</button>')+'</div>';
  h+=ylEd?'<label for="ylrn">Name</label><input id="ylrn" maxlength="60" value="'+esc(p.name)+'">':'';
  h+=vSum(esc(p.name),(ro?(p.pl==2?'For you, from your coach':'From your coach'):ylWho(p))+' · '+ylLen(p.items),n,'<button data-a="yl-play" data-v="0" class="on"'+(n?'':' disabled')+'>'+ppIco(0,1)+'Play all</button>');
  if(!ro&&!ylEd)h+='<div class="row" style="margin-top:8px"><button data-a="yl-fo">'+(ylFo?'Close':'+ Add clips from any match')+'</button></div>'+(ylFo?ylForm(p):'');
  if(!ro&&!ylEd&&p.tid&&!p.pl&&ylNames(p).length&&SY.ylp>1)h+='<div class="vclip" style="margin-top:8px"><div class="mut" style="margin-bottom:6px">Not shared yet. Tap <b>Edit</b> to remove clips first if you want to.</div><button data-a="yl-sh" class="on" style="width:100%">Share with '+esc(ylNames(p).join(', '))+'</button></div>';
  if(ylEd)h+=ylShare(p);
  h+='<div class="vcl" style="margin-top:8px">'+(n?p.items.map(function(it,i){return ylRow(p,it,i)}).join(''):'<div class="mut">'+(ro?'No clips in this playlist.':'No clips yet. Add them from any match above, or open a clip in Review and tap <b>+ Playlist</b>.')+'</div>')+'</div>';
  return h+'</div>'}
function ylListView(ro){var L=ylLive(),h='<div class="card">';
  if(!ro)h+='<h3>Playlists</h3><div class="mut">Collect clips from any match with a YouTube video, such as every lost puckout this season, and play them one after another.</div><label for="ylnm">New playlist</label><div class="row" style="margin-top:0"><input id="ylnm" maxlength="60" placeholder="e.g. Lost puckouts" value="'+esc(ylNm)+'" style="flex:2"><button data-a="yl-new" class="on">Create</button></div>';
  else h+='<h3>Playlists from your coach</h3>';
  h+=L.map(function(p){return'<div class="ev"><span><b>'+esc(p.name)+'</b><br><span class="mut">'+ylN(p.items.length)+' · '+ylLen(p.items)+(ro?(p.pl==2?' · <b>For you</b>':''):' · '+ylWho(p))+'</span></span><button data-a="yl-open" data-v="'+esc(p.id)+'">Open</button></div>'}).join('');
  if(!L.length)h+='<div class="mut" style="margin-top:10px">No playlists yet.</div>';return h+'</div>'+(ro?'':ylForCard())}
// Who gets a team playlist: pl 0 = coaches only, 1 = all players, 2 = the players in p.to.
function ylPl(tid){return(((SY.cp||{})[tid]||{}).players||[]).filter(function(x){return x.status=='approved'}).sort(function(a,b){return a.name.localeCompare(b.name)})}
function ylNames(p){var to=p.to||[];return ylPl(p.tid).filter(function(x){return to.indexOf(x.user_id)>=0}).map(function(x){return x.name})}
function ylWho(p){if(!p.tid)return'Only you';var n=p.pl==2?ylNames(p):[];return esc((myTeam(p.tid)||{}).name||'Team')+(p.pl==1?' and all players':n.length>2?' and '+n.length+' players':n.length?' and '+esc(n.join(', ')):' coaches')}
function ylForWho(){var o=[];(AU&&SY.ylp>1?SY.teams||[]:[]).forEach(function(t){ylPl(t.id).forEach(function(x){o.push([t.id+'|'+x.user_id,x.name+((SY.teams||[]).length>1?' ('+t.name+')':'')])})});return o}
function ylForClips(){var q=ylW.split('|'),pl=ylPl(q[0]).filter(function(x){return x.user_id==q[1]})[0],o=[];if(!pl)return o;ylMatches().forEach(function(m){if(m.tid!=q[0])return;m.ev.slice().sort(function(a,b){return(a.per-b.per)||(a.sec-b.sec)}).forEach(function(e){if(nk((m.teams[e.team].players||[])[e.num-1])==nk(pl.name)){var x=ylSnap(m,e);if(x)o.push(x)}})});return o}
function ylForCard(){var W=ylForWho();if(!W.length)return'';if(!W.some(function(x){return x[0]==ylW})){ylW='';ylWs=''}var C=ylW?ylForClips():[],Q={};C.forEach(function(i){Q[i.st]=(Q[i.st]||0)+1});if(ylWs&&!Q[ylWs])ylWs='';var n=ylWs?Q[ylWs]:C.length;
  return'<div class="card"><h3>Playlist for one player</h3><div class="mut">Gathers their clips from every team match. They see it only when you share it.</div><div class="vfl"><label for="ylw">Player<select id="ylw"><option value="">Choose a player</option>'+W.map(function(x){return'<option value="'+esc(x[0])+'"'+(x[0]==ylW?' selected':'')+'>'+esc(x[1])+'</option>'}).join('')+'</select></label><label for="ylws">Stat<select id="ylws"'+(ylW?'':' disabled')+'><option value="">All stats'+(ylW?' ('+C.length+')':'')+'</option>'+Object.keys(Q).sort().map(function(k){return'<option value="'+esc(k)+'"'+(k==ylWs?' selected':'')+'>'+esc(k)+' ('+Q[k]+')</option>'}).join('')+'</select></label></div><div class="row" style="margin-top:8px"><button data-a="yl-for" class="on"'+(n?'':' disabled')+'>'+(!ylW||n?'Make a playlist for this player':'No clips of them yet')+'</button></div></div>'}
function ylShare(p){var T=AU?(SY.teams||[]):[],h='<div class="vlab">Who can see it</div>';
  if(!T.length)h+='<div class="mut">Only you. Join or create a team to share playlists with other coaches.</div>';
  else h+='<div class="chp" style="margin-top:0"><button data-a="yl-tid" data-v="" class="'+(p.tid?'':'on')+'">Only me</button>'+T.map(function(t){return'<button data-a="yl-tid" data-v="'+t.id+'" class="'+(p.tid==t.id?'on':'')+'">'+esc(t.name)+' coaches</button>'}).join('')+'</div>'+(p.tid&&SY.ylp?'<div class="vlab">Players</div><div class="chp" style="margin-top:0">'+[[0,'No players'],[1,'All players']].concat(SY.ylp>1?[[2,'Chosen players']]:[]).map(function(x){return'<button data-a="yl-pl" data-v="'+x[0]+'" class="'+((p.pl||0)==x[0]?'on':'')+'" aria-pressed="'+((p.pl||0)==x[0])+'">'+x[1]+'</button>'}).join('')+'</div>'+(p.pl==2?(ylPl(p.tid).length?'<div class="vlab">Tap who should get it</div><div class="chp" style="margin-top:0">'+ylPl(p.tid).map(function(x){var on=(p.to||[]).indexOf(x.user_id)>=0;return'<button data-a="yl-to" data-v="'+x.user_id+'" class="'+(on?'on':'')+'" aria-pressed="'+on+'">'+(on?'✓ ':'')+esc(x.name)+'</button>'}).join('')+'</div><div class="mut">'+(ylNames(p).length?'Only they see it, and they see every clip in it.':'Nobody gets it until you choose someone.')+'</div>':'<div class="mut">No players have joined this team yet. Share the player code in Teams.</div>'):''):'')+(p.pl==1&&p.tid?'<div class="mut">Every approved player on the team sees all of these clips and the names on them, whatever your other clip settings are.</div>':'');
  return h+(ylDq?'<div class="vclip" style="border-color:var(--b);margin-top:8px"><div style="margin-bottom:6px">Delete this playlist'+(p.tid?' for every coach':'')+'? The tags and videos stay.</div><div class="row" style="margin-top:0"><button data-a="yl-dn0">Keep it</button><button data-a="yl-dy" style="color:var(--b);border-color:var(--b)">Delete playlist</button></div></div>':'<div style="margin-top:8px"><button data-a="yl-dq" class="lnk" style="color:var(--b)">Delete playlist</button></div>')}
function ylFind(){var f=ylF,o=[],q=f.s.split('|');ylMatches().forEach(function(m){if(f.m&&String(m.mid)!=f.m)return;vSo(m,m.ev).sort(function(a,b){return(a.per-b.per)||(a.sec-b.sec)}).forEach(function(e){
  if(f.t&&nk(m.teams[e.team].name)!=f.t)return;if(f.p&&nk((m.teams[e.team].players||[])[e.num-1])!=f.p)return;if(f.s&&(e.stat!=q[0]||q[1]&&vRes(e)!=q[1]))return;var s=ylSnap(m,e);if(s)o.push(s)})});return o}
function ylForm(p){var M=ylMatches();if(!M.length)return'<div class="mut" style="margin-top:8px">No matches with a synced YouTube video yet. Add one in Review first. Video files on your device can\'t be used in playlists.</div>';
  var T={},P={},Q={};M.forEach(function(m){if(ylF.m&&String(m.mid)!=ylF.m)return;m.ev.forEach(function(e){if(vAtM(m,e)==null)return;var t=m.teams[e.team],k=nk(t.name);T[k]=t.name;if(ylF.t&&ylF.t!=k)return;var n=(t.players||[])[e.num-1];if(n)P[nk(n)]=n;Q[e.stat]=e.stat;var r=vRes(e);if(r)Q[e.stat+'|'+r]=e.stat+', '+r})});
  if(ylF.t&&!T[ylF.t])ylF.t='';if(ylF.p&&!P[ylF.p])ylF.p='';if(ylF.s&&!Q[ylF.s])ylF.s='';
  var sel=function(id,l,all,o,v){return'<label for="'+id+'">'+l+'<select id="'+id+'"><option value="">'+all+'</option>'+Object.keys(o).map(function(k){return[k,o[k]]}).sort(function(a,b){return a[1].localeCompare(b[1])}).map(function(x){return'<option value="'+esc(x[0])+'"'+(x[0]==v?' selected':'')+'>'+esc(x[1])+'</option>'}).join('')+'</select></label>'},mo='<label for="ylf_m">Match<select id="ylf_m"><option value="">All matches ('+M.length+')</option>'+M.slice().reverse().map(function(m){return'<option value="'+m.mid+'"'+(String(m.mid)==ylF.m?' selected':'')+'>'+esc(m.teams[0].name)+' v '+esc(m.teams[1].name)+' · '+plDate(mDate(m))+'</option>'}).join('')+'</select></label>';
  var had={};p.items.forEach(function(i){had[i.k]=1});var F=ylFind(),N=F.filter(function(i){return!had[i.k]});
  return'<div class="vfl">'+sel('ylf_s','Stat','All stats',Q,ylF.s)+sel('ylf_t','Team','Both teams',T,ylF.t)+sel('ylf_p','Player','All players',P,ylF.p)+mo+'</div><div class="row" style="margin-top:8px"><button data-a="yl-fa" class="on"'+(N.length?'':' disabled')+'>'+(N.length?'Add '+ylN(N.length):F.length?'All '+F.length+' already added':'No clips match')+'</button></div>'}
function ylBox(){if(!ylAdd||!(MD=='pm'&&tab=='vid'))return'';var L=ylLive();return'<div class="bd" data-a="yl-ax"></div><div class="sheet"><h3>Add '+ylN(ylAdd.length)+' to a playlist</h3>'+(L.length?'<div class="sg" style="grid-template-columns:1fr">'+L.map(function(p){return'<button data-a="yl-at" data-v="'+esc(p.id)+'">'+esc(p.name)+' <span class="mut">'+ylN(p.items.length)+'</span></button>'}).join('')+'</div>':'')+'<label for="ylnm">New playlist</label><input id="ylnm" maxlength="60" placeholder="e.g. Lost puckouts" value="'+esc(ylNm)+'"><div class="row"><button data-a="yl-ax">Cancel</button><button data-a="yl-an" class="on">Create and add</button></div></div>'}
function ylAct(a,v){if(a.slice(0,3)!='yl-')return false;var ro=isPlayer(),p=ro&&plTab=='cl'?ylGet('_all'):ylSel&&ylGet(ylSel);
  if(a=='yl-rate'){vRateTap();return true}
  if(a=='yl-open'){ylSel=v;ylEd=false;ylFo=false;ylDq=false;ylRefresh(ylGet(v));window.scrollTo(0,0);return true}
  if(a=='yl-back'){ylClose();ylSel=null;ylEd=false;ylFo=false;return true}
  if(a=='yl-play'){if(p&&p.items[+v]){PP.id=p.id;PP.i=+v;ylGo();if(!isWide())setTimeout(function(){window.scrollTo({top:0,behavior:'smooth'})},0)}return true}
  if(a=='yl-next'){ylNext();return true}
  if(a=='yl-prev'){if(PP.i>0){PP.i--;ylGo()}return true}
  if(ro)return true;
  var nm=ylNm.trim();
  if(a=='yl-new'){if(!nm){ylSay('Give the playlist a name first');return true}ylNm='';ylSel=ylNew(nm).id;ylEd=false;ylFo=true;ylDq=false}
  else if(a=='yl-for'){var fc=ylForClips().filter(function(i){return!ylWs||i.st==ylWs}),fq=ylW.split('|'),fp=ylPl(fq[0]).filter(function(x){return x.user_id==fq[1]})[0];if(!fp||!fc.length)return true;
    var fn={id:'p'+newId(),name:(fp.name+': '+(ylWs||'all clips')).slice(0,60),tid:fq[0],pl:0,to:[fq[1]],items:fc,u:Date.now()};YL.push(fn);ylTouch(fn);ylSel=fn.id;ylEd=false;ylFo=false;ylDq=false;ylW='';ylWs='';window.scrollTo(0,0)}
  else if(a=='yl-one'){var e=vEv(V.cur),s=e&&ylSnap(S,e);if(s){ylAdd=[s];ylNm=''}}
  else if(a=='yl-all'){ylAdd=vClips().map(function(e){return ylSnap(S,e)}).filter(Boolean);ylNm='';if(!ylAdd.length)ylAdd=null}
  else if(a=='yl-ax')ylAdd=null;
  else if(a=='yl-at'||a=='yl-an'){if(a=='yl-an'&&!nm){ylSay('Give the playlist a name first');return true}var q=a=='yl-an'?ylNew(nm):ylGet(v);if(q&&ylAdd){var n=ylPut(q,ylAdd);ylSay(n?ylN(n)+' added to '+q.name:'Already in '+q.name)}ylAdd=null;ylNm=''}
  else if(!p)return true;
  else if(a=='yl-ed'){ylEd=!ylEd;ylFo=false;ylDq=false}
  else if(a=='yl-fo')ylFo=!ylFo;
  else if(a=='yl-fa'){var k=ylPut(p,ylFind());ylSay(ylN(k)+' added');ylFo=false}
  else if(a=='yl-up'||a=='yl-dn'){var i=+v,j=a=='yl-up'?i-1:i+1;if(!p.items[j])return true;var x=p.items[i];p.items[i]=p.items[j];p.items[j]=x;if(PP.on&&PP.id==p.id){if(PP.i==i)PP.i=j;else if(PP.i==j)PP.i=i}ylTouch(p)}
  else if(a=='yl-rm'){var r=+v;p.items.splice(r,1);if(PP.on&&PP.id==p.id){if(PP.i==r)ylClose();else if(PP.i>r)PP.i--}ylTouch(p)}
  else if(a=='yl-dq')ylDq=true;
  else if(a=='yl-dn0')ylDq=false;
  else if(a=='yl-dy'){ylClose();p.del=1;p.items=[];ylTouch(p);ylSel=null;ylEd=false;ylDq=false}
  else if(a=='yl-pl'){p.pl=+v;ylTouch(p)}
  else if(a=='yl-to'){var to=(p.to||[]).slice(),ti=to.indexOf(v);if(ti>=0)to.splice(ti,1);else to.push(v);p.to=to;ylTouch(p)}
  else if(a=='yl-sh'){p.pl=2;ylTouch(p);ylSay('Shared with '+ylNames(p).join(', '))}
  else if(a=='yl-tid'){if((p.tid||'')==v)return true;ylClose(); // a copy moves to the new group; the old one is marked deleted for everyone who had it
    var c=JSON.parse(JSON.stringify(p));c.id='p'+newId();c.tid=v||null;c.pl=0;delete c.to;c.u=Date.now();p.del=1;p.items=[];ylTouch(p);YL.push(c);ylTouch(c);ylSel=c.id}
  return true}
app.addEventListener('input',function(ev){if(ev.target.id=='ylnm')ylNm=ev.target.value});
app.addEventListener('change',function(ev){var id=ev.target.id||'';if(id=='ylw'){ylW=ev.target.value;ylWs='';return render()}if(id=='ylws'){ylWs=ev.target.value;return render()}if(/^ylf_/.test(id)){ylF[id.slice(4)]=ev.target.value;render()}
  if(id=='ylrn'){var p=ylGet(ylSel),n=ev.target.value.trim();if(p&&n&&n!=p.name){p.name=n;ylTouch(p)}}});


// ---- Pattern alerts: match day only, kept on this device ----
var AK2='gaatracker.alerts.v1',AR=lsGet(AK2)||{on:true,L:[
  {id:1,on:1,t:0,k:'row',s:'Puckout',r:'lost',n:3},{id:2,on:1,t:0,k:'row',s:'Wide',r:'',n:3},{id:4,on:1,t:1,k:'row',s:'*',r:'',n:3},{id:5,on:1,t:0,k:'dry',s:'',r:'',n:1,m:10}]};
var AL=lsGet(AK2+'.log')||{mid:0,act:{},log:[],at:{}},alShow=[],alN=null;
function saveAR(){lsSet(AK2,AR)}
function alPl(s){var q={'Block/hook':'blocks/hooks','Free won':'frees won','Free conceded':'frees conceded','Turnover for':'turnovers for','Turnover against':'turnovers against'};if(q[s])return q[s];s=s.toLowerCase();return/y$/.test(s)?s.slice(0,-1)+'ies':/s$/.test(s)?s:s+'s'}
function alShot(n){var x=S.stats.filter(function(q){return q.n==n})[0];return!!(x&&x.loc&&!x.po&&!isDl(x))}
function alTxt(r,n){if(r.k=='dry')return'no score for '+n+' minutes';var w=r.s=='*'?'scores':alPl(r.s);w=r.r?dlw(r.r)+' '+n+' '+w:n+' '+w;return w+(r.k=='row'?' in a row':' in '+r.m+' minutes')}
function alHit(e,r){return e.team==r.t&&(r.s=='*'?e.p>0||isG(e.stat):e.stat==r.s)&&(!r.r||vRes(e)==dlw(r.r))}
function alGrp(e,r){return r.s=='*'?e.p>0||isG(e.stat):r.r?e.team==r.t&&e.stat==r.s&&!!vRes(e):e.team==r.t&&alShot(e.stat)}
function alVal(r,E){
  if(r.k=='dry'){if(!S.run)return null;var s=sinceScore(r.t),q=Math.floor((s===null?S.sec:s)/60/r.m);return q>=1?{k:r.id+':'+q,n:q*r.m}:null}
  if(r.k=='min'){var c=E.filter(function(e){return alHit(e,r)&&(e.per<2)==(S.per<2)&&e.sec>S.sec-r.m*60}).length;return c>=r.n?{k:r.id+':'+Math.floor(c/r.n),n:c}:null}
  var n=0,f=null;for(var i=E.length-1;i>=0;i--){if(!alGrp(E[i],r))continue;if(!alHit(E[i],r))break;n++;f=E[i].id}
  return n>=r.n?{k:r.id+':'+f+':'+Math.floor(n/r.n),n:n}:null}
function alTick(){
  if(MD!='md'||isPlayer())return;var nw=AL.mid!=S.mid||AL.seed;if(AL.mid!=S.mid)AL={mid:S.mid,act:{},log:[],at:{}};AL.seed=0;
  var E=S.ev.slice().sort(function(a,b){return(a.per-b.per)||(a.sec-b.sec)||(a.id-b.id)}),act={},fire=[];
  AR.L.forEach(function(r){if(!r.on||!alOk(r))return;if(r.k=='dry'&&!S.run)Object.keys(AL.act).forEach(function(k){if(k.indexOf(r.id+':')==0)act[k]=1});var x=alVal(r,E);if(!x)return;act[x.k]=1;if(AL.act[x.k]||nw||!AR.on||S.ft)return;if(r.k=='min'&&Date.now()-(AL.at[x.k]||0)<120000)return;AL.at[x.k]=Date.now();fire.push(S.teams[r.t].name+': '+alTxt(r,x.n))});
  var ch=nw||stab(act)!==stab(AL.act);AL.act=act;
  if(fire.length){fire.forEach(function(t){AL.log.push({t:t,sec:S.sec,per:S.per});alShow.push({t:t,at:Date.now()})});alShow=alShow.slice(-3);if(navigator.vibrate)try{navigator.vibrate([80,60,80])}catch(e){}softRender()}
  if(ch||fire.length)lsSet(AK2+'.log',AL)}
function alPaint(){if(HP)return;var b=document.getElementById('albn');alShow=alShow.filter(function(x){return Date.now()-x.at<15000});var h=MD=='md'&&!mq&&tab!='set'&&tab!='login'&&!isPlayer()?alShow.map(function(x){return'<div>⚠ '+esc(x.t)+'</div>'}).join(''):'';
  if(!b){if(!h)return;b=document.createElement('div');b.id='albn';b.setAttribute('role','status');b.addEventListener('click',function(){alShow=[];alPaint()});document.body.appendChild(b)}
  if(b._h!==h){b._h=h;b.innerHTML=h?'<div class="alt">'+h+'</div><button aria-label="Dismiss alert">✕</button>':'';b.style.display=h?'':'none'}}
setInterval(function(){alTick();alPaint()},1000);
function alLive(){if(AL.mid!=S.mid||!AL.log.length)return'';return'<div class="card"><h3>Pattern alerts</h3>'+AL.log.slice(-4).reverse().map(function(x){return'<div class="ev"><span>'+esc(x.t)+'</span><span class="mut" style="flex:none">'+(x.per<2?'1st ':'2nd ')+fmt(x.sec)+'</span></div>'}).join('')+'</div>'}
// Only stats that Match day can log.
function alOk(r){return r.k=='dry'||r.s=='*'||isSimple({n:r.s})}
function alWhat(){var o=[];S.stats.filter(isSimple).forEach(function(s){if(s.po){o.push([s.n+'|lost',alPl(s.n)+' lost'],[s.n+'|won',alPl(s.n)+' won'])}else if(isDl(s))o.push([s.n+'|lost',alPl(s.n)+' lost'],[s.n+'|won',alPl(s.n)+' won']);else o.push([s.n+'|',alPl(s.n)])});return[['*|','scores'],['dry|','no score']].concat(o)}
function alCard(){var h='<div class="card"><h3>Pattern alerts</h3><div class="vrow" style="display:flex;gap:10px;align-items:center"><span class="mut" style="flex:1">On match day, a banner shows when a pattern keeps happening. Kept on this device.</span><button data-a="al-all" class="'+(AR.on?'on':'')+'" style="flex:none">'+(AR.on?'On':'Off')+'</button></div>';
  if(!AR.on)return h+'</div>';
  h+=AR.L.filter(alOk).map(function(r){return'<div class="ev"><span><b class="t'+r.t+'">'+esc(S.teams[r.t].name)+'</b> '+esc(alTxt(r,r.k=='dry'?r.m:r.n))+'</span><span style="display:flex;gap:6px;flex:none"><button data-a="al-on" data-v="'+r.id+'" class="'+(r.on?'on':'')+'" aria-pressed="'+!!r.on+'">'+(r.on?'On':'Off')+'</button><button data-a="al-rm" data-v="'+r.id+'" aria-label="Remove alert">✕</button></span></div>'}).join('');
  if(!alN)return h+'<div class="row"><button data-a="al-new">+ Add an alert</button></div></div>';
  var s=alN.w.split('|'),row=s[0]=='*'||!!s[1]||alShot(s[0]),opt=function(v,l,c){return'<option value="'+esc(String(v))+'"'+(String(v)==String(c)?' selected':'')+'>'+esc(String(l))+'</option>'},rg=function(L,c,f){return L.map(function(x){return opt(x,f?f(x):x,c)}).join('')};if(!row&&alN.k=='row')alN.k='min';
  h+='<div class="vclip" style="margin-top:10px"><div class="vfl"><label for="aln_t">Team<select id="aln_t">'+opt(0,S.teams[0].name,alN.t)+opt(1,S.teams[1].name,alN.t)+'</select></label><label for="aln_w">Pattern<select id="aln_w">'+alWhat().map(function(x){return opt(x[0],x[1],alN.w)}).join('')+'</select></label>';
  if(s[0]!='dry')h+='<label for="aln_n">How many<select id="aln_n">'+rg([2,3,4,5,6,7,8,10],alN.n)+'</select></label><label for="aln_k">When<select id="aln_k">'+(row?opt('row','in a row',alN.k):'')+opt('min','within a time',alN.k)+'</select></label>';
  if(s[0]=='dry'||alN.k=='min')h+='<label for="aln_m">Minutes<select id="aln_m">'+rg([3,5,8,10,15,20],alN.m)+'</select></label>';
  return h+'</div><div class="row"><button data-a="al-x">Cancel</button><button data-a="al-ok" class="on">Add alert</button></div></div></div>'}
function alAct(a,v){if(a.slice(0,3)!='al-')return false;var r=AR.L.filter(function(x){return String(x.id)==v})[0];
  if(a=='al-all')AR.on=!AR.on;
  else if(a=='al-on'&&r)r.on=r.on?0:1;
  else if(a=='al-rm')AR.L=AR.L.filter(function(x){return x!==r});
  else if(a=='al-new')alN={t:0,w:'Puckout|lost',k:'row',n:3,m:5};
  else if(a=='al-x')alN=null;
  else if(a=='al-ok'&&alN){var s=alN.w.split('|'),d=s[0]=='dry';AR.L.push({id:newId(),on:1,t:+alN.t,k:d?'dry':alN.k,s:d?'':s[0],r:s[1]||'',n:d?1:+alN.n,m:+alN.m});alN=null}
  saveAR();AL.seed=1;return true}
app.addEventListener('change',function(ev){var id=ev.target.id||'';if(alN&&/^aln_/.test(id)){alN[id.slice(4)]=ev.target.value;render()}});

// ---- Match video (optional): YouTube link or a file on this phone, synced to the match clock ----
function VM(){return V.m||S}
var V={m:null,open:false,tag:false,ready:false,yt:null,el:null,q:null,qi:0,end:0,add:false,msg:'',err:'',fileURL:null,f:{t:-1,s:'',p:''}},VB=8,VA=4;
function vBox(){var b=document.getElementById('vbox');if(!b){b=document.createElement('div');b.id='vbox';b.style.display='none';b.addEventListener('click',function(ev){if(ev.target.closest('[data-a="vcl"]')){if(PP.on){ylClose();return render()}V.open=false;V.tag=false;V.q=null;vPause();render()}});document.body.insertBefore(b,app)}return b}
function ytId(u){u=String(u||'').trim();var m=u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/))([\w-]{11})/);if(m)return m[1];return/^[\w-]{11}$/.test(u)?u:null}
var ytQ=[];function ytLoad(cb){if(window.YT&&YT.Player)return cb();ytQ.push(cb);if(ytQ.length>1)return;window.onYouTubeIframeAPIReady=function(){var q=ytQ;ytQ=[];q.forEach(function(f){f()})};var s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';s.onerror=function(){ytQ=[];V.err='Couldn\'t load YouTube. Check your connection and try again.';render()};document.head.appendChild(s)}
function vOpen(){var d=curVid();if(!d)return;V.open=true;V.err='';var b=vBox(),k=d.src=='yt'?'yt:'+d.id:'file:'+(V.fileURL||'');if(b.getAttribute('data-k')==k)return;b.setAttribute('data-k',k);V.ready=false;V.yt=null;V.el=null;V.q=null;
  if(d.src=='yt'){b.innerHTML='<div class="vwrap"><div id="vyt"></div></div><div class="vstrip"><span>Match video</span><button data-a="vcl" class="vhide">✕ Hide video</button></div>';ytLoad(function(){if(!document.getElementById('vyt'))return;V.yt=new YT.Player('vyt',{videoId:d.id,playerVars:{playsinline:1,rel:0},events:{onReady:function(){V.ready=true;render()},onError:function(){V.err='YouTube wouldn\'t play this video. Check it is Unlisted or Public, not Private.';render()}}})})}
  else if(V.fileURL){b.innerHTML='<div class="vwrap"><video id="vfl" playsinline controls preload="metadata" src="'+V.fileURL+'"></video></div><div class="vstrip"><span>Match video</span><button data-a="vcl" class="vhide">✕ Hide video</button></div>';V.el=document.getElementById('vfl');V.el.addEventListener('loadedmetadata',function(){V.ready=true;render()})}
  else b.innerHTML=''}
function vReset(){V.rate=null;PP.on=false;PP.run=false;V.dup=null;V.ud=null;V.m=null;V.cur=null;V.open=false;V.tag=false;V.q=null;V.add=false;V.ready=false;V.yt=null;V.el=null;V.f={t:-1,s:'',p:''};var b=document.getElementById('vbox');if(b){b.innerHTML='';b.setAttribute('data-k','');b.style.display='none'}}
function vShown(){if(PP.on)return!!(V.open&&ylTab());if(!V.m&&MD!='pm')return false;if(V.m)return!!(V.open&&V.m.vid&&isPlayer()&&plTab=='cl');return!!(V.open&&S.vid&&!isPlayer()&&(tab=='tag'||tab=='vid'))}
function isWide(){return innerWidth>=900&&innerWidth>innerHeight}
window.addEventListener('resize',function(){vVis()});
function vVis(){var b=document.getElementById('vbox');var wv=!!(b&&vShown()&&b.innerHTML&&isWide());document.body.classList.toggle('wv',wv);document.body.classList.toggle('fit',wv&&(isPlayer()||V.tag&&tab=='tag'||tab=='vid'||tab=='yl'));document.body.classList.toggle('fitv',wv&&(isPlayer()||tab=='vid'||tab=='yl'));document.body.classList.toggle('fitp',wv&&(isPlayer()||tab=='yl'));if(!b)return;var on=!!vShown();if(!on&&b.style.display!='none')vPause();b.style.display=on&&b.innerHTML?'':'none'}
function vT(){try{if(!V.ready)return 0;if(V.yt)return V.yt.getCurrentTime()||0;if(V.el)return V.el.currentTime||0}catch(e){}return 0}
function vSeek(t){t=Math.max(0,t);try{if(V.yt)V.yt.seekTo(t,true);else if(V.el)V.el.currentTime=t}catch(e){}}
function vPlay(){try{if(V.yt)V.yt.playVideo();else if(V.el)V.el.play().catch(function(){})}catch(e){}}
function vPause(){try{if(V.yt&&V.ready)V.yt.pauseVideo();else if(V.el)V.el.pause()}catch(e){}}
function ppIco(on,sm){var z=sm?14:20;return'<svg width="'+z+'" height="'+z+'" viewBox="0 0 20 20" aria-hidden="true" style="vertical-align:-'+(sm?2:4)+'px'+(sm?';margin-right:6px':'')+'">'+(on?'<rect x="4" y="3" width="4.5" height="14" rx="1" fill="currentColor"/><rect x="11.5" y="3" width="4.5" height="14" rx="1" fill="currentColor"/>':'<path d="M5 3l12 7-12 7z" fill="currentColor"/>')+'</svg>'}
setInterval(function(){var b=document.getElementById('vppb');if(!b)return;var on=!!vPlaying();if(b._on!==on){b._on=on;b.innerHTML=ppIco(on);b.setAttribute('aria-label',on?'Pause':'Play')}},300);
function vPlaying(){try{if(V.yt)return V.yt.getPlayerState()==1;if(V.el)return!V.el.paused}catch(e){}return false}
function vS(){return(VM().vid&&VM().vid.s)||{}}
function vLen(){var d=VM().vid||{};return[d.b!=null?d.b:VB,d.a!=null?d.a:VA]}
function vTrim(e){var c=vCl(VM(),e);return c&&!c[3]?c:null}
function vRange(e){var t=vAt(e);if(t==null)return null;var r=vTrim(e)||vLen();return[Math.max(0,t-r[0]),t+r[1]]}
function vEv(id){return VM().ev.filter(function(x){return String(x.id)==String(id)})[0]}
function vAt(e){var s=vS();if(e.per<2)return s[1]!=null?s[1]+e.sec:null;return s[2]!=null?s[2]+(e.sec-1800):null}
function vClock(){var s=vS(),t=vT();if(s[2]!=null&&t>=s[2])return{per:2,sec:Math.round(1800+t-s[2])};if(s[1]!=null)return{per:1,sec:Math.max(0,Math.round(t-s[1]))};return null}
function vTimeTxt(){if(PP.on){var yp=ylGet(PP.id),yi=yp&&yp.items[PP.i];return yi?'Clip '+(PP.i+1)+' of '+yp.items.length+' · '+fmt(Math.max(0,vT()-yi.a)):''}var c=vClock();return c?(c.per==1?'1st half ':'2nd half ')+fmt(c.sec):'Video '+fmt(vT())}
function vSyncTxt(){var s=vS();return s[1]==null?'Not synced yet':s[2]==null?'1st half synced':'Both halves synced'}
function vPanel(){if(!VM().vid)return'';var d=VM().vid,s=vS(),h='<div class="card vpan vpanel">';
  if(d.src=='file'&&!V.fileURL)return h+'<h3>Match video</h3><div class="mut" style="margin-bottom:8px">Open the video file for this match again'+(d.name?' (<b>'+esc(d.name)+'</b>)':'')+'. Files stay on this device, so they need opening once each time.</div><label class="fbtn">Choose video file<input type="file" id="vfile" accept="video/*"></label><div class="row"><button data-a="vcl">Hide</button></div></div>';
  if(V.err)h+='<div class="mut" style="color:var(--b);margin-bottom:6px">'+esc(V.err)+'</div>';
  if(!V.ready&&!V.err)h+='<div class="mut">Loading video…</div>';
  h+=voBox()+'<div class="vrow"><b id="vtm">'+vTimeTxt()+'</b>'+(V.tag&&kbHas()?'<button data-a="kbt" class="kbb'+(KB.show?' on':'')+'" aria-pressed="'+KB.show+'">⌨ Keys</button>':'')+'<span class="mut">'+vSyncTxt()+'</span></div>';
  h+=''+vCtl()+'';
  if(V.q)h+='<div class="vrow vqr"><span>Playing clip <b>'+(V.qi+1)+'</b> of '+V.q.length+'</span><span class="row" style="margin:0"><button data-a="vqn">Next</button><button data-a="vqs">Stop</button></span></div>';
  var ce=V.cur!=null&&vEv(V.cur),cr=ce&&vRange(ce);
  var nb=function(k,l){return'<button data-a="vcn" data-v="'+k+'">'+l+'</button>'};
  if(cr)h+='<div class="vclip vced"><div class="vrow"><span class="vcw"><b class="t'+ce.team+'">'+esc(pname(ce.team,ce.num))+'</b> · '+esc(ce.stat)+' <span class="mut">'+fmt(cr[0])+' to '+fmt(cr[1])+' · '+Math.round(cr[1]-cr[0])+'s'+(vTrim(ce)?' ✂':'')+(vSlow(ce)?' · '+vSlow(ce):'')+'</span></span></div>'+(!V.m&&canDel(ce)?(V.dq==ce.id?'<div class="vcac"><span>Delete this tag?</span><button data-a="vdn">Keep it</button><button data-a="vdy" style="color:var(--b);border-color:var(--b)">Delete tag</button></div>':'<div class="vcac"><button data-a="eed" data-v="'+ce.id+'">Edit tag</button><button data-a="vmv">Move to this moment</button>'+(S.vid&&S.vid.src=='yt'?'<button data-a="yl-one">+ Playlist</button>':'')+'<button data-a="vdq">Delete</button><button data-a="vcx">Done</button></div>'):'<div class="vcac"><button data-a="vcx">Done</button></div>')+'<div class="vtr"><div>'+nb('s-1','−1s')+'<button data-a="vcs">Clip starts here</button>'+nb('s1','+1s')+'</div><div>'+nb('e-1','−1s')+'<button data-a="vce">Clip ends here</button>'+nb('e1','+1s')+'</div>'+(vTrim(ce)?'<button data-a="vcr">Reset</button>':'')+(vSlow(ce)?'<button data-a="vsc">Clear slow</button>':'')+'</div></div>';
  else if(tab=='vid'&&s[1]!=null)h+='<div class="vced vhint mut">Pick a clip from the list to watch, trim, edit or move it.</div>';
  h+='<div class="row vsyn"><button data-a="vs1"'+(s[1]!=null?' class="on"':'')+'>Throw-in is here'+(s[1]!=null?' ✓':'')+'</button><button data-a="vs2"'+(s[2]!=null?' class="on"':'')+'>2nd half starts here'+(s[2]!=null?' ✓':'')+'</button></div>';
  if(s[1]==null)h+='<div class="mut" style="margin-top:6px">Play the video to the throw-in and tap <b>Throw-in is here</b>, then do the same at the start of the 2nd half. That links every stat to its moment in the video.</div>';
  return h+'</div>'}
function videoTab(){return pmHead()+(S.vid&&vShown()?vPanel():'')+dupCard()+vCard()+(S.vid&&vS()[1]!=null?'':log())}
function vClips(){var f=V.f;return vSo(VM(),VM().ev.filter(function(e){return vAt(e)!=null&&(f.t<0||e.team==f.t)&&(!f.s||e.stat==f.s)&&(!f.p||f.p==e.team+':'+e.num)}))}
function vSo(m,L){var st=(m.stats||S.stats).map(function(x){return x.n});return L.slice().sort(function(a,b){var i=st.indexOf(a.stat),j=st.indexOf(b.stat);if(i<0)i=99;if(j<0)j=99;return(i-j)||((a.per||1)-(b.per||1))||(a.sec-b.sec)})}
function vRes(e){return e.res?(e.res=='won'?'won':'lost'):e.ret?(e.ret=='retained'?'won':'lost'):''}
function vCol(n){n=String(n).toLowerCase();return/^goal/.test(n)?'#8a7400':/^point/.test(n)?'#57606a':/^wide/.test(n)?'#e5484d':'#1f6feb'}
function vRows(m,L,showTeam,pn){var out='',last=null;L.forEach(function(e){if(e.stat!==last){last=e.stat;var k=L.filter(function(x){return x.stat===e.stat}).length;out+='<div class="vgh"><span class="vbg" style="background:'+vCol(e.stat)+'">'+esc(e.stat)+'</span> <span class="mut">'+k+' clip'+(k==1?'':'s')+'</span></div>'}var r=vRange(e),q=vRes(e);
  out+='<button class="vci'+(String(V.cur)==String(e.id)?' on':'')+'" data-a="vcp" data-v="'+esc(String(e.id))+'"><span class="vcw"><b class="t'+e.team+'">'+esc(pn(e))+'</b>'+(showTeam?' <span class="mut">'+esc(m.teams[e.team].name)+'</span>':'')+'</span>'+(e.src?'<span class="vrs">free</span>':'')+(q?'<span class="vrs'+(q=='lost'?' bad':'')+'">'+q+'</span>':'')+'<span class="vct mut">'+(e.per<2?'1st ':'2nd ')+fmt(e.sec)+' · '+(vTrim(e)?'✂ ':'')+((vCl(m,e)||[])[2]?'slow ':'')+Math.round(r[1]-r[0])+'s</span></button>'});return out}
function vSum(who,stat,n,btn){return'<div class="vsum"><div><b>'+who+'</b><div>'+stat+' · '+n+' clip'+(n==1?'':'s')+'</div></div>'+(btn||'')+'</div>'}

function vCard(){
  if(!VM().vid)return'<div class="card"><h3>Match video</h3><div class="mut" style="margin-bottom:8px">Add the match video, then line it up with the throw-in. Every tag from the day becomes a clip you can check, and you can add new ones as you watch.'+(tab=='tag'?' To fix a tag without a video, go to Review.':' The tags below can be fixed without a video.')+'</div><div class="row" style="margin-top:0"><button data-a="vadd">Add video</button></div></div>';
  var s=vS(),f=V.f,h='<div class="card vclips">';
  h+=(vShown()?'':'<div class="row" style="margin-top:0"><button data-a="vshow" class="on">Show video</button></div>');
  if(s[1]==null)return h+'<div class="mut" style="margin-top:8px">Not synced yet. Show the video, play it to the throw-in and tap <b>Throw-in is here</b>. Then every stat becomes a clip.</div>'+vRm()+'</div>';
  var tev=VM().ev.filter(function(e){return vAt(e)!=null&&(f.t<0||e.team==f.t)}),cnt={};tev.forEach(function(e){cnt[e.stat]=(cnt[e.stat]||0)+1});
  var ch=function(a,v,on,l){return'<button data-a="'+a+'" data-v="'+esc(String(v))+'" class="'+(on?'on':'')+'">'+l+'</button>'};
  h+='<div class="seg" role="group" aria-label="Team">'+ch('vft',-1,f.t<0,'Both teams')+VM().teams.map(function(t,i){return ch('vft',i,f.t==i,esc(t.name))}).join('')+'</div>';
  var pl={};tev.forEach(function(e){if(e.num)pl[e.team+':'+e.num]=1});
  h+='<div class="vfl"><label for="vfp">Player<select id="vfp"><option value="">Whole team (all players)</option>'+Object.keys(pl).sort(function(a,b){var x=a.split(':'),y=b.split(':');return(x[0]-y[0])||(x[1]-y[1])}).map(function(k){var x=k.split(':');return'<option value="'+k+'"'+(f.p==k?' selected':'')+'>'+esc(VM().teams[+x[0]].name)+' · '+esc(pname(+x[0],+x[1]))+'</option>'}).join('')+'</select></label>';
  var pev=tev.filter(function(e){return!f.p||f.p==e.team+':'+e.num}),pc={};pev.forEach(function(e){pc[e.stat]=(pc[e.stat]||0)+1});
  h+='<label for="vfs">Stat<select id="vfs"><option value="">All stats ('+pev.length+')</option>'+VM().stats.filter(function(x){return pc[x.n]||f.s==x.n}).map(function(x){return'<option value="'+esc(x.n)+'"'+(f.s==x.n?' selected':'')+'>'+esc(x.n)+' ('+(pc[x.n]||0)+')</option>'}).join('')+'</select></label></div>';
  var cl=vClips(),miss=VM().ev.filter(function(e){return vAt(e)==null}).length,fp=f.p&&f.p.split(':');
  var who=fp?'<span class="t'+fp[0]+'">'+esc(pname(+fp[0],+fp[1]))+'</span> <span class="mut">('+esc(VM().teams[+fp[0]].name)+')</span>':f.t<0?'Both teams':'<span class="t'+f.t+'">'+esc(VM().teams[f.t].name)+'</span> · whole team';
  h+=vSum(who,f.s?esc(f.s):'All stats',cl.length,'<button data-a="vqa" class="on"'+(cl.length?'':' disabled')+'>'+ppIco(0,1)+'Play all</button>');
  h+='<div class="vcl" style="margin-top:8px">'+(cl.length?vRows(VM(),cl,!fp,function(e){return pname(e.team,e.num)}):'<div class="mut">No clips match.</div>')+'</div>';
  h+='<div class="vset"><button data-a="vso" class="lnk">Clip length: '+vLen()[0]+'s before, '+vLen()[1]+'s after '+(V.so?'▴':'▾')+'</button>'+(V.so?'<div class="mut" style="margin:6px 0 0">For clips you haven\'t trimmed.</div><div class="row vlen" style="margin-top:4px"><button data-a="vln" data-v="b-1">−</button><span><b>'+vLen()[0]+'s</b> before</span><button data-a="vln" data-v="b1">+</button><button data-a="vln" data-v="a-1">−</button><span><b>'+vLen()[1]+'s</b> after</span><button data-a="vln" data-v="a1">+</button></div><div class="mut" style="margin:6px 0">To change one clip, play it and use the trim box under the video.</div>':'')+'</div>'+(miss?'<div class="mut" style="margin-top:6px">'+miss+' stat'+(miss==1?'':'s')+' from the 2nd half need'+(miss==1?'s':'')+' the 2nd half synced.</div>':'');
  if(VM().vid.src=='yt'&&cl.length)h+='<div class="vset"><button data-a="yl-all" class="lnk">Add '+(cl.length==1?'this clip':'these '+cl.length+' clips')+' to a playlist</button></div>';
  return h+vRm()+'</div>'}
function vRm(){if(V.rmq)return'<div class="vclip" style="border-color:var(--b)"><div style="margin-bottom:6px">Remove this video from the match? Your stats stay. Sync points and clip trims are cleared.'+(VM().vid.src=='yt'?' The video stays on YouTube.':'')+'</div><div class="row" style="margin-top:0"><button data-a="vrn">Keep it</button><button data-a="vry" style="color:var(--b);border-color:var(--b)">Remove video</button></div></div>';return'<div class="mut vrmv">'+(VM().vid.src=='yt'?'YouTube video':'Video file '+esc(VM().vid.name||''))+' · <button class="lnk" data-a="vrm">Remove video</button></div>'}
function vAddBox(){if(!V.add)return'';return'<div class="bd" data-a="vax"></div><div class="sheet"><h3>Add match video</h3><label for="vurl">YouTube link (Unlisted is fine)</label><input id="vurl" inputmode="url" autocomplete="off" placeholder="https://youtu.be/..." value="'+esc(V.url||'')+'">'+(V.msg?'<div class="mut" style="color:var(--b);margin-top:6px">'+esc(V.msg)+'</div>':'')+'<div class="row"><button data-a="vok" class="on">Use this link</button></div><div class="mut" style="margin:14px 0 6px">Or a video saved on this device. It opens straight from here and is never uploaded.</div><label class="fbtn">Choose video file<input type="file" id="vfile" accept="video/*"></label><div class="row"><button data-a="vax">Cancel</button></div></div>'}
// V.q can be cleared while the video is still loading (another button tapped), so check it first.
function vPlayClip(){if(!V.q)return;var e=vEv(V.q[V.qi]),r=e&&vRange(e);if(!r){V.qi++;if(V.qi<V.q.length)return vPlayClip();V.q=null;return}V.cur=e.id;V.rate=null;vSeek(r[0]);V.end=r[1];V.qt=Date.now();vPlay()}
function vAct(a,v){if(a=='vso'){V.so=!V.so;return true}
  if(a=='vadd'){V.add=true;V.msg='';V.url=''}
  else if(a=='vax')V.add=false;
  else if(a=='vok'){var el=document.getElementById('vurl'),u=el?el.value:'',id=ytId(u);V.url=u;if(!id){V.msg='That doesn\'t look like a YouTube link. Copy it from Share in the YouTube app.';return true}VM().vid={src:'yt',id:id,s:(VM().vid&&VM().vid.id==id&&VM().vid.s)||{}};V.add=false;vOpen()}
  else if(a=='vshow')vOpen();
  else if(a=='vmic'){voStart();return true}
  else if(a=='vcl'){if(PP.on){ylClose();return true}V.open=false;V.tag=false;V.q=null;vPause()}
  else if(a=='vrm')V.rmq=true;
  else if(a=='vrn')V.rmq=false;
  else if(a=='vry'){V.rmq=false;vReset();delete S.vid;toast='§Video removed'}
  else if(a=='vsk'){V.q=null;vSeek(vT()+(+v))}
  else if(a=='vpp'){if(vPlaying())vPause();else vPlay();setTimeout(render,150)}
  else if(a=='vs1'||a=='vs2'){if(!V.ready)return true;VM().vid.s=VM().vid.s||{};VM().vid.s[a=='vs1'?1:2]=Math.round(vT()*10)/10;toast='§'+(a=='vs1'?'Throw-in':'2nd half start')+' set at video '+fmt(vT())}
  else if(a=='vdq')V.dq=V.cur;
  else if(a=='vdn')V.dq=null;
  else if(a=='vdy'){var e=vEv(V.cur);if(e&&canDel(e)){S.ev=S.ev.filter(function(x){return x!==e});if(S.tid)S.del=(S.del||[]).concat(String(e.id));if(S.vid.cl)delete S.vid.cl[String(e.id)];toast='§Tag deleted'}V.dq=null;V.cur=null;V.q=null;vPause()}
  else if(a=='vmv'){var e=vEv(V.cur);if(!e||!V.ready||!canDel(e))return true;vRetime(e)}
  else if(a=='vln'){var k=v[0],d=+v.slice(1),L=vLen();VM().vid.b=L[0];VM().vid.a=L[1];VM().vid[k]=Math.max(k=='b'?0:1,Math.min(60,VM().vid[k]+d))}
  else if(a=='vcs'||a=='vce'){var e=vEv(V.cur),t=e&&vAt(e);if(!e||t==null||!V.ready)return true;var r=vTrim(e)||vLen(),now=vT();var st=t-r[0],en=t+r[1];if(a=='vcs'){st=now;if(en<=st+1)en=st+5}else{en=now;if(st>=en-1)st=en-5}st=Math.max(0,st);vSetCl(e,[Math.round((t-st)*10)/10,Math.round((en-t)*10)/10],(vCl(S,e)||[])[2]);V.end=en;toast='§'+'Clip '+(a=='vcs'?'start':'end')+' set · '+Math.round(en-st)+'s long'}
  else if(a=='vcn'){var e=vEv(V.cur),t=e&&vAt(e);if(!e||t==null)return true;var r=(vTrim(e)||vLen()).slice(),d=+v.slice(1);if(v[0]=='s'){r[0]=Math.min(t,Math.max(-(r[1]-1),r[0]-d))}else{r[1]=Math.max(-(r[0]-1),r[1]+d)}r=[Math.round(r[0]*10)/10,Math.round(r[1]*10)/10];vSetCl(e,r,(vCl(S,e)||[])[2]);var st=t-r[0],en=t+r[1];V.end=en;if(V.ready){vSeek(v[0]=='s'?st:Math.max(st,en-3));vPlay()}}
  else if(a=='vcr'||a=='vsc'){var e=vEv(V.cur);if(e){if(a=='vcr')vSetCl(e,null,(vCl(S,e)||[])[2]);else{vSetCl(e,vTrim(e),null);V.rate=null;V.slT=null}}}
  else if(a=='vft'){V.f.t=+v;V.f.s='';V.f.p=''}
  else if(a=='vcx'){V.cur=null;V.rate=null;V.q=null;V.dq=null}else if(a=='vfs')V.f.s=v;
  else if(a=='vqa'){var cl=vClips();if(!cl.length)return true;vOpen();V.q=cl.map(function(e){return e.id});V.qi=0;vWhenReady(vPlayClip)}
  else if(a=='vqn'){if(V.q){V.qi++;if(V.qi<V.q.length)vPlayClip();else{V.q=null;vPause()}}}
  else if(a=='vqs'){V.q=null;vPause()}
  else if(a=='vcp'){var e=VM().ev.filter(function(x){return String(x.id)==v})[0];if(!e)return true;var r=vRange(e);vOpen();V.q=null;V.dq=null;V.cur=e.id;V.rate=null;vWhenReady(function(){vSeek(r[0]);vPlay()});setTimeout(function(){window.scrollTo({top:0,behavior:'smooth'})},0)}
  else return false;
  if(toast&&toast[0]=='§'){clearTimeout(tt);tt=setTimeout(function(){toast='';softRender()},3000)}
  return true}
function vWhenReady(f){var n=0;(function go(){if(V.ready)return f();if(++n<60)setTimeout(go,250)})()}
setInterval(function(){if(!V.open||!V.ready)return;var el=document.getElementById('vtm');if(el)el.textContent=vTimeTxt();if(V.q&&Date.now()-(V.qt||0)>900&&vT()>=V.end){V.qi++;if(V.qi<V.q.length)vPlayClip();else{V.q=null;vPause()}render()}},300);
function fmt(s){s=Math.floor(s);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function isG(n){return String(n).toLowerCase()=='goal'}
function tally(t,num){var g=0,p=0;S.ev.forEach(function(e){if(e.team==t&&(num==null||e.num==num)){if(isG(e.stat))g++;else p+=e.p}});return{g:g,p:p,tot:g*3+p}}
function tstr(x){return x.g+'-'+String(x.p).padStart(2,'0')}
function pname(t,n){return n==0?'Team':'#'+n+(S.teams[t].players[n-1]?' '+S.teams[t].players[n-1]:'')}
function tot(t){return S.ev.filter(function(e){return e.team==t}).reduce(function(a,e){return a+e.p},0)}
var pendR=false;
function typing(){var a=document.activeElement;return!!(a&&app.contains(a)&&(a.tagName=='TEXTAREA'||a.tagName=='SELECT'||(a.tagName=='INPUT'&&!/^(checkbox|radio|file|button)$/i.test(a.type))))}
function bgRender(){if(typing()){pendR=true;rSync();return}pendR=false;softRender()}
// Refreshes the person didn't ask for: wait until they stop scrolling, and leave the page alone if nothing changed.
var scrAt=0,softT=0,softR=false,appH=null;
['scroll','wheel','touchmove'].forEach(function(n){document.addEventListener(n,function(){scrAt=Date.now()},{capture:true,passive:true})});
function softRender(){clearTimeout(softT);if(Date.now()-scrAt<250){softT=setTimeout(softRender,120);return}softR=true;try{render()}finally{softR=false}}
function setApp(h){if(softR&&h===appH)return;appH=h;app.innerHTML=h}
// Scrolling areas inside the page, put back where they were after each redraw.
var SCR=['.tc-vid','.tc-yl .vclips','.dupc','.vpanel','#vnear','.kbk','.sw'],scrTab='';
function scrGet(){var o=[];SCR.forEach(function(q){document.querySelectorAll(q).forEach(function(e,i){if(e.scrollTop||e.scrollLeft)o.push([q,i,e.scrollTop,e.scrollLeft])})});return o}
function scrPut(o,same){o.forEach(function(x){if(!same&&x[0]!='.kbk')return;var e=document.querySelectorAll(x[0])[x[1]];if(e){if(e.scrollTop!=x[2])e.scrollTop=x[2];if(e.scrollLeft!=x[3])e.scrollLeft=x[3]}})}
app.addEventListener('focusout',function(){setTimeout(function(){if(pendR&&!typing())bgRender()},50)});
function render(){
  var sc=scrGet(),st0=scrTab;var q=function(c){return document.querySelector(c)},tlE=q('.tls'),tlY=tlE?tlE.scrollTop:0,shE=q('.sheet'),vcE=q('.vcl'),vcY=vcE?vcE.scrollTop:0,rpE=q('.rep'),rpY=rpE?rpE.querySelector('.repin').scrollTop:0,shY=shE?shE.scrollTop:0,shK=shE?String(shE.querySelector('h3')&&shE.querySelector('h3').textContent).replace(/\d+/g,''):null;try{renderX()}finally{var vc2=q('.vcl');if(vc2&&vcY)vc2.scrollTop=vcY;vVis();scrTab=[tab,stSub,stM,stH,plTab,plSub,S.mid].join();scrPut(sc,scrTab==st0);var r2=q('.rep');if(rpE&&r2&&r2.getAttribute('data-k')==rpE.getAttribute('data-k'))r2.parentNode.replaceChild(rpE,r2);var r3=q('.rep');if(r3&&rpY&&rpE&&(r3.getAttribute('data-k')||'').split('|').slice(0,2).join()==(rpE.getAttribute('data-k')||'').split('|').slice(0,2).join())r3.querySelector('.repin').scrollTop=rpY;var t2=q('.tls');if(t2&&tlY)t2.scrollTop=tlY;var s2=q('.sheet');document.documentElement.classList.toggle('shon',!!(s2||q('.rep')));if(s2&&shY&&String(s2.querySelector('h3')&&s2.querySelector('h3').textContent).replace(/\d+/g,'')==shK)s2.scrollTop=shY}}
function renderX(){
  if(PP.on&&(!ylTab()||!ylGet(PP.id)))ylClose();
  if((tab=='live'||tab=='lu'||tab=='tms')&&MD!='md'){MD='md';MS.md=null;saveMS()}
  V.tag=!!(MD=='pm'&&tab=='tag'&&S.vid&&vS()[1]!=null&&V.open);document.body.classList.toggle('anl',MD=='pm'&&!mq&&!isPlayer()&&tab!='login');
  if(HP){tab='live';setApp(updBar()+hpView());return}
  var tabs=modeTabs();
  if(locked())tab='login';
  if(tab=='login'){setApp(updBar()+loginView());return}
  if(SY.onb==2&&((SY.teams||[]).length||SY.role||isPlayer())){SY.onb=1;saveSY()}
  if(!isPlayer()&&AU&&SY.onb&&!(SY.teams||[]).length&&!SY.role){setApp(updBar()+onbView());return}
  if(isPlayer()){setApp(plView()+(toast&&!sel?'<div class="toast"><span>'+esc(toast.replace(/^§/,''))+'</span></div>':'')+dlaBox());return}
  if(mq){setApp(updBar()+mqView());return}
  setApp(updBar()+modeBar()+(tab=='set'?'<div class="seth"><h2>Setup</h2><button data-a="gear">Done</button></div>':'<div class="tabs">'+tabs.map(function(t){return'<button data-a="tab" data-v="'+t[0]+'" class="'+(tab==t[0]?'on':'')+(t[0]=='live'?' lv':'')+'">'+(t[0]=='live'?'● ':'')+t[1]+'</button>'}).join('')+'</div>')+'<div class="tc tc-'+tab+(tab=='yl'?' tc-vid':'')+'">'+({live:live,pick:pickTab,tag:tagTab,log:log,an:statsTab,vid:videoTab,yl:ylView,hist:histView,lu:lineupsTab,tms:yourTeams,set:setup}[tab])()+'</div>'+sheet()+warnBox()+warn2Box()+nmBox()+subBox()+logBox()+ldBox()+hDelBox()+upBox()+dlaBox()+vAddBox()+teamBox()+adminBox()+repBox()+sqBox()+clkBox()+ftBox()+edBox()+dupBox()+ylBox()+kbBox()+hlBox()+(toast&&!sel?'<div class="toast"><span>'+esc(toast.replace(/^§/,''))+'</span>'+(toast[0]=='§'?'':'<button data-a="undo">Undo</button>')+'</div>':''));
}
function live(){
  var tn=S.tid&&myTeam(S.tid),T=S.teams,h=(tn?'<div class="mut" style="text-align:center;margin:-4px 0 8px">Team match · <b>'+esc(tn.name)+'</b></div>':'')+hlLive()+'<div class="card"><div class="board">';
  [0,1].forEach(function(i){var x=tally(i);h+=(i==1?'<div><div id="clk"'+(follower()?'':' data-a="cset" role="button" title="Tap to set the time"')+'>'+fmt(S.sec)+'</div><div class="mut">'+hn(S.per)+'</div></div>':'')+'<div><div class="tn t'+i+'">'+esc(T[i].name)+'</div><div class="sc t'+i+'">'+tstr(x)+'</div><div class="tot">'+x.tot+' pts</div><div class="tot" id="sl'+i+'" style="font-variant-numeric:tabular-nums">'+sinceTxt(i)+'</div></div>'});
  h+='</div>'+clockCtl()+(matchOver()?'<div class="row"><button data-a="ftn" class="on" style="padding:14px 6px;font-weight:700">Start a new match</button>'+(S.ev.length?'<button data-a="ftv" style="padding:14px 6px;font-weight:700">Review this match</button>':'')+'</div>':'')+'</div>';
  h+='<div class="card"><div class="row tt" style="margin-top:0">'+T.map(function(t,i){return'<button data-a="team" data-v="'+i+'" class="t'+i+(S.team==i?' on':'')+'">'+(i?'← ':'')+esc(t.name)+(i?'':' →')+'</button>'}).join('')+'</div>'+poStrip()+'<div class="pitch">'+ROWS.map(function(r){return'<div class="pr">'+r.map(function(n){var pn=S.pitch[S.team][n-1],x=tally(S.team,pn),nm=T[S.team].players[pn-1];return'<button class="pb" data-a="pp" data-v="'+n+'"><b class="t'+S.team+'">'+pn+'</b><span>'+esc(nm||(pn==1?'GK':' '))+'</span>'+((x.g||x.p)?'<em>'+tstr(x)+'</em>':'')+cards(S.team,pn)+'</button>'}).join('')+'</div>'}).join('')+'</div><div class="row"><button data-a="pp" data-v="0">Team event</button><button data-a="sub">Substitution</button></div></div>';
  h+='<div class="card"><h3>Latest</h3>'+(S.ev.length?S.ev.slice(-4).reverse().map(function(e){return evrow(e)}).join('')+'<div class="row"><button data-a="undo">Undo last</button><button data-a="lg">All events ('+S.ev.length+')</button></div>':'<div class="mut">Tap a player to log their first stat.</div>')+'</div>';
  h+=alLive()+timeline();
  return h;
}
function stBtns(){
  var own=hlOwn(),mine=[],their=[],b=function(i){var s=S.stats[i],w=own&&own[s.n];return'<button data-a="st" data-v="'+i+'" class="'+(s.p?'on':'')+'">'+esc(s.n)+(s.p?' <span class="mut">+'+s.p+'</span>':'')+(w?'<br><span class="mut">'+esc(w)+'</span>':'')+kbBadge(s.n)+'</button>'},g=function(L){return L.length?'<div class="sg">'+L.map(b).join('')+'</div>':''};
  stOrder().forEach(function(i){(own&&own[S.stats[i].n]?their:mine).push(i)});
  if(!their.length)return g(mine);
  return(mine.length?g(mine):'<div class="mut">The helpers are logging these stats.</div>')+(hlAll?'<div class="mut" style="margin:12px 0 6px">Helpers have these. Only log one if they missed it.</div>'+g(their):'<div class="row"><button data-a="hlall">Show all stats</button></div>')}
function sheet(){
  if(sel==null)hlAll=0;
  if(sel==null||(tab!='live'&&tab!='tag'))return'';
  if(pend!=null){var ps=S.stats[pend];if(ps.po)return poSheet(ps);if(isDl(ps))return dlSheet(ps);return'<div class="bd" data-a="close"></div><div class="sheet"><h3><span class="t'+S.team+'">'+esc(S.teams[S.team].name)+'</span> · '+esc(pname(S.team,sel))+' · '+esc(ps.n)+'</h3>'+dirBan()+'<div class="mut">Tap where it was taken.</div><div class="chp" style="margin:8px 0 0"><button data-a="fr" data-v="0" class="'+(fr?'':'on')+'">Open play</button><button data-a="fr" data-v="1" class="'+(fr?'on':'')+'">Free</button></div>'+pitch(dirArrow(),1)+'<div class="row"><button data-a="back">Back</button><button data-a="skip">Skip location</button></div></div>'}
  return'<div class="bd" data-a="close"></div><div class="sheet"><h3><span class="t'+S.team+'">'+esc(S.teams[S.team].name)+'</span> · '+esc(pname(S.team,sel))+'</h3>'+stBtns()+'<div class="row"><button data-a="close">Cancel</button></div></div>';
}
function evrow(e,del){return'<div class="ev"><span><b class="t'+e.team+'">'+esc(S.teams[e.team].name)+'</b> · '+esc(pname(e.team,e.num))+' · '+esc(e.stat)+(e.src?' (free)':'')+(e.res?' ('+e.res+(e.how?', '+HOW[e.how]:'')+')':'')+(e.ret?' ('+dlw(e.ret)+(e.how?', '+HOW[e.how]:'')+')':'')+(e.x!=null?' · mapped':'')+'<br><span class="mut">'+hn(e.per)+' · '+fmt(e.sec)+'</span></span>'+(del&&canDel(e)?'<span style="display:flex;gap:6px;flex:none"><button data-a="eed" data-v="'+e.id+'">Edit</button><button data-a="del" data-v="'+e.id+'">Delete</button></span>':'')+'</div>'}
function log(){return'<div class="card"><h3>All events ('+S.ev.length+')</h3>'+(S.ev.length?S.ev.slice().reverse().map(function(e){return evrow(e,1)}).join(''):'<div class="mut">Nothing logged yet.</div>')+'</div>'+subLog()}
function cnt(t,stat,num,per){return S.ev.filter(function(e){return e.team==t&&(stat==null||e.stat==stat)&&(num==null||e.num==num)&&(per==null||e.per==per)}).length}
var stSub='m',stM='ov',stH='ma';
function subTabs(a,L,on){return'<div class="stabs" role="group">'+L.map(function(x){return'<button data-a="'+a+'" data-v="'+x[0]+'" class="'+(on==x[0]?'on':'')+'" aria-pressed="'+(on==x[0])+'">'+x[1]+'</button>'}).join('')+'</div>'}
function none(t,x){return'<div class="card"><h3>'+t+'</h3><div class="mut">'+x+'</div></div>'}
function statsTab(){return'<div class="row" style="margin:0 0 12px"><button data-a="sst" data-v="m" class="'+(stSub=='m'?'on':'')+'">This match</button><button data-a="sst" data-v="h" class="'+(stSub=='h'?'on':'')+'">History &amp; season</button></div>'+(stSub=='h'?histView():analyze())}
function analyze(){
  if(!S.ev.length)return'<div class="card mut">Log some events, then come back for the breakdown.</div>';
  var L=[['ov','Overview'],['sh','Shots'],['po','Puckouts']].concat(vis().some(isDl)?[['dl','Deliveries']]:[],[['pl','Players'],['ex','Report']]);if(!L.some(function(x){return x[0]==stM}))stM='ov';
  return subTabs('ssm',L,stM)+{ov:stOver,sh:stShots,po:function(){return poCard()||none('Puckouts','No puckouts logged in this match yet.')},dl:function(){return dlCard()||none('Deliveries','No deliveries logged in this match yet.')},pl:stPlayers,ex:stExport}[stM]()}
function stOver(){
  var T=S.teams,h='<div class="card"><h3>Team comparison</h3><div class="srow"><div class="l"><b class="t0">'+tstr(tally(0))+'</b><span>Score</span><b class="t1">'+tstr(tally(1))+'</b></div></div>';
  vis().forEach(function(s){var c=[cnt(0,s.n),cnt(1,s.n)],t=c[0]+c[1];
    h+='<div class="srow"><div class="l"><b class="t0">'+c[0]+'</b><span>'+esc(s.n)+'</span><b class="t1">'+c[1]+'</b></div><div class="bar">'+(t?'<i style="width:'+c[0]/t*100+'%;background:var(--a)"></i><i style="width:'+c[1]/t*100+'%;background:var(--b)"></i>':'')+'</div></div>'});
  h+='</div>';
  return h+scoreChart()}
function stShots(){var h=shotmap();
  var isS=function(e){return S.stats.some(function(s){return s.n==e.stat&&s.loc&&!s.po&&!isDl(s)})},sh=function(t,p){return S.ev.filter(function(e){return e.team==t&&e.per==p&&isS(e)})},pm=1;
  [1,2].forEach(function(p){[0,1].forEach(function(t){pm=Math.max(pm,sh(t,p).length)})});
  h+='<div class="card"><h3>Shots by half</h3>'+[1,2].map(function(p){var a=sh(0,p),b=sh(1,p),sc=function(z){return z.filter(function(e){return e.p>0}).length};return'<div class="srow"><div class="l"><span>'+hn(p)+'</span><span class="mut">'+a.length+' vs '+b.length+' · scored '+sc(a)+' vs '+sc(b)+'</span></div><div class="bar"><i style="width:'+a.length/pm*100+'%;background:var(--a)"></i></div><div class="bar"><i style="width:'+b.length/pm*100+'%;background:var(--b)"></i></div></div>'}).join('')+'<div class="mut">'+esc(S.teams[0].name)+' on top, '+esc(S.teams[1].name)+' below. Counts every shot, with or without a location.</div></div>';
  return h}
function stPlayers(){var h=plControls();[0,1].forEach(function(t){if(plT<0||plT==t)h+=playerTable(t)});
  return h}
function stExport(){return'<div class="card"><h3>Match report</h3><div class="mut" style="margin-bottom:8px">Two pages with the score, shots, puckouts and players, ready to print or send.</div><button data-a="rep" data-v="cur" class="on" style="width:100%">Match report (PDF)</button></div><div class="card"><h3>Export</h3><textarea id="csv" readonly>'+esc(csv())+'</textarea><div class="row" style="margin-top:0"><button data-a="copy">Copy CSV</button></div><div class="mut" style="margin-top:6px">Paste into Excel or Sheets, or back into Claude for deeper analysis.</div></div>'}
function csv(){var q=function(v){return'"'+String(v).replace(/"/g,'""')+'"'};return['id,half,clock,team,player_no,player_name,stat,points,x_toward_goal,y_from_top,distance_to_goal_m,result,source,possession,delivered_to_x,delivered_to_y'].concat(S.ev.map(function(e){return[e.id,e.per,fmt(e.sec),q(S.teams[e.team].name),e.num,q(e.num?S.teams[e.team].players[e.num-1]||'':''),q(e.stat),e.p,e.x==null?'':e.x,e.y==null?'':e.y,e.x==null?'':Math.round((1-e.x)*145),(e.res||'')+(e.how?' '+HOW[e.how]:''),e.src||'',e.ret?dlw(e.ret)+(e.how?' '+HOW[e.how]:''):'',e.tx==null?'':e.tx,e.ty==null?'':e.ty].join(',')})).join('\n')}
// Match things first, then account, people and backup.
function setup(){return modeCard()+verCard()+(MD=='md'?alCard():'')+statsCard()+acctCard()+inviteCard()+adminCard()+backupCard()}
function backupCard(){return'<div class="card"><h3>Backup</h3><div class="row" style="margin-top:0"><button data-a="bk">Save backup file</button><label class="fbtn">Load backup file<input type="file" id="ldf" accept=".json,application/json"></label></div><div class="mut" style="margin-top:6px">A backup holds the current match (teams, stats setup, events, subs, clock) and every match in History. Save one to Files, Drive or email at half time and full time. Loading a backup replaces what is on this phone.</div></div>'}
function statsCard(){return'<div class="card">'+(MD=='pm'?'<div class="mut" style="margin-bottom:10px">Changes here apply to the match open in Analysis ('+esc(S.teams[0].name)+' v '+esc(S.teams[1].name)+').</div>':'')+'<h3>Stats</h3><div class="mut" style="margin-bottom:10px">Match day has the quick buttons: Goal, Point, Wide, Puckout, Possession, Tackle, Block/hook, Yellow card and Red card. Analysis has every stat on this list, including any you add.</div><label>One per line as Name:points. Keep one named Goal for the G-PP score. Add @ at the end to ask for a pitch location (Wide@, Point:1@).</label><textarea id="stx" style="min-height:150px">'+esc(S.stats.map(function(s){return s.n+(s.p?':'+s.p:'')+(s.loc?'@':'')}).join('\n'))+'</textarea><div class="row"><button data-a="saveset" class="on">Save stats</button></div></div>'}
function scoreChart(){
  var mx=60,ms=1,sc=[0,0],pts=[[[0,0]],[[0,0]]];
  var fh=0;S.ev.forEach(function(e){if(e.per<2)fh=Math.max(fh,e.sec)});var off=Math.max(0,Math.max(fh,S.h1||0)-1800),T=function(e){return e.per>=2?e.sec+off:e.sec},ce=S.sec+(S.per>=2?off:0);S.ev.forEach(function(e){mx=Math.max(mx,T(e))});mx=Math.max(mx,ce);
  S.ev.filter(function(e){return e.p}).forEach(function(e){var t=e.team;sc[t]+=e.p;pts[t].push([T(e),sc[t]]);ms=Math.max(ms,sc[t])});
  var xs=[60,120,300,600,900,1200,1800].filter(function(s){return mx/s<=7})[0]||1800,xm=Math.ceil(mx/xs)*xs,
  ys=[1,2,5,10,20].filter(function(s){return ms/s<=5})[0]||20,ym=Math.ceil(ms/ys)*ys,
  X=function(s){return 30+s/xm*282},Y=function(v){return 158-v/ym*150},g='';
  for(var v=0;v<=ym;v+=ys)g+='<line class="gl" x1="30" x2="312" y1="'+Y(v)+'" y2="'+Y(v)+'"/><text class="ax" x="26" y="'+(Y(v)+3)+'" text-anchor="end">'+v+'</text>';
  for(var s=0;s<=xm;s+=xs)g+='<line class="gl" y1="8" y2="158" x1="'+X(s)+'" x2="'+X(s)+'"/><text class="ax" x="'+X(s)+'" y="169" text-anchor="middle">'+Math.round(s/60)+'</text>';
  var ht=(S.per>=2||S.ev.some(function(e){return e.per>=2}))?'<line y1="8" y2="158" x1="'+X(1800+off)+'" x2="'+X(1800+off)+'" style="stroke:var(--mut)" stroke-width=".8" stroke-dasharray="3 2"/><text class="ax" x="'+(X(1800+off)+2)+'" y="16">HT</text>':'';var lines=[0,1].map(function(t){var p=pts[t];return'<polyline fill="none" style="stroke:var(--'+(t?'b':'a')+')" stroke-width="2" stroke-linejoin="round" points="'+p.map(function(q){return X(q[0]).toFixed(1)+','+Y(q[1]).toFixed(1)}).join(' ')+'"/>'+p.slice(1).map(function(q){return'<circle cx="'+X(q[0]).toFixed(1)+'" cy="'+Y(q[1]).toFixed(1)+'" r="1.8" style="fill:var(--'+(t?'b':'a')+')"/>'}).join('')}).join('');
  return'<div class="card"><h3>Score progression</h3><svg viewBox="0 0 320 188" width="100%" role="img" aria-label="Total points over match time for each team">'+g+ht+'<text class="ax" x="171" y="184" text-anchor="middle">Match time (minutes)</text><text class="ax" transform="translate(7 83) rotate(-90)" text-anchor="middle">Total points</text>'+lines+'</svg><div style="display:flex;justify-content:center;gap:16px;margin-top:4px"><span class="t0">● '+esc(S.teams[0].name)+' '+tstr(tally(0))+' ('+sc[0]+')</span><span class="t1">● '+esc(S.teams[1].name)+' '+tstr(tally(1))+' ('+sc[1]+')</span></div>'+gapRows()+'</div>';
}
var sortK='#',sortD=1;
function minsOf(m,t){var all=(m.ev||[]).concat(m.subs||[]),fh=0;all.forEach(function(e){if(e.per<2)fh=Math.max(fh,e.sec||0)});if(m.per<2)fh=Math.max(fh,m.sec||0);var off=Math.max(0,Math.max(fh,m.h1||0)-1800),T=function(e){return(e.per>=2?(e.sec||0)+off:(e.sec||0))};
  var end=T(m);all.forEach(function(e){end=Math.max(end,T(e))});
  var on={},out={},add=function(n,t2){if(on[n]!=null){out[n]=(out[n]||0)+Math.max(0,t2-on[n]);on[n]=null}};
  start().forEach(function(n){on[n]=0});
  var ch=(m.subs||[]).filter(function(x){return x.team==t}).map(function(x){return{t:T(x),off:x.off,on:x.on}}).concat((m.ev||[]).filter(function(e){return e.team==t&&e.num&&/^red/i.test(e.stat)}).map(function(e){return{t:T(e),off:e.num}}));
  ch.sort(function(a,b){return a.t-b.t}).forEach(function(c){add(c.off,c.t);if(c.on!=null&&on[c.on]==null)on[c.on]=c.t});
  Object.keys(on).forEach(function(n){add(n,end)});return out}
function playerTable(t){
  var MN=minsOf(S,t),mn=function(n){return Math.round((MN[n]||0)/60)},rows=[];for(var n=0;n<=30;n++)if(cnt(t,null,n)||(n&&n<=15&&S.teams[t].players[n-1])||(n&&MN[n]>=30))rows.push(n);
  var sk=(sortK=='#'||sortK=='$'||plOn[sortK])?sortK:'#',val=function(n){return sk=='#'?n:sk=='$'?tally(t,n).tot:sk=='__m'?(MN[n]||0):sk=='__f'?fz(t,n).w:cnt(t,sk,n)};
  rows.sort(function(a,b){return(val(a)-val(b))*sortD||a-b});
  var th=function(k,l){return'<th class="sh'+(sk==k?' on':'')+'" data-a="sort" data-v="'+esc(k)+'">'+esc(l)+(sk==k?(sortD<0?' ▼':' ▲'):'')+'</th>'};
  return'<div class="card"><h3 class="t'+t+'">'+esc(S.teams[t].name)+' players</h3><div class="mut" style="margin-bottom:6px">Tap a heading to sort. Tap again to reverse.</div><div class="sw"><table><tr>'+th('#','Player')+(plOn.__m?th('__m','Mins'):'')+th('$','Score')+S.stats.filter(function(s){return plOn[s.n]}).map(function(s){return th(s.n,s.n)}).join('')+(plOn.__f?th('__f','Frees'):'')+'</tr>'+rows.map(function(n){return'<tr><td>'+esc(pname(t,n))+'</td>'+(plOn.__m?'<td>'+(n?mn(n):'')+'</td>':'')+'<td>'+tstr(tally(t,n))+'</td>'+S.stats.filter(function(s){return plOn[s.n]}).map(function(s){return'<td>'+cnt(t,s.n,n)+'</td>'}).join('')+(plOn.__f?'<td>'+fzs(fz(t,n))+'</td>':'')+'</tr>'}).join('')+'<tr style="font-weight:600"><td>Team total</td>'+(plOn.__m?'<td></td>':'')+'<td>'+tstr(tally(t))+'</td>'+S.stats.filter(function(s){return plOn[s.n]}).map(function(s){return'<td>'+cnt(t,s.n)+'</td>'}).join('')+(plOn.__f?'<td>'+fzs(fz(t))+'</td>':'')+'</tr></table></div></div>'
}
var warn=false;
function warnBox(){if(!warn)return'';return'<div class="bd" data-a="w0"></div><div class="sheet"><h3>Switch to 1st half?</h3><div class="mut" style="margin-bottom:8px">The clock is at '+fmt(S.sec)+'. Do you want to reset it to 00:00? Logged events are not affected.</div><div class="sg" style="grid-template-columns:1fr"><button data-a="w1" class="on">Reset clock to 00:00</button><button data-a="w2">Keep the clock as it is</button><button data-a="w0">Cancel</button></div></div>'}
// nmT: who the next match is for ('' = just this coach). Starts on the last choice (SY.track).
var nm=false,nmT='',subSt=null,showLog=false;
// Finished: Full time was pressed, or the clock is stopped and nothing has been logged for 3 hours.
function matchOver(){if(S.run)return false;if(S.ft)return true;return!!S.ev.length&&Date.now()-Math.max.apply(null,S.ev.map(function(e){return+e.id||0}))>3*36e5}
function nmGo(){ftE=0;sel=null;tab='lu';nmOpen();window.scrollTo(0,0)}
function nmOpen(){nmT=AU&&myTeam(SY.track)?SY.track:'';nm=true}
function forWho(tid){var t=tid&&myTeam(tid);return t?t.name:'Just me'}
function newMatch(keep){var d=def();d.stats=S.stats;if(keep){d.teams=S.teams;if(!S.ev.length&&S.comp)d.comp=S.comp}d.tid=(SY&&SY.track)||null;S=d;if(S.tid)stampClock();tab='live';newMatchUI()}
function newMatchUI(){vReset();V.nw=[];V.fileURL=(V.files||{})[S.mid]||null;nm=false;subSt=null;showLog=false;warn=false;warn2=false;sel=null;pend=null;pc=null;poT=0;poV=0;poH=0;poOff={};dlT=0;dlH=0;dlOff={};mapT=0;mapH=0;mapOff={};sortK='#';sortD=1;plOn={};toast=''}
function nmWho(){var T=AU?SY.teams||[]:[];if(!T.length)return'';var c=function(v,l){return'<button data-a="nmt" data-v="'+esc(v)+'" class="'+(nmT==v?'on':'')+'" aria-pressed="'+(nmT==v)+'">'+esc(l)+'</button>'};
  return'<div style="font-weight:700;margin-bottom:6px">Who is this match for?</div><div class="chp">'+c('','Just me')+T.map(function(t){return c(t.id,t.name)}).join('')+'</div><div class="mut" style="margin-bottom:10px">'+(nmT?'Every coach on '+esc(forWho(nmT))+' can see it and log stats.':'Only you can see it. You can move it to a team later in History.')+'</div>'}
function nmBox(){if(!nm)return'';return'<div class="bd" data-a="n0"></div><div class="sheet"><h3>Start a new match?</h3>'+nmWho()+'<div class="mut" style="margin-bottom:8px">This clears the Live tab for a new match. The finished match stays in History. Your stats setup is always kept.</div><div class="sg" style="grid-template-columns:1fr"><button data-a="nrep">Save match report first</button><button data-a="bk">Save backup file first</button><button data-a="n1" class="on">Keep team names and players</button><button data-a="n2">Reset team names and players</button><button data-a="n0">Cancel</button></div></div>'}
var SHARED=/^(free won|free conceded|turnover for|turnover against|turnover conceded|assist)$/i;
function stOrder(){var a=[],b=[],c=[];S.stats.forEach(function(s,i){if(HP?(HP.stats||[]).indexOf(s.n)<0:MD!='pm'&&!isSimple(s))return;if(s.po&&sel!=1&&sel!=16)return;if(/^assist$/i.test(s.n))c.push(i);else(SHARED.test(s.n)?b:a).push(i)});return sel==0?b.concat(a,c):a.concat(b,c)}
function poStrip(){var e=S.ev.filter(function(x){return x.team==S.team&&x.res}),w=e.filter(function(x){return x.res=='won'}).length,po=S.stats.filter(function(s){return s.po})[0]||{n:'Puckout'};if(!e.length)return'';return'<div style="margin-top:10px"><div style="display:flex;justify-content:space-between;font-size:.85rem"><span class="mut">'+esc(po.n)+'s</span><b>'+w+' of '+e.length+' won</b></div><div class="bar"><i style="width:'+w/e.length*100+'%;background:#2da44e"></i><i style="width:'+(e.length-w)/e.length*100+'%;background:#e5484d"></i></div></div>'}
function poSheet(ps){
  var hd='<div class="bd" data-a="close"></div><div class="sheet"><h3><span class="t'+S.team+'">'+esc(S.teams[S.team].name)+'</span> · '+esc(pname(S.team,sel))+' · '+esc(ps.n)+'</h3>';
  if(pc&&pc.res){var wn=pc.res=='won',col=wn?'#2da44e':'#e5484d',bs='padding:22px 6px;border-color:'+col+';background:color-mix(in srgb,'+col+' 18%,var(--card))';
    return hd+'<div class="mut" style="margin-bottom:8px">'+(wn?'Won':'Lost')+'. How?</div><div class="sg"><button data-a="pk" data-v="clean" style="'+bs+'">'+(wn?'Won':'Lost')+' cleanly</button><button data-a="pk" data-v="break" style="'+bs+'">'+(wn?'Won':'Lost')+' on breaking ball</button></div><div class="row"><button data-a="back">Back</button></div></div>'}

  if(!pc)return hd+dirBan()+'<div class="mut">Tap where it landed. '+(S.team==1?'Your own goal is on the right.':'Your own goal is on the left.')+'</div>'+pitch(dirArrow(),1)+'<div class="row"><button data-a="back">Back</button><button data-a="skip">Skip location</button></div></div>';
  var fl=S.team==1,mx=(fl?1-pc.x:pc.x)*145,my=(fl?1-pc.y:pc.y)*90,mk=pc.x!=null?'<line x1="'+(fl?132:13)+'" y1="45" x2="'+mx+'" y2="'+my+'" stroke="#fff" stroke-width=".5" stroke-dasharray="2 1.5" opacity=".85"/><circle cx="'+mx+'" cy="'+my+'" r="2.6" fill="#fff" stroke="#1f6feb" stroke-width="1"/>':'';
  return hd+dirBan()+'<div class="mut">'+(pc.x!=null?'Landed '+Math.round(pc.x*145)+'m from your goal. Tap again to move it.':'No location saved. Who won it?')+'</div>'+pitch(dirArrow()+mk,pc.x!=null)+'<div class="sg"><button data-a="pw" data-v="won" style="padding:18px 6px;border-color:#2da44e;background:color-mix(in srgb,#2da44e 18%,var(--card))">Won</button><button data-a="pw" data-v="lost" style="padding:18px 6px;border-color:#e5484d;background:color-mix(in srgb,#e5484d 18%,var(--card))">Lost</button></div><div class="row"><button data-a="back">Back</button></div></div>'}
function prow(l,z){var pn=((S.stats.filter(function(s){return s.po})[0]||{n:'Puckout'}).n).toLowerCase()+'s',n=z.length,w=z.filter(function(e){return e.res=='won'}).length;return'<div class="srow"><div class="l"><span>'+l+'</span><span class="mut">'+w+'/'+n+' '+pn+' · '+(n?Math.round(w/n*100)+'% won':'–')+'</span></div><div class="bar">'+(n?'<i style="width:'+w/n*100+'%;background:#2da44e"></i><i style="width:'+(n-w)/n*100+'%;background:#e5484d"></i>':'')+'</div></div>'}
// A puckout as seen by team t: when the other team took it, won/lost and the pitch position swap round.
function poAs(e,t){return e.team==t?e:{team:t,per:e.per,how:e.how,opp:1,res:e.res=='won'?'lost':'won',x:e.x==null?null:1-e.x,y:e.x==null?null:1-e.y}}
function poCard(){
  if(!S.ev.some(function(e){return e.res}))return'';
  var both=poT<0,vt=both?poV:poT,ev=S.ev.filter(function(e){return e.res&&(both||e.team==poT)&&(!poH||e.per==poH)}).map(function(e){return poAs(e,vt)}),w=ev.filter(function(e){return e.res=='won'}).length,loc=ev.filter(function(e){return e.x!=null}),
  dots=loc.filter(function(e){return!poOff[e.res]}).map(function(e){return'<circle cx="'+(e.team==1?1-e.x:e.x)*145+'" cy="'+(e.team==1?1-e.y:e.y)*90+'" '+(e.opp?'r="1.5" fill="#fff" stroke="'+(e.res=='won'?'#1f6feb':'#e5484d')+'" stroke-width="1"/>':'r="1.7" fill="'+(e.res=='won'?'#1f6feb':'#e5484d')+'" stroke="#fff" stroke-width=".4"/>')}).join(''),
  chip=function(a,v,on,l){return'<button data-a="'+a+'" data-v="'+v+'" class="'+(on?'on':'')+'">'+l+'</button>'},
  po=S.stats.filter(function(s){return s.po})[0]||{n:'Puckout'},
  mc=function(l,v){return'<div style="background:var(--bg);border-radius:10px;padding:10px"><div class="mut">'+l+'</div><b style="font-size:1.5rem">'+v+'</b></div>'},
  bands=[['0 to 45m',0,45],['45 to 65m',45,65],['65 to 80m',65,80],['80m and beyond',80,999]],
  lanes=['Left','Centre','Right'],
  guides='<line x1="0" x2="145" y1="30" y2="30" stroke="#fff" stroke-width=".3" stroke-dasharray="2 2" opacity=".5"/><line x1="0" x2="145" y1="60" y2="60" stroke="#fff" stroke-width=".3" stroke-dasharray="2 2" opacity=".5"/>',
  lane=function(e){return e.y<.33?0:e.y>.67?2:1};
  return'<div class="card"><h3>'+esc(po.n)+'s</h3><div class="chp">'+S.teams.map(function(t,i){return chip('pt',i,poT==i,esc(t.name))}).join('')+chip('pt',-1,both,'Both teams')+'</div>'+(both?'<div class="vlab">Won and lost shown for</div><div class="chp" style="margin-top:0">'+S.teams.map(function(t,i){return chip('pv',i,poV==i,esc(t.name))}).join('')+'</div>':'')+'<div class="chp">'+[['Full game',0],['1st half',1],['2nd half',2]].map(function(x){return chip('ph',x[1],poH==x[1],x[0])}).join('')+'</div><div class="chp">'+['won','lost'].map(function(r){return chip('pr',r,!poOff[r],'<span style="color:'+(r=='won'?'#1f6feb':'#e5484d')+'">●</span> '+(r=='won'?'Won':'Lost'))}).join('')+'</div><div class="row" style="margin-top:0">'+mc(both?'Won by '+esc(S.teams[vt].name):'Won',ev.length?Math.round(w/ev.length*100)+'%':'–')+mc(both?'Total puckouts':'Taken',ev.length)+'</div>'+(both?'<h3 style="margin-top:12px">Whose puckout</h3>'+[0,1].map(function(o){return prow(esc(S.teams[o?1-vt:vt].name)+' puckouts',ev.filter(function(e){return!!e.opp==!!o}))}).join('')+'<div class="mut">The bars show what '+esc(S.teams[vt].name)+' won.</div>':'')+flipBox('po',pitch(guides+dots)+dirKey(),[vt].map(function(t){return secPitch(t,loc.map(function(e){return{d:e.x*145,y:e.y,e:e}}),SEC_PO,function(e){return e.res=='won'},both?'won / all puckouts in each sector':'won / taken in each sector')}).join('')+'<div class="mut">Sectors: inside own 45, 45 to their 65, past their 65.</div>')+'<div class="mut">'+loc.length+' of '+ev.length+' have a location'+(both?'. Solid dot: '+esc(S.teams[vt].name)+' took it. Ring: '+esc(S.teams[1-vt].name)+' took it.':'')+'</div><h3 style="margin-top:12px">By distance from '+(both?esc(S.teams[vt].name)+'\'s':'your')+' goal</h3>'+bands.map(function(b){return prow(b[0],loc.filter(function(e){var d=e.x*145;return d>=b[1]&&d<b[2]}))}).join('')+'<h3 style="margin-top:12px">By side</h3>'+lanes.map(function(l,i){return prow(l,loc.filter(function(e){return lane(e)==i}))}).join('')+(ev.some(function(e){return e.how})?'<h3 style="margin-top:12px">Clean or breaking ball</h3><div class="row" style="margin-top:6px">'+[['clean','Clean'],['break','Breaking ball']].map(function(k){var z=ev.filter(function(e){return e.how==k[0]}),wn=z.filter(function(e){return e.res=='won'}).length;return mc(k[1]+' won',z.length?wn+'/'+z.length+' <span style="font-size:1rem;font-weight:500;color:var(--mut)">'+Math.round(wn/z.length*100)+'%</span>':'–')}).join('')+'</div><div class="mut" style="margin-top:6px">Only counts puckouts logged since this question was added.</div>':'')+'</div>';
}
function cards(t,n){var c=function(re){return S.ev.filter(function(e){return e.team==t&&e.num==n&&re.test(e.stat)}).length},y=c(/^yellow/i),r=c(/^red/i);return(y||r)?'<span class="cd">'+(y?'<i style="background:#f5c400">'+(y>1?y:'')+'</i>':'')+(r?'<i style="background:#e5484d;color:#fff">'+(r>1?r:'')+'</i>':'')+'</span>':''}
var LG='<line x1="0" x2="145" y1="30" y2="30" stroke="#fff" stroke-width=".3" stroke-dasharray="2 2" opacity=".5"/><line x1="0" x2="145" y1="60" y2="60" stroke="#fff" stroke-width=".3" stroke-dasharray="2 2" opacity=".5"/>';
function smc(a){var n=a.length,s=a.filter(function(e){return e.p>0}).length,g=a.filter(function(e){return/^goal$/i.test(e.stat)}).length,pt=a.reduce(function(t,e){return t+(/^goal$/i.test(e.stat)?0:e.p)},0),m=function(l,v){return'<div style="background:var(--bg);border-radius:10px;padding:10px"><div class="mut">'+l+'</div><b style="font-size:1.5rem">'+v+'</b></div>'};return'<div class="row" style="margin:8px 0 0">'+m('Scored',n?Math.round(s/n*100)+'%':'–')+m('Shots',n)+m('Score',g+'-'+String(pt).padStart(2,'0'))+'</div>'}
function shrow(l,z){var n=z.length,w=z.filter(function(e){return e.p>0}).length;return'<div class="srow"><div class="l"><span>'+l+'</span><span class="mut">'+w+'/'+n+' shots · '+(n?Math.round(w/n*100)+'% scored':'–')+'</span></div><div class="bar">'+(n?'<i style="width:'+w/n*100+'%;background:#2da44e"></i><i style="width:'+(n-w)/n*100+'%;background:#e5484d"></i>':'')+'</div></div>'}
function plControls(){var c=function(a,v,on,l){return'<button data-a="'+a+'" data-v="'+esc(v)+'" class="'+(on?'on':'')+'">'+l+'</button>'},all=vis().every(function(s){return plOn[s.n]})&&!!plOn.__f&&!!plOn.__m;return'<div class="card"><h3>Player stats</h3><div class="chp">'+c('plt',-1,plT<0,'Both teams')+S.teams.map(function(t,i){return c('plt',i,plT==i,esc(t.name))}).join('')+'</div><div class="mut">Tap a stat to add it as a column in the tables below.</div><div class="chp">'+c('pls','__m',plOn.__m,'Minutes played')+vis().map(function(s){return c('pls',s.n,plOn[s.n],esc(s.n))}).join('')+c('pls','__f',plOn.__f,'Frees')+c('pla','',all,all?'Clear all':'Add all')+'</div></div>'}
function heat(a,id){
  if(!a.length)return'';
  var sg=14,cs=5,out='',cx,cy;
  for(cx=cs/2;cx<145;cx+=cs)for(cy=cs/2;cy<90;cy+=cs){
    var ws=0,wo=0;
    for(var k=0;k<a.length;k++){var dx=a[k].x*145-cx,dy=a[k].y*90-cy,w=Math.exp(-(dx*dx+dy*dy)/(2*sg*sg));ws+=w;wo+=w*a[k].ok}
    if(ws<.15)continue;
    out+='<rect x="'+(cx-cs/2)+'" y="'+(cy-cs/2)+'" width="'+cs+'" height="'+cs+'" fill="'+hcol(wo/ws)+'" fill-opacity="'+Math.min(.7,ws/2.5*.7).toFixed(2)+'"/>';
  }
  return'<defs><filter id="'+id+'" x="0" y="0" width="100%" height="100%"><feGaussianBlur stdDeviation="2"/></filter></defs><g filter="url(#'+id+')">'+out+'</g>';
}
function hleg(){return'<div style="display:flex;align-items:center;gap:6px;font-size:.75rem;color:var(--mut);margin-bottom:6px"><span>Poor</span><div style="flex:1;height:8px;border-radius:4px;background:linear-gradient(90deg,rgb(215,48,39),rgb(252,141,89),rgb(254,224,144),rgb(145,191,219),rgb(69,117,180))"></div><span>Good</span></div>'}
var HC=[[215,48,39],[252,141,89],[254,224,144],[145,191,219],[69,117,180]];
function hcol(r){var p=Math.max(0,Math.min(1,r))*4,i=Math.min(3,Math.floor(p)),f=p-i,a=HC[i],b=HC[i+1];return'rgb('+Math.round(a[0]+(b[0]-a[0])*f)+','+Math.round(a[1]+(b[1]-a[1])*f)+','+Math.round(a[2]+(b[2]-a[2])*f)+')'}
function fz(t,n){var z=S.ev.filter(function(e){return e.team==t&&e.src&&(n==null||e.num==n)});return{n:z.length,w:z.filter(function(e){return e.p>0}).length}}
function fzs(x){return x.n?x.w+'/'+x.n:'–'}
function setupTeams(){var T=S.teams,h='<div class="duo">'+T.map(function(t,i){return'<div><label>Team '+(i+1)+' name</label><input id="tn'+i+'" value="'+esc(t.name)+'"></div>'}).join('')+'</div>'+sqPick()+'<label>Players by position (optional)</label><div class="prow" style="margin-top:4px"><b></b>'+T.map(function(t){return'<span class="mut" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+esc(t.name)+'</span>'}).join('')+'</div>';
  for(var n=1;n<=30;n++){if(n==16)h+='<label style="display:block;margin:10px 0 4px">Substitutes</label>';h+='<div class="prow"><b>'+n+'</b>'+T.map(function(t,i){var q=sqOf(i);if(q)return sqSel(i,n,q);return'<input list="sqdl" id="p'+i+'_'+n+'" value="'+esc(t.players[n-1]||'')+'" placeholder="'+(n==1?'Goalkeeper':n>15?'Sub '+n:'Player '+n)+'" aria-label="'+esc(t.name)+' number '+n+'">'}).join('')+'</div>'}
  return h}
function subLog(){if(!S.subs.length)return'';return'<div class="card"><h3>Substitutions ('+S.subs.length+')</h3>'+S.subs.slice().reverse().map(function(s){return'<div class="ev"><span><b class="t'+s.team+'">'+esc(S.teams[s.team].name)+'</b> · ON '+esc(pname(s.team,s.on))+' · OFF '+esc(pname(s.team,s.off))+'<br><span class="mut">'+hn(s.per)+' · '+fmt(s.sec)+'</span></span></div>'}).join('')+'</div>'}
function subBox(){
  if(!subSt||tab!='live')return'';
  var t=S.team,T=S.teams[t],P=S.pitch[t],hd='<div class="bd" data-a="sx"></div><div class="sheet"><h3><span class="t'+t+'">'+esc(T.name)+'</span> · Substitution</h3>',
  gone=S.subs.filter(function(s){return s.team==t}).map(function(s){return s.off}),
  nm2=function(n){return'#'+n+(T.players[n-1]?' '+esc(T.players[n-1]):'')},
  btn=function(a,n){return'<button data-a="'+a+'" data-v="'+n+'">'+nm2(n)+'</button>'};
  if(subSt.st==1){var bench=[];for(var n=16;n<=30;n++)if(P.indexOf(n)<0&&gone.indexOf(n)<0)bench.push(n);
    return hd+'<div class="mut" style="margin-bottom:8px">Step 1 of 3: who is coming on?</div>'+(bench.length?'<div class="sg">'+bench.map(function(n){return btn('son',n)}).join('')+'</div>':'<div class="mut">No substitutes left.</div>')+'<div class="row">'+(gone.length?'<button data-a="sundo">Undo last sub</button>':'')+'<button data-a="sx">Cancel</button></div></div>'}
  if(subSt.st==2)return hd+'<div class="mut" style="margin-bottom:8px">Step 2 of 3: who is '+nm2(subSt.on)+' coming on for?</div><div class="sg">'+P.map(function(n){return btn('soff',n)}).join('')+'</div><div class="row"><button data-a="sback">Back</button><button data-a="sx">Cancel</button></div></div>';
  var sl=P.indexOf(subSt.off)+1;
  return hd+'<div style="border:1px solid #d29922;background:color-mix(in srgb,#d29922 14%,var(--card));border-radius:10px;padding:10px;margin-bottom:10px"><b>Step 3 of 3: check this is right</b><div style="margin-top:6px">ON: <b>'+nm2(subSt.on)+'</b><br>OFF: <b>'+nm2(subSt.off)+'</b> (position '+sl+')</div><div class="mut" style="margin-top:6px">From now on, stats in that position are logged against '+nm2(subSt.on)+'. Stats already logged stay with '+nm2(subSt.off)+'.</div></div><div class="sg" style="grid-template-columns:1fr"><button data-a="sok" class="on">Confirm substitution</button><button data-a="sback">Back</button><button data-a="sx">Cancel</button></div></div>'
}
function isSimple(s){return /^(goal|point|wide|puckout|kickout|possession|tackle|block(\/hook)?|hook|yellow card|red card)$/i.test(s.n)}
// Match day logs the short list; Analysis has every stat. Stats added in Analysis still show in Match day's Stats tab.
function vis(){return MD=='pm'?S.stats:S.stats.filter(function(s){return isSimple(s)||S.ev.some(function(e){return e.stat==s.n})})}
function parseStats(){var el=document.getElementById('stx');if(!el)return null;var st=el.value.split('\n').map(function(l){var loc=/@\s*$/.test(l);l=l.replace(/@\s*$/,'');var p=l.split(':');var nn=p[0].trim(),po=/^(puckout|kickout)$/i.test(nn);return{n:nn,p:+p[1]||0,loc:loc||po,po:po}}).filter(function(s){return s.n});return st.length?st:null}
function logBox(){if(!showLog||tab!='live')return'';return'<div class="bd" data-a="lx"></div><div class="sheet" style="max-height:88%">'+log()+'<div class="row"><button data-a="lx">Close</button></div></div>'}
function dirBan(){var l=S.team==1;return'<div class="t'+S.team+'" style="text-align:center;font-weight:700;font-size:1.05rem;padding:8px;border-radius:8px;margin:6px 0;background:color-mix(in srgb,var(--'+(l?'b':'a')+') 16%,var(--card))">'+(l?'← ':'')+'ATTACKING '+(l?'LEFT':'RIGHT')+(l?'':' →')+'</div>'}
function dirArrow(){return'<g fill="#fff" fill-opacity=".4" stroke="#fff" stroke-opacity=".8" stroke-width=".6" pointer-events="none"'+(S.team==1?' transform="translate(145 0) scale(-1 1)"':'')+'><polygon points="35,36 88,36 88,25 118,45 88,65 88,54 35,54"/></g>'}
function dirKey(){var T=S.teams,b='flex:1;min-width:0;text-align:center;font-weight:700;padding:8px 4px;border-radius:8px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';return'<div style="display:flex;gap:8px;margin:2px 0 6px"><div class="t0" style="'+b+';background:color-mix(in srgb,var(--a) 16%,var(--card))">'+esc(T[0].name)+' attacks →</div><div class="t1" style="'+b+';background:color-mix(in srgb,var(--b) 16%,var(--card))">← '+esc(T[1].name)+' attacks</div></div>'}
function timeline(){
  var g=[0,0],p=[0,0],out=[],T=S.teams;
  S.ev.filter(function(e){return e.p>0}).forEach(function(e){if(isG(e.stat))g[e.team]++;else p[e.team]+=e.p;out.push({e:e,s:[g[0]+'-'+String(p[0]).padStart(2,'0'),g[1]+'-'+String(p[1]).padStart(2,'0')]})});
  var h='<div class="card tl"><h3>Scoring timeline</h3>';
  if(!out.length)return h+'<div class="mut">Goals and points will appear here, newest at the top.</div></div>';
  h+='<div class="hd"><span class="t0">'+esc(T[0].name)+'</span><span></span><span class="t1">'+esc(T[1].name)+'</span></div><div class="tls">';
  var last=null;
  out.slice().reverse().forEach(function(o){var e=o.e;
    if(last!==null&&e.per<last)h+='<div class="ht">End of '+hn(e.per)+'</div>';
    last=e.per;
    var tx='<b>'+esc(e.stat)+(e.src?' (free)':'')+'</b><br>'+esc(pname(e.team,e.num))+'<br><span class="mut">'+o.s[0]+' – '+o.s[1]+'</span>',tm='<div class="tm">'+fmt(e.sec)+'</div>';
    h+='<div class="r">'+(e.team==0?'<div class="c c0">'+tx+'</div>'+tm+'<div></div>':'<div></div>'+tm+'<div class="c c1">'+tx+'</div>')+'</div>';
  });
  return h+'<div class="ht">Throw-in</div></div><div class="mut" style="text-align:center;margin-top:6px">Scroll for earlier scores. Running score shown as '+esc(T[0].name)+' – '+esc(T[1].name)+'</div></div>';
}
function sinceScore(t){var fh=0;S.ev.forEach(function(e){if(e.per<2)fh=Math.max(fh,e.sec)});var off=Math.max(0,Math.max(fh,S.h1||0)-1800),ce=S.sec+(S.per>=2?off:0),la=null;S.ev.forEach(function(e){if(e.team==t&&e.p>0){var x=e.per>=2?e.sec+off:e.sec;if(la===null||x>la)la=x}});return la===null?null:Math.max(0,ce-la)}
function sinceTxt(t){var s=sinceScore(t);return s===null?'No score yet':fmt(s)+' since last score'}
function sinceUpd(){[0,1].forEach(function(t){var el=document.getElementById('sl'+t);if(el)el.textContent=sinceTxt(t)})}
var warn2=false;
function warn2Box(){if(!warn2)return'';return'<div class="bd" data-a="h2n"></div><div class="sheet"><h3>Start the 2nd half?</h3><div class="mut" style="margin-bottom:8px">The clock is at '+fmt(S.sec)+'. Starting the 2nd half jumps it to 30:00, and new events are logged as 2nd half. Events already logged are not affected.</div><div class="sg" style="grid-template-columns:1fr"><button data-a="h2y" class="on">Yes, start 2nd half</button><button data-a="h2n">Cancel</button></div></div>'}
function gapInfo(t){var fh=0;S.ev.forEach(function(e){if(e.per<2)fh=Math.max(fh,e.sec)});var off=Math.max(0,Math.max(fh,S.h1||0)-1800),T=function(e){return e.per>=2?e.sec+off:e.sec},z=S.ev.filter(function(e){return e.team==t&&e.p>0}),best=null;for(var i=1;i<z.length;i++){var d=Math.max(0,T(z[i])-T(z[i-1]));if(!best||d>best.d)best={d:d,a:z[i-1].sec,b:z[i].sec}}return best}
function gapRows(){var T=S.teams;return'<div style="margin-top:10px"><div class="mut" style="margin-bottom:4px">Longest time between scores</div>'+[0,1].map(function(t){var g=gapInfo(t);return'<div style="display:flex;justify-content:space-between;gap:8px"><span class="t'+t+'" style="font-weight:600">'+esc(T[t].name)+'</span><span>'+(g?'<b>'+fmt(g.d)+'</b> <span class="mut">('+fmt(g.a)+' to '+fmt(g.b)+')</span>':'<span class="mut">Needs 2 scores</span>')+'</span></div>'}).join('')+'</div>'}
function isDl(s){return /^delivery$/i.test(s.n)}
// A won delivery is still stored as 'retained', so past matches and phones on an older version agree. dlw gives the word to show.
function dlw(r){return r=='retained'?'won':r}
var dlT=0,dlH=0,dlOff={},dlNoLn=!!lsGet('gaatracker.dlnolines');
function dlLnBtn(){return'<button data-a="dln" class="'+(dlNoLn?'':'on')+'" aria-pressed="'+!dlNoLn+'">Lines</button>'}
function dlSheet(ps){
  var hd='<div class="bd" data-a="close"></div><div class="sheet"><h3><span class="t'+S.team+'">'+esc(S.teams[S.team].name)+'</span> · '+esc(pname(S.team,sel))+' · '+esc(ps.n)+'</h3>'+dirBan();
  if(!pc)return hd+'<div class="mut">Tap where the delivery was taken from.</div>'+pitch(dirArrow(),1)+'<div class="row"><button data-a="back">Back</button><button data-a="skip">Skip location</button></div></div>';
  if(pc.res){var wn=pc.res!='lost',col=wn?'#1f6feb':'#e5484d',bs='padding:22px 6px;border-color:'+col+';background:color-mix(in srgb,'+col+' 18%,var(--card))',wl=wn?'Won':'Lost';
    return hd+'<div class="mut" style="margin-bottom:8px">'+wl+'. How?</div><div class="sg"><button data-a="pk" data-v="clean" style="'+bs+'">'+wl+' cleanly</button><button data-a="pk" data-v="break" style="'+bs+'">'+wl+' on breaking ball</button></div><div class="row"><button data-a="back">Back</button></div></div>'}
  var fl=S.team==1,P=function(x,y){return[(fl?1-x:x)*145,(fl?1-y:y)*90]},a=pc.x!=null?P(pc.x,pc.y):null,t=pc.tx!=null?P(pc.tx,pc.ty):null,
  mk=(a&&t?'<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+t[0]+'" y2="'+t[1]+'" stroke="#fff" stroke-width=".9" stroke-dasharray="2 1.5"/>':'')+(a?'<circle cx="'+a[0]+'" cy="'+a[1]+'" r="2.4" fill="#fff" stroke="#1f6feb" stroke-width="1"/>':'')+(t?'<circle cx="'+t[0]+'" cy="'+t[1]+'" r="2.8" fill="#1f6feb" stroke="#fff" stroke-width="1"/>':'');
  if(!pc.d)return hd+'<div class="mut">Taken '+Math.round(pc.x*145)+'m from your own goal. Now tap where the ball was delivered to.</div>'+pitch(dirArrow()+mk,1)+'<div class="row"><button data-a="back">Back</button><button data-a="skip">Skip where it went</button></div></div>';
  return hd+'<div class="mut">'+(a?'Taken '+Math.round(pc.x*145)+'m from your own goal'+(t?', landed '+Math.round((1-pc.tx)*145)+'m from their goal. Tap again to move where it landed.':'.')+' Was it won or lost?':'No location saved. Was it won or lost?')+'</div>'+pitch(dirArrow()+mk,!!a)+'<div class="sg"><button data-a="pw" data-v="retained" style="padding:18px 6px;border-color:#1f6feb;background:color-mix(in srgb,#1f6feb 18%,var(--card))">Won</button><button data-a="pw" data-v="lost" style="padding:18px 6px;border-color:#e5484d;background:color-mix(in srgb,#e5484d 18%,var(--card))">Lost</button></div><div class="row"><button data-a="back">Back</button></div></div>'}
function drow(l,z){var n=z.length,w=z.filter(function(e){return e.ret=='retained'}).length;return'<div class="srow"><div class="l"><span>'+l+'</span><span class="mut">'+w+'/'+n+' won · '+(n?Math.round(w/n*100)+'%':'–')+'</span></div><div class="bar">'+(n?'<i style="width:'+w/n*100+'%;background:#1f6feb"></i><i style="width:'+(n-w)/n*100+'%;background:#e5484d"></i>':'')+'</div></div>'}
function dlCard(){
  if(!S.ev.some(function(e){return e.ret}))return'';
  var ev=S.ev.filter(function(e){return e.ret&&(dlT<0||e.team==dlT)&&(!dlH||e.per==dlH)}),w=ev.filter(function(e){return e.ret=='retained'}).length,loc=ev.filter(function(e){return e.x!=null}),
  dots=loc.filter(function(e){return!dlOff[e.ret]}).map(function(e){var c=e.ret=='retained'?'#1f6feb':'#e5484d',f=e.team==1,ax=(f?1-e.x:e.x)*145,ay=(f?1-e.y:e.y)*90;if(e.tx==null)return'<circle cx="'+ax+'" cy="'+ay+'" r="1.7" fill="'+c+'" stroke="#fff" stroke-width=".4"/>';var bx=(f?1-e.tx:e.tx)*145,by=(f?1-e.ty:e.ty)*90;return(dlNoLn?'':'<line x1="'+ax+'" y1="'+ay+'" x2="'+bx+'" y2="'+by+'" stroke="'+c+'" stroke-width=".7" opacity=".85"/>')+'<circle cx="'+ax+'" cy="'+ay+'" r="1.1" fill="none" stroke="'+c+'" stroke-width=".5"/><circle cx="'+bx+'" cy="'+by+'" r="1.8" fill="'+c+'" stroke="#fff" stroke-width=".4"/>'}).join(''),
  lnd=loc.filter(function(e){return e.tx!=null}),
  chip=function(a,v,on,l){return'<button data-a="'+a+'" data-v="'+v+'" class="'+(on?'on':'')+'">'+l+'</button>'},
  mc=function(l,v){return'<div style="background:var(--bg);border-radius:10px;padding:10px"><div class="mut">'+l+'</div><b style="font-size:1.5rem">'+v+'</b></div>'},
  bands=[['0 to 45m',0,45],['45 to 65m',45,65],['65 to 80m',65,80],['80m and beyond',80,999]],
  lane=function(e){return e.y<.33?0:e.y>.67?2:1};
  return'<div class="card"><h3>Deliveries</h3><div class="chp">'+S.teams.map(function(t,i){return chip('dt',i,dlT==i,esc(t.name))}).join('')+'</div><div class="chp">'+[['Full game',0],['1st half',1],['2nd half',2]].map(function(x){return chip('dh',x[1],dlH==x[1],x[0])}).join('')+'</div><div class="chp">'+['retained','lost'].map(function(r){return chip('dr',r,!dlOff[r],'<span style="color:'+(r=='retained'?'#1f6feb':'#e5484d')+'">●</span> '+(r=='retained'?'Won':'Lost'))}).join('')+(lnd.length?dlLnBtn():'')+'</div><div class="row" style="margin-top:0">'+mc('Won',ev.length?Math.round(w/ev.length*100)+'%':'–')+mc('Deliveries',ev.length)+'</div>'+(lnd.length?flipBox('dl',pitch(LG+dots)+dirKey(),secPitch(dlT,lnd.map(function(e){return{d:(1-e.tx)*145,y:e.ty,e:e}}),SEC_SH,function(e){return e.ret=='retained'},'won / landed in each sector')+dirKey()):pitch(LG+dots)+dirKey())+'<div class="mut">'+loc.length+' of '+ev.length+' have a location'+(lnd.length?(dlNoLn?'. Ring: where it was taken. Dot: where it landed.':'. A line runs from where it was taken (ring) to where it landed (dot).'):'')+'</div>'+(lnd.length?'<h3 style="margin-top:12px">Where it landed</h3>'+[['Inside their 20m',125,999],['20 to 45m out',100,125],['45 to 65m out',80,100],['Further out',0,80]].map(function(b){return drow(b[0],lnd.filter(function(e){var d=e.tx*145;return d>=b[1]&&d<b[2]}))}).join('')+['Left','Centre','Right'].map(function(l,i){return drow(l,lnd.filter(function(e){return(e.ty<.33?0:e.ty>.67?2:1)==i}))}).join(''):'')+'<h3 style="margin-top:12px">'+(lnd.length?'Where it was taken from':'By distance from own goal')+'</h3>'+bands.map(function(b){return drow(b[0],loc.filter(function(e){var d=e.x*145;return d>=b[1]&&d<b[2]}))}).join('')+'<h3 style="margin-top:12px">By side</h3>'+['Left','Centre','Right'].map(function(l,i){return drow(l,loc.filter(function(e){return lane(e)==i}))}).join('')+(ev.some(function(e){return e.how})?'<h3 style="margin-top:12px">Clean or breaking ball</h3>'+[['clean','Clean'],['break','Breaking ball']].map(function(k){return drow(k[1],ev.filter(function(e){return e.how==k[0]}))}).join(''):'')+'</div>';
}
function hn(p){return p==1?'1st half':p==2?'2nd half':'Half '+p}
var PAL=['#ffe600','#1f6feb','#e5484d','#ff8c00','#8250df'],PAL2=['#1f6feb','#ff8c00','#8250df','#14b8a6','#ec4899'];
function scol(ls,i){var n=String(ls[i].n).toLowerCase();if(/^goal/.test(n))return'#ffe600';if(/^point/.test(n))return'#ffffff';if(/^wide/.test(n))return'#e5484d';var k=0;for(var j=0;j<i;j++)if(!/^(goal|point|wide)/.test(String(ls[j].n).toLowerCase()))k++;return PAL2[k%5]}
function pitch(inner,click){var L='fill="none" stroke="#fff" stroke-width=".5"',ls='';[13,20,45,65,72.5,80,100,125,132].forEach(function(x){ls+='<line x1="'+x+'" y1="0" x2="'+x+'" y2="90" '+L+(x==72.5?'':' opacity=".6"')+'/>'});return'<svg class="pm" viewBox="0 0 145 90"'+(click?' data-a="loc"':'')+' role="img" aria-label="Pitch"><rect x=".25" y=".25" width="144.5" height="89.5" '+L+'/>'+ls+'<rect x="0" y="35.5" width="13" height="19" '+L+'/><rect x="0" y="38" width="4.5" height="14" '+L+'/><rect x="132" y="35.5" width="13" height="19" '+L+'/><rect x="140.5" y="38" width="4.5" height="14" '+L+'/><path d="M20 32A13 13 0 0 1 20 58M125 32A13 13 0 0 0 125 58" '+L+' opacity=".6"/>'+(inner||'')+'</svg>'}
var HOW={clean:'cleanly',break:'breaking ball'};
function logEv(i,x,y,res,how){var s=S.stats[i],e={id:newId(),sec:S.sec,per:S.per,team:S.team,num:sel,stat:s.n,p:s.p,dv:DV,by:me()};if(V.tag&&S.vid){var vc=vClock();if(vc){e.sec=vc.sec;e.per=vc.per}}var vt=VO.t;if(vt&&vt.i==i&&vt.num==sel&&vt.team==S.team){e.sec=vt.sec;e.per=vt.per;if(!vt.kb)e.vo=1;VO.t=null}else vt=null;var go=!!(vt&&vt.kb&&vt.wp);if(x!=null){e.x=+x.toFixed(3);e.y=+y.toFixed(3)}if(res){if(isDl(s))e.ret=res;else e.res=res}if(how)e.how=how;if(fr&&!s.po&&!isDl(s)&&s.loc)e.src='free';var tx=s.n+(e.src?' (free)':'')+(res?' '+dlw(res):'')+(how?' '+HOW[how]:'')+' · '+pname(S.team,sel);sel=null;pend=null;pc=null;fr=false;V.dup=null;var du=V.tag?dupFind(e):null;if(du){V.dup={e:e,of:du.id,go:go};toast='';return}addEv(e,tx);if(go)vPlay();if(navigator.vibrate)try{navigator.vibrate(15)}catch(ex){}}
var flipS={},mapP=0,sMk='sh',sMo=0,sMp='';
// Rows for secPitch: distance from, to, and where the row is drawn. SEC_SH counts from the goal attacked, SEC_PO from their own.
var SEC_SH=[[0,20,125,145],[20,45,100,125],[45,65,80,100],[65,999,0,80]],SEC_PO=[[0,45,0,45],[45,80,45,80],[80,999,80,145]];
function secPitch(t,pts,rows,ok,lbl,nm){var C=[[0,30],[30,60],[60,90]],cells={},o='';
  pts.forEach(function(q){for(var i=0;i<rows.length;i++)if(q.d>=rows[i][0]&&q.d<rows[i][1]){var j=q.y<.33?0:q.y>.67?2:1,k=i+','+j;cells[k]=cells[k]||[0,0];cells[k][1]++;if(ok(q.e))cells[k][0]++;break}});
  rows.forEach(function(R,i){var a=Math.min(145,R[2]),b=Math.min(145,R[3]),x0=t==1?145-b:a,w=b-a;C.forEach(function(c,j){var y0=t==1?90-c[1]:c[0],v=cells[i+','+j],cx=x0+w/2,cy=y0+15;
    o+='<rect x="'+x0+'" y="'+y0+'" width="'+w+'" height="30" fill="'+(v?hcol2(v[0]/v[1]):'#2f6f3a')+'" opacity="'+(v?.88:.35)+'" stroke="#fff" stroke-width=".5"/>';
    if(v)o+='<text x="'+cx+'" y="'+(cy+.5)+'" text-anchor="middle" font-size="'+(w<22?5.2:6.2)+'" font-weight="700" fill="#fff">'+v[0]+'/'+v[1]+'</text><text x="'+cx+'" y="'+(cy+6.8)+'" text-anchor="middle" font-size="4.4" fill="#fff">'+Math.round(v[0]/v[1]*100)+'%</text>'})});
  return'<div class="mut" style="margin-top:6px"><b class="t'+t+'">'+esc(nm!=null?nm:S.teams[t].name)+'</b> · '+lbl+'</div>'+pitch(o)}
function flipBox(k,front,back){var on=!!flipS[k];return'<div class="row" style="margin-top:0"><button data-a="flp" data-v="'+k+'" style="width:100%">'+(on?'⟲ Flip back to map':'⟲ Flip to sector breakdown')+'</button></div><div class="flip'+(on?' on':'')+'" data-k="'+k+'"><div class="flin"><div class="ff">'+front+'</div><div class="fb">'+back+'</div></div></div>'}
app.addEventListener('click',function(ev){var b=ev.target.closest('[data-a="flp"]');if(!b)return;ev.stopPropagation();var k=b.dataset.v;flipS[k]=!flipS[k];var f=document.querySelector('.flip[data-k="'+k+'"]');if(f)f.classList.toggle('on',flipS[k]);b.textContent=flipS[k]?'⟲ Flip back to map':'⟲ Flip to sector breakdown'},true);
function shotmap(){
  var ls=vis().filter(function(s){return s.loc&&!s.po&&!isDl(s)});if(!ls.length)return'';
  var on=ls.filter(function(s){return!mapOff[s.n]});
  var shooters=uniq(S.ev.filter(function(e){return e.team==mapT&&e.num&&ls.some(function(s){return s.n==e.stat})}).map(function(e){return e.num})).sort(function(a,b){return a-b});if(mapP&&shooters.indexOf(mapP)<0)mapP=0;
  var inb=S.ev.filter(function(e){return(mapT<0||e.team==mapT)&&(!mapH||e.per==mapH)&&(!mapP||e.num==mapP)&&ls.some(function(s){return s.n==e.stat})}),inf=inb.filter(function(e){return!mapS||(mapS==2)==!!e.src}),sl=inf.filter(function(e){return e.x!=null}),es=sl.filter(function(e){return on.some(function(s){return s.n==e.stat})});
  var dots=es.map(function(e){var i=ls.findIndex(function(s){return s.n==e.stat}),c=scol(ls,i);return'<circle cx="'+(e.team==1?1-e.x:e.x)*145+'" cy="'+(e.team==1?1-e.y:e.y)*90+'" r="1.7" fill="'+c+'" stroke="'+(c=='#ffffff'?'#14181f':'#fff')+'" stroke-width=".4"/>'}).join('');
  var h='<div class="card"><h3>Shot map</h3><div class="chp">'+S.teams.map(function(t){return t.name}).map(function(n,i){return'<button data-a="mt" data-v="'+i+'" class="'+(mapT==i?'on':'')+'">'+esc(n)+'</button>'}).join('')+'</div><div class="chp">'+[['Full game',0],['1st half',1],['2nd half',2]].map(function(h2){return'<button data-a="mh" data-v="'+h2[1]+'" class="'+(mapH==h2[1]?'on':'')+'">'+h2[0]+'</button>'}).join('')+'</div><div class="chp">'+[['All shots',0],['Open play',1],['Frees',2]].map(function(x){return'<button data-a="ms" data-v="'+x[1]+'" class="'+(mapS==x[1]?'on':'')+'">'+x[0]+'</button>'}).join('')+'</div><div class="chp">'+ls.map(function(s,i){return'<button data-a="mo" data-v="'+esc(s.n)+'" class="'+(mapOff[s.n]?'':'on')+'"><span style="color:'+scol(ls,i)+(scol(ls,i)=='#ffffff'?';-webkit-text-stroke:1px #667085':'')+'">●</span> '+esc(s.n)+'</button>'}).join('')+'</div>'+(shooters.length?'<label for="mapp">Player</label><select id="mapp"><option value="0">All players</option>'+shooters.map(function(n){return'<option value="'+n+'"'+(mapP==n?' selected':'')+'>'+esc(pname(mapT,n))+'</option>'}).join('')+'</select>':'')+smc(inf)+flipBox('map',pitch(LG+dots)+dirKey(),(mapT<0?[0,1]:[mapT]).map(function(t){return secPitch(t,sl.filter(function(e){return e.team==t}).map(function(e){return{d:(1-e.x)*145,y:e.y,e:e}}),SEC_SH,function(e){return e.p>0},'scores / shots in each sector',mapP?pname(t,mapP):null)}).join('')+'<div class="mut">Green is good, red is poor.</div>')+'<div class="mut">'+sl.length+' of '+inf.length+' shots have a location</div>';
  var bands=[['0 to 20m',0,20],['20 to 45m',20,45],['45 to 65m',45,65],['65m and beyond',65,999]],lane=function(e){return e.y<.33?0:e.y>.67?2:1};
  h+='<h3 style="margin-top:12px">By distance from goal</h3>'+bands.map(function(b){return shrow(b[0],sl.filter(function(e){var d=(1-e.x)*145;return d>=b[1]&&d<b[2]}))}).join('')+'<h3 style="margin-top:12px">By side</h3>'+['Left','Centre','Right'].map(function(l,i){return shrow(l,sl.filter(function(e){return lane(e)==i}))}).join('')+'<h3 style="margin-top:12px">By source</h3>'+shrow('Open play',inb.filter(function(e){return!e.src}))+shrow('Frees',inb.filter(function(e){return e.src}))+'</div>';
  return h;
}
app.addEventListener('click',function(ev){var b=ev.target.closest('[data-a="pp"],[data-a="ppn"]');if(b&&V.tag&&vPlaying())vPause()},true);
app.addEventListener('click',function(ev){
  var b=ev.target.closest('[data-a]');if(!b)return;var a=b.dataset.a,v=b.dataset.v;
  if(a=='tab'){V.dup=null;VO.t=null;kbReset();if(v=='vid'&&tab=='tag'||v=='tag'){V.q=null;if(S.vid&&(S.vid.src=='yt'||V.fileURL)&&v=='tag')vOpen()}tab=v;sel=null;edE=null;warn=false;warn2=false;nm=false;subSt=null;showLog=false}
  else if(a=='run'){S.run=!S.run;if(S.run&&S.ft)delete S.ft}
  else if(a=='per'){if(+v==1&&(S.per!=1||S.sec>0))warn=true;else if(+v==2&&S.per!=2)warn2=true;else S.per=+v}
  else if(a=='team'){S.team=+v;sel=null;subSt=null}
  else if(a=='pp'){VO.t=null;kbReset();sel=+v?S.pitch[S.team][+v-1]:0;pend=null;pc=null}
  else if(a=='ppn'){VO.t=null;kbReset();sel=+v;pend=null;pc=null}
  else if(a=='mqgo'){mqDone();setMode(v);window.scrollTo(0,0)}
  else if(a=='appm')setMode(v);
  else if(a=='gear'){if(tab=='set')closeSetup();else{setBk=tab;tab='set';sel=null;edE=null;showLog=false;V.dup=null;window.scrollTo(0,0)}}
  else if(a=='pmo')pickMatch(+v);
  else if(a=='kbt')KB.show=!KB.show;
  else if(a=='close'){var ct=VO.t;VO.t=null;sel=null;pend=null;pc=null;if(ct&&ct.kb&&ct.wp)vPlay()}
  else if(a=='st'){if(S.stats[+v].loc||S.stats[+v].po||isDl(S.stats[+v])){pend=+v;pc=null;fr=false}else logEv(+v)}
  else if(a=='loc'){var r=b.getBoundingClientRect(),lx=Math.min(1,Math.max(0,(ev.clientX-r.left)/r.width)),ly=Math.min(1,Math.max(0,(ev.clientY-r.top)/r.height));if(S.team==1){lx=1-lx;ly=1-ly}if(isDl(S.stats[pend])&&pc&&pc.x!=null){pc.tx=lx;pc.ty=ly;pc.d=1}else if(S.stats[pend].po||isDl(S.stats[pend]))pc={x:lx,y:ly};else logEv(pend,lx,ly)}
  else if(a=='skip'){if(isDl(S.stats[pend])){if(pc)pc.d=1;else pc={d:1}}else if(S.stats[pend].po)pc={};else logEv(pend)}
  else if(a=='pw')pc.res=v
  else if(a=='pk'){if(isDl(S.stats[pend])){var q=pc;logEv(pend,q.x,q.y,q.res,v);if(q.tx!=null){var le=V.dup?V.dup.e:S.ev[S.ev.length-1];le.tx=+q.tx.toFixed(3);le.ty=+q.ty.toFixed(3)}}else logEv(pend,pc.x,pc.y,pc.res,v)}
  else if(a=='back'){if(pc&&pc.res)delete pc.res;else if(pc&&pc.d&&pc.x!=null&&isDl(S.stats[pend])){delete pc.tx;delete pc.ty;delete pc.d}else if(pc)pc=null;else pend=null}
  else if(a=='mt'){mapT=+v;mapP=0}
  else if(a=='mh')mapH=+v
  else if(a=='pt'){if(+v<0&&poT>=0)poV=poT;poT=+v}
  else if(a=='pv')poV=+v
  else if(a=='ph')poH=+v
  else if(a=='pr')poOff[v]=!poOff[v]
  else if(a=='plt')plT=+v
  else if(a=='ms')mapS=+v
  else if(a=='hp')hmP=!hmP
  else if(a=='fr')fr=v=='1'
  else if(a=='pls')plOn[v]=!plOn[v]
  else if(a=='pla'){var al=vis().every(function(s){return plOn[s.n]})&&!!plOn.__f&&!!plOn.__m;plOn={};if(!al){vis().forEach(function(s){plOn[s.n]=1});plOn.__f=1;plOn.__m=1}}
  else if(a=='sort'){if(sortK==v)sortD=-sortD;else{sortK=v;sortD=v=='#'?1:-1}}
  else if(a=='w1'){S.per=1;S.sec=0;warn=false}
  else if(a=='w2'){S.per=1;warn=false}
  else if(a=='w0')warn=false
  else if(a=='h2y'){if(S.per<2)S.h1=S.sec;S.sec=1800;S.per=2;warn2=false}
  else if(a=='h2n')warn2=false
  else if(a=='dt')dlT=+v
  else if(a=='dh')dlH=+v
  else if(a=='dln'){dlNoLn=!dlNoLn;lsSet('gaatracker.dlnolines',dlNoLn?1:null)}
  else if(a=='dr')dlOff[v]=!dlOff[v]
  else if(a=='mo')mapOff[v]=!mapOff[v]
  else if(a=='undo'&&V.ud&&V.ud.mid==S.mid){var ub=V.ud;V.ud=null;var un=JSON.parse(JSON.stringify(ub.e));un.id=newId();S.ev.push(un);S.ev.sort(function(a,b){return(a.per-b.per)||(a.sec-b.sec)||(a.id-b.id)});if(ub.cl&&S.vid){S.vid.cl=S.vid.cl||{};S.vid.cl[String(un.id)]=ub.cl}toast=''}
  else if(a=='undo'){var lt=V.tag&&(V.nw||[]).length?vEv(V.nw.pop()):null;if(lt){S.ev=S.ev.filter(function(x){return x!==lt});if(S.tid)S.del=(S.del||[]).concat(String(lt.id))}else for(var ui=S.ev.length-1;ui>=0;ui--)if(!S.tid||S.ev[ui].dv==DV||(HP&&S.ev[ui].hp==HP.slot)){var ue=S.ev.splice(ui,1)[0];if(S.tid)S.del=(S.del||[]).concat(String(ue.id));break}toast=''}
  else if(a=='del'){S.ev=S.ev.filter(function(e){return String(e.id)!=v});if(S.tid)S.del=(S.del||[]).concat(String(v))}
  else if(a=='copy'){var t=document.getElementById('csv');t.select();try{navigator.clipboard.writeText(t.value).catch(function(){document.execCommand('copy')})}catch(e){document.execCommand('copy')}b.textContent='Copied';return}
  else if(a=='saveset'){
    readTeamInputs();var st=parseStats();
    if(st)S.stats=st;if(tab=='set')closeSetup();else tab='live';setTimeout(function(){window.scrollTo(0,0)},0)}
  else if(plClipAct(a,v)){}
  else if(plAct(a,v)){}
  else if(dupAct(a,v)){}
  else if(ylAct(a,v)){}
  else if(alAct(a,v)){}
  else if(vAct(a,v)){}
  else if(xAct(a,v)){}
  else if(hAct(a,v)){}
  else if(hlAct(a,v)){}
  else if(acctAct(a,v)){}
  else if(teamAct(a,v)){}
  else if(hubAct(a,v)){}
  else if(a=='sst')stSub=v;
  else if(a=='ssm')stM=v;
  else if(a=='ssh')stH=v;
  else if(repAct(a,v)){}
  else if(sqAct(a,v)){}
  else if(adminAct(a,v)){}
  else if(a=='bk'){backup();return}
  else if(a=='l0')ldPend=null
  else if(a=='l1'){var bk=ldPend;ldPend=null;if(bk){(bk.squads||[]).forEach(function(q){if(q&&q.id&&!SQ.some(function(x){return x.id==q.id})){q.tid=null;SQ.push(q)}});saveSQ();if((bk.squads||[]).length)sqDirty(null);var yb=(bk.playlists||[]).filter(function(q){return q&&q.id&&Array.isArray(q.items)&&!YL.some(function(x){return x.id==q.id})});if(yb.length){yb.forEach(function(q){q.tid=null;q.pl=0;YL.push(q)});saveYL();ylDirty(null)}mergeH(bk.hist);bk.state.run=false;localStorage.setItem(K,JSON.stringify(bk.state));S=load()||def();newMatchUI();tab='live'}}
  else if(a=='vchk'){chkUpd();render();return}else if(a=='upd'){save();updGo=true;if(updW)updW.postMessage('skip');return}
  else if(a=='newm')nmOpen()
  else if(a=='nmt')nmT=v
  else if(a=='n0')nm=false
  else if(a=='n1'||a=='n2'){SY.track=nmT;saveSY();newMatch(a=='n1');tab='lu';window.scrollTo(0,0)}
  else if(a=='golv')tab='live'
  else if(a=='sub')subSt={st:1}
  else if(a=='lg')showLog=true
  else if(a=='lx')showLog=false
  else if(a=='sx')subSt=null
  else if(a=='son')subSt={st:2,on:+v}
  else if(a=='soff'){subSt.off=+v;subSt.st=3}
  else if(a=='sback'){if(subSt.st==3){subSt.st=2;subSt.off=null}else subSt={st:1}}
  else if(a=='sok'){var tm=S.team,sl=S.pitch[tm].indexOf(subSt.off);if(sl>=0){S.pitch[tm][sl]=subSt.on;var vc2=V.tag&&S.vid?vClock():null;S.subs.push({id:newId(),dv:DV,sec:vc2?vc2.sec:S.sec,per:vc2?vc2.per:S.per,team:tm,on:subSt.on,off:subSt.off,slot:sl+1})}subSt=null}
  else if(a=='sundo'){var tm2=S.team,li=-1;S.subs.forEach(function(s,i){if(s.team==tm2&&(!S.tid||s.dv==DV))li=i});if(li>=0){var u=S.subs.splice(li,1)[0];if(S.tid)S.sdel=(S.sdel||[]).concat(String(u.id));var s2=S.pitch[tm2].indexOf(u.on);if(s2>=0)S.pitch[tm2][s2]=u.off}subSt=null}
  save();render();
});
setInterval(function(){var n=Date.now();if(S.run){if(follower())S.sec=clockNow(S);else S.sec+=(n-last)/1000;var c=document.getElementById('clk');if(c)c.textContent=fmt(S.sec);sinceUpd();if(Math.floor(S.sec)%5==0)save()}last=n},500);
// ---- Match history and season stats ----
var HK=hk('gaatracker.hist.v1'),H=loadH(),hSeason=null,hTeam=null,hGrp=null,hGrpU=0,hAvg=1,hOn={},hSortK='apps',hSortD=-1,hDel=null;
function loadH(){try{var h=JSON.parse(localStorage.getItem(HK));return Array.isArray(h)?h.map(ren):[]}catch(e){return[]}}
function saveH(){try{localStorage.setItem(HK,JSON.stringify(H))}catch(e){}}
function stab(x){if(Array.isArray(x))return'['+x.map(stab).join(',')+']';if(x&&typeof x=='object')return'{'+Object.keys(x).filter(function(k){return x[k]!==undefined}).sort().map(function(k){return JSON.stringify(k)+':'+stab(x[k])}).join(',')+'}';return JSON.stringify(x)}
function mDate(m){return Math.floor(m.ev&&m.ev.length?Math.min.apply(null,m.ev.map(function(e){return e.id})):m.mid)}
function archive(){
  if(HP){hpSoon();return}if(!(S.ev.length||S.hlp)||S.noHist)return;
  var m=JSON.parse(JSON.stringify(S));if(!m.tid)m.run=false;delete m.u;m.date=mDate(m);var js=JSON.stringify(m);
  var i=H.findIndex(function(x){return x.mid==m.mid});
  if(i>=0){var o=Object.assign({},H[i]),m2=Object.assign({},m);delete o.u;if(m.tid){o.sec=m2.sec=0;o.team=m2.team=0}[o,m2].forEach(function(z){['del','sdel'].forEach(function(k){if(z[k])z[k]=z[k].map(String).sort()})});if(stab(o)===stab(m2))return}
  m.u=S.u=Date.now();if(i>=0)H[i]=m;else H.push(m);
  H.sort(function(a,b){return b.date-a.date});saveH();markDirty(m.mid);
}
function mergeH(list){(list||[]).forEach(function(m){if(!m||!m.mid||!m.teams||!Array.isArray(m.ev))return;ren(m);if(!m.date)m.date=mDate(m);var i=H.findIndex(function(x){return x.mid==m.mid});if(i>=0)H[i]=m;else H.push(m)});H.sort(function(a,b){return b.date-a.date});saveH()}
function yr(m){return new Date(m.date).getFullYear()}
// Score kept on one line ("1-02" used to break after the dash in narrow rows).
function mSc(m){return'<span style="white-space:nowrap">'+mScore(m,0)+' v '+mScore(m,1)+'</span>'}
function mScore(m,t){var g=0,p=0;m.ev.forEach(function(e){if(e.team==t){if(isG(e.stat))g++;else p+=e.p}});return g+'-'+String(p).padStart(2,'0')}
function nk(s){return String(s||'').trim().toLowerCase()}
function hGroups(){var g=[];(SY.teams||[]).forEach(function(t){var n=H.filter(function(m){return m.tid==t.id&&m.ev.length}).length;if(n)g.push({id:t.id,name:t.name,n:n})});
  var o=H.filter(function(m){return m.ev.length&&(!m.tid||!myTeam(m.tid))}).length;if(o)g.push({id:'',name:'My own matches',n:o});return g}
function season(){
  var G=hGroups();if(!hGrpU||!G.some(function(g){return g.id===hGrp})){var g0=G.length?G[0].id:null;if(g0!==hGrp){hGrp=g0;hTeam=null;hSeason=null}}
  var GH=H.filter(function(m){return!m.ev.length?false:hGrp?m.tid==hGrp:(!m.tid||!myTeam(m.tid))});
  var years=[];GH.forEach(function(m){var y=yr(m);if(years.indexOf(y)<0)years.push(y)});years.sort(function(a,b){return b-a});
  if(hSeason==null||(hSeason!=='all'&&years.indexOf(hSeason)<0))hSeason=years[0]||'all';
  var ms=GH.filter(function(m){return hSeason==='all'||yr(m)==hSeason});
  var tc={};ms.forEach(function(m){m.teams.forEach(function(t){var k=nk(t.name);if(!tc[k])tc[k]={name:t.name,n:0};tc[k].n++})});
  var teams=Object.keys(tc).map(function(k){return tc[k]}).sort(function(a,b){return b.n-a.n});
  if(!hTeam||!tc[nk(hTeam)])hTeam=teams.length?teams[0].name:null;
  return{years:years,ms:ms,teams:teams,groups:G}
}
function seasonRows(ms){
  var P={},order=[],stats=[];
  ms.forEach(function(m){
    var ti=nk(m.teams[0].name)==nk(hTeam)?0:nk(m.teams[1].name)==nk(hTeam)?1:-1;if(ti<0)return;
    var T=m.teams[ti],seen={},MN=minsOf(m,ti);
    m.stats.forEach(function(s){if(stats.indexOf(s.n)<0)stats.push(s.n)});
    var key=function(n){var nm=(T.players[n-1]||'').trim();return nm?'n:'+nk(nm):'#'+n},label=function(n){var nm=(T.players[n-1]||'').trim();return nm||'#'+n};
    var row=function(n){var k=key(n);if(!P[k]){P[k]={k:k,name:label(n),num:n,apps:0,min:0,g:0,p:0,c:{}};order.push(k)}if(!seen[k]){seen[k]=1;P[k].apps++;P[k].min+=(MN[n]||0)/60}return P[k]};
    for(var n=1;n<=15;n++)if((T.players[n-1]||'').trim())row(n);
    (m.subs||[]).forEach(function(s){if(s.team==ti)row(s.on)});
    m.ev.forEach(function(e){if(e.team!=ti||!e.num)return;var r=row(e.num);if(isG(e.stat))r.g++;else r.p+=e.p;r.c[e.stat]=(r.c[e.stat]||0)+1});
  });
  return{rows:order.map(function(k){return P[k]}),stats:stats}
}
function seasonMaps(tm){
  if(!tm.length)return'';
  var us=hTeam,pts=[],pl={},plo=[],c=function(a,v,on,l){return'<button data-a="'+a+'" data-v="'+esc(v)+'" class="'+(on?'on':'')+'">'+l+'</button>'};
  tm.forEach(function(m){var ti=nk(m.teams[0].name)==nk(us)?0:nk(m.teams[1].name)==nk(us)?1:-1;if(ti<0)return;var side=sMo?1-ti:ti,T=m.teams[side];
    var ls=m.stats.filter(function(s){return s.loc&&!s.po&&!isDl(s)});
    m.ev.forEach(function(e){if(e.team!=side||e.x==null)return;var isShot=ls.some(function(s){return s.n==e.stat});var isPo=!!e.res;if(sMk=='sh'?!isShot:!isPo)return;
      var nm=e.num?((T.players[e.num-1]||'').trim()||'#'+e.num):'',k=nm?'n:'+nk(nm):'';
      if(sMk=='sh'&&!sMo&&k&&!pl[k]){pl[k]=nm;plo.push(k)}
      pts.push({e:e,k:k})})});
  if(sMp&&!pl[sMp])sMp='';
  var sel=pts.filter(function(q){return!sMp||q.k==sMp}),nm0=sMo?'Opponents':us;
  var front,back,sum;
  if(sMk=='sh'){
    var dots=sel.map(function(q){var e=q.e,g=isG(e.stat),col=g?'#ffe600':e.p>0?'#ffffff':'#e5484d';return'<circle cx="'+e.x*145+'" cy="'+e.y*90+'" r="1.6" fill="'+col+'" stroke="'+(col=='#ffffff'?'#14181f':'#fff')+'" stroke-width=".4"/>'}).join('');
    front=pitch(LG+dots)+'<div class="mut"><span style="color:#ffe600;-webkit-text-stroke:.5px #667085">●</span> Goal · <span style="-webkit-text-stroke:.5px #667085;color:#fff">●</span> Point · <span style="color:#e5484d">●</span> Wide · attacking left to right</div>';
    back=secPitch(0,sel.map(function(q){return{d:(1-q.e.x)*145,y:q.e.y,e:q.e}}),SEC_SH,function(e){return e.p>0},'scores / shots in each sector',sMp?pl[sMp]:nm0)+'<div class="mut">Green is good, red is poor.</div>';
    sum=smc(sel.map(function(q){return q.e}));
  }else{
    var w=sel.filter(function(q){return q.e.res=='won'}).length;
    var dots2=sel.map(function(q){var e=q.e;return'<circle cx="'+e.x*145+'" cy="'+e.y*90+'" r="1.6" fill="'+(e.res=='won'?'#1f6feb':'#e5484d')+'" stroke="#fff" stroke-width=".4"/>'}).join('');
    front=pitch(dots2)+'<div class="mut"><span style="color:#1f6feb">●</span> Won · <span style="color:#e5484d">●</span> Lost · own goal on the left</div>';
    back=secPitch(0,sel.map(function(q){return{d:q.e.x*145,y:q.e.y,e:q.e}}),SEC_PO,function(e){return e.res=='won'},'won / taken in each sector',nm0)+'<div class="mut">Sectors: inside own 45, 45 to their 65, past their 65.</div>';
    sum='<div class="row" style="margin-top:0"><div style="background:var(--bg);border-radius:10px;padding:10px"><div class="mut">Won</div><b style="font-size:1.5rem">'+(sel.length?Math.round(w/sel.length*100)+'%':'–')+'</b></div><div style="background:var(--bg);border-radius:10px;padding:10px"><div class="mut">Taken</div><b style="font-size:1.5rem">'+sel.length+'</b></div></div>';
  }
  return'<div class="card"><h3>Season maps</h3><div class="mut">Every match in this list with a location logged.</div><div class="chp">'+c('smk','sh',sMk=='sh','Shots')+c('smk','po',sMk=='po','Puckouts')+'</div><div class="chp">'+c('smo',0,!sMo,esc(us))+c('smo',1,!!sMo,'Opponents')+'</div>'+
    (sMk=='sh'&&!sMo&&plo.length?'<label for="smp">Player</label><select id="smp"><option value="">All players</option>'+plo.sort(function(a,b){return pl[a].localeCompare(pl[b])}).map(function(k){return'<option value="'+esc(k)+'"'+(sMp==k?' selected':'')+'>'+esc(pl[k])+'</option>'}).join('')+'</select>':'')+
    sum+(sel.length?flipBox('smap',front,back):'<div class="mut" style="margin-top:8px">No '+(sMk=='sh'?'shot':'puckout')+' locations logged yet.</div>')+'</div>'}
app.addEventListener('change',function(ev){var id=ev.target.id;if(id=='mapp'){mapP=+ev.target.value;render()}else if(id=='smp'){sMp=ev.target.value;render()}});
function histView(){
  if(!H.length)return'<div class="card"><h3>History</h3><div class="mut">Every match you log is kept here automatically. Log a stat on the Live tab and it will show up.</div></div>';
  var z=season(),c=function(a,v,on,l){return'<button data-a="'+a+'" data-v="'+esc(v)+'" class="'+(on?'on':'')+'">'+l+'</button>'};
  var h=subTabs('ssh',[['ma','Matches'],['pl','Players'],['mp','Maps']],stH)+(z.groups.length>1?'<div class="card"><h3>Matches from</h3><div class="chp" style="margin-bottom:0">'+z.groups.map(function(g){return c('hg',g.id,g.id===hGrp,esc(g.name)+' <span class="mut">'+g.n+'</span>')}).join('')+'</div></div>':'')+(stH=='ma'?'':'<div class="card"><h3>'+(z.groups.length>1?esc(z.groups.filter(function(g){return g.id===hGrp})[0].name)+' · season':'Season')+'</h3><div class="chp">'+z.years.map(function(y){return c('hy',y,hSeason==y,y)}).join('')+(z.years.length>1?c('hy','all',hSeason==='all','All'):'')+'</div><div class="mut">Your team</div><div class="chp">'+z.teams.map(function(t){return c('ht',t.name,nk(t.name)==nk(hTeam),esc(t.name)+' <span class="mut">'+t.n+'</span>')}).join('')+'</div></div>');
  var tm=z.ms.filter(function(m){return m.teams.some(function(t){return nk(t.name)==nk(hTeam)})}),sr=seasonRows(tm),rows=sr.rows;
  var cols=sr.stats.filter(function(n){return hOn[n]});
  var tot=function(r){return r.g*3+r.p},val=function(r,k){var v=k=='apps'?r.apps:k=='name'?0:k=='min'?r.min:k=='$'?tot(r):(r.c[k]||0);return(hAvg&&k!='apps'&&r.apps)?v/r.apps:v};
  var f=function(v){return hAvg?(Math.round(v*10)/10).toFixed(1):String(v)};
  rows.sort(function(a,b){if(hSortK=='name')return a.name.localeCompare(b.name)*hSortD;return(val(a,hSortK)-val(b,hSortK))*hSortD||a.name.localeCompare(b.name)});
  var th=function(k,l){return'<th class="sh'+(hSortK==k?' on':'')+'" data-a="hs" data-v="'+esc(k)+'">'+esc(l)+(hSortK==k?(hSortD<0?' ▼':' ▲'):'')+'</th>'};
  if(stH=='pl')h+='<div class="card"><h3>'+esc(hTeam)+' players</h3><div class="mut">'+tm.length+' match'+(tm.length==1?'':'es')+(hSeason==='all'?'':' in '+hSeason)+'. A player counts as playing if named in the starting 15, subbed on, or logged a stat. Minutes come from the match clock and the subs you log.</div><div class="row">'+c('ha',1,hAvg,'Per match')+c('ha',0,!hAvg,'Season totals')+'</div><div class="mut" style="margin-top:8px">Tap a stat to add it as a column.</div><div class="chp">'+sr.stats.map(function(n){return c('hc',n,hOn[n],esc(n))}).join('')+'</div>'+(rows.length?'<div class="sw"><table><tr>'+th('name','Player')+th('apps','Games')+th('min',hAvg?'Mins/game':'Mins')+th('$',hAvg?'Pts/match':'Score')+cols.map(function(n){return th(n,n)}).join('')+'</tr>'+rows.map(function(r){return'<tr><td>'+esc(r.name)+'</td><td>'+r.apps+'</td><td>'+Math.round(val(r,'min'))+'</td><td>'+(hAvg?f(val(r,'$')):r.g+'-'+String(r.p).padStart(2,'0'))+'</td>'+cols.map(function(n){return'<td>'+f(val(r,n))+'</td>'}).join('')+'</tr>'}).join('')+'</table></div>':'<div class="mut" style="margin-top:8px">No player stats for this team yet.</div>')+'</div>';
  if(stH=='mp')h+=seasonMaps(tm)||none('Season maps','No shots or puckouts with a location for this team yet.');
  if(stH=='ma')h+='<div class="card"><h3>Matches ('+z.ms.length+')</h3>'+z.ms.map(function(m){var cur=m.mid==S.mid;return'<div class="ev evm"><span><b class="t0">'+esc(m.teams[0].name)+'</b> '+mSc(m)+' <b class="t1">'+esc(m.teams[1].name)+'</b><br><span class="mut">'+new Date(m.date).toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short',year:'numeric'})+' · '+m.ev.length+' events'+(cur?' · <b>on Live now</b>':'')+(m.tid?' · '+(myTeam(m.tid)?esc(myTeam(m.tid).name):'team'):'')+'</span></span><span class="evb">'+(cur?'':'<button data-a="ho" data-v="'+m.mid+'">Open</button>')+'<button data-a="rep" data-v="'+m.mid+'">Report</button>'+(!m.tid&&AU&&(SY.teams||[]).length?'<button data-a="tmo" data-v="'+m.mid+'">To team</button>':'')+(!m.tid||isOwner(m.tid)?'<button data-a="hd" data-v="'+m.mid+'">Delete</button>':'')+'</span></div>'}).join('')+'<div class="mut" style="margin-top:6px">Open loads a match back into Live and Stats to view or fix it. On a team match, Open also lets you log stats alongside other coaches tracking it live. The match you are on now is saved to history first.</div></div>';
  return h;
}
function hDelBox(){if(!hDel)return'';var m=H.filter(function(x){return x.mid==hDel})[0];if(!m){hDel=null;return''}var cur=m.mid==S.mid;return'<div class="bd" data-a="hd0"></div><div class="sheet"><h3>Delete this match from history?</h3><div class="mut" style="margin-bottom:8px"><b>'+esc(m.teams[0].name)+' '+mSc(m)+' '+esc(m.teams[1].name)+'</b>, '+new Date(m.date).toLocaleDateString()+'.<br>It will no longer count in season stats. This cannot be undone unless you have a backup file.'+(cur?' The match stays on the Live tab but will not be added to history again.':'')+'</div><div class="sg" style="grid-template-columns:1fr"><button data-a="hd1" style="border-color:var(--b);color:var(--b);font-weight:600">Delete from history</button><button data-a="hd0">Cancel</button></div></div>'}
function hAct(a,v){
  if(a=='hy')hSeason=v==='all'?'all':+v;
  else if(a=='ht'){hTeam=v;hOn={};sMp=''}
  else if(a=='smk'){sMk=v;sMp=''}
  else if(a=='smo'){sMo=+v;sMp=''}
  else if(a=='hg'){hGrp=v;hGrpU=1;hTeam=null;hSeason=null;hOn={};sMp=''}
  else if(a=='ha')hAvg=+v;
  else if(a=='hc')hOn[v]=!hOn[v];
  else if(a=='hs'){if(hSortK==v)hSortD=-hSortD;else{hSortK=v;hSortD=v=='name'?1:-1}}
  else if(a=='hd')hDel=+v;
  else if(a=='hd0')hDel=null;
  else if(a=='hd1'){if(hDel==S.mid)S.noHist=1;markDel(hDel);H=H.filter(function(x){return x.mid!=hDel});saveH();hDel=null}
  else if(a=='ho'&&MD=='pm'){pickMatch(+v);if(pkMsg)tab='pick'}
  else if(a=='ho'){var m=H.filter(function(x){return x.mid==+v})[0];if(m){if(!S.tid)S.run=false;save();localStorage.setItem(K,JSON.stringify(m));S=load()||def();newMatchUI();tab='an';stSub='m'}}
  else return false;
  return true;
}

// ---- Accounts and sync (Supabase) ----
var SB_URL='https://tgsqhlogashxkufdhbwf.supabase.co',SB_KEY='sb_publishable_Iue6R4PGLAIuma1PvnH8uQ_yspa3sob';
var AK=hk('gaatracker.auth.v1'),YK=hk('gaatracker.sync.v1');
var AU=lsGet(AK),SY=lsGet(YK)||newSY(0);
(function(){var d=newSY(SY.intro);for(var k in d)if(SY[k]===undefined)SY[k]=d[k];if(SY.dels){for(var m in SY.dels)SY.pdel[m]=1;delete SY.dels}})();
function newSY(intro){return{dirty:{},pdel:{},tdel:{},cursor:'',tc:{},teams:[],track:'',role:'',last:0,err:'',intro:intro?1:0}}
var lg={step:1,email:'',pw:'',code:'',name:'',kind:'',msg:'',busy:false},syncing=false,askUp=false,syncT=0;
function lsGet(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}}
function lsSet(k,v){try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function saveSY(){lsSet(YK,SY)}
function sbFetch(path,opt){opt=opt||{};var h={'apikey':SB_KEY,'Content-Type':'application/json'};if(opt.auth&&AU)h.Authorization='Bearer '+AU.access_token;for(var k in(opt.headers||{}))h[k]=opt.headers[k];
  return fetch(SB_URL+path,{method:opt.method||'GET',headers:h,body:opt.body?JSON.stringify(opt.body):undefined}).then(function(r){return r.text().then(function(t){var j=null;try{j=t?JSON.parse(t):null}catch(e){}if(!r.ok){var err=new Error((j&&(j.msg||j.message||j.error_description||j.error))||('Error '+r.status));err.status=r.status;throw err}return j})})}
function setSession(j){AU={access_token:j.access_token,refresh_token:j.refresh_token,expires_at:j.expires_at||(Math.floor(Date.now()/1000)+(j.expires_in||3600)),user:{id:j.user.id,email:j.user.email}};lsSet(AK,AU)}
function fresh(){if(!AU)return Promise.reject(new Error('Not signed in'));if(AU.expires_at-60>Date.now()/1000)return Promise.resolve();
  return sbFetch('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:AU.refresh_token}}).then(setSession).catch(function(e){if(e.status>=400&&e.status<500){AU=null;lsSet(AK,null);SY.err='Signed out. Please sign in again.';saveSY()}throw e})}
function lgGo(mode){var em=lg.email.trim(),pw=lg.pw;
  if(!/^\S+@\S+\.\S+$/.test(em)){lg.msg='Enter a valid email address.';return render()}
  if(pw.length<6){lg.msg='Passwords need at least 6 characters.';return render()}
  if(!navigator.onLine){lg.msg='You are offline. Sign in when you have signal.';return render()}
  lg.busy=true;lg.msg='';render();
  var kind=null,cd=lg.code.toUpperCase().replace(/[^A-Z0-9]/g,''),nm=lg.name.trim(),stop=function(m){var e=new Error(m);e.own=1;throw e};
  var req=mode!='new'?sbFetch('/auth/v1/token?grant_type=password',{method:'POST',body:{email:em,password:pw}}):
    // Which kind of code is it? 404 means invites.sql has not been run yet: sign up as before and ask for the code afterwards.
    sbFetch('/rest/v1/rpc/check_code',{method:'POST',body:{p_code:cd}}).catch(function(e){if(e.status==404)return null;throw e}).then(function(k){kind=k;
      if(k===''){lg.kind='';stop(cd?'That code isn\'t valid. Check it, or ask for a new one.':'Enter the code you were sent.')}
      if(k=='player'&&nm.length<2){var first=lg.kind!='player';lg.kind='player';stop(first?'That\'s a player code. Add your name, then tap Create account again.':'Enter your name as it is on the team sheet.')}
      return sbFetch('/auth/v1/signup',{method:'POST',body:{email:em,password:pw,data:k=='player'?{code:cd,name:nm}:{code:cd}}})});
  req.then(function(j){if(!j||!j.access_token){lg.msg='Account created, but Supabase wants the email confirmed first. Turn off "Confirm email" in Supabase, then sign in.';return}
    setSession(j);SY=newSY(1);if(mode=='new'){SY.onb=kind===null?1:kind=='invite'?0:2;if(kind===null){tm.code=cd;pj.code=cd}}
    saveSY();lg={step:1,email:'',pw:'',code:'',name:'',kind:'',msg:'',busy:false};tab=homeTab();
    if(kind=='player')syncNow();else if(H.length){askUp=true;if(SY.onb==2)syncNow()}else syncNow()})
  .catch(function(e){var m=e.message||'';lg.msg=e.own?m:/invalid login/i.test(m)?'Wrong email or password.':/banned/i.test(m)?'This account has been blocked. Contact the person who runs the app.':/already registered|already been registered/i.test(m)?'There is already an account with that email. Use Sign in.':/saving new user/i.test(m)?'The account wasn\'t created. The code may have just been used, so ask for a new one.':'Could not '+(mode=='new'?'create the account':'sign in')+': '+m})
  .then(function(){lg.busy=false;render()})}
function signOut(){var t=AU&&AU.access_token;if(t)fetch(SB_URL+'/auth/v1/logout',{method:'POST',headers:{apikey:SB_KEY,Authorization:'Bearer '+t}}).catch(function(){});AU=null;lsSet(AK,null);SY=newSY(1);saveSY();PL={teams:[],m:{}};savePL();plTab='me';render()}
function markDirty(mid){if(AU){SY.dirty[mid]=1;saveSY();if(!syncT)syncT=setTimeout(function(){syncT=0;syncNow()},S.tid?2000:10000)}}
function markDel(mid){if(AU){var m=H.filter(function(x){return x.mid==mid})[0];delete SY.dirty[mid];if(m&&m.tid)SY.tdel[mid]=m.tid;else SY.pdel[mid]=1;saveSY();setTimeout(syncNow,500)}}
function rowsMerge(list,tid,curKey){
  var ch=false;(list||[]).forEach(function(r){
    if(tid)SY.tc[tid]=r.updated_at;else SY.cursor=r.updated_at;
    if(r.mid==-1){if(!r.deleted&&sqIn(r.data,tid))ch=true;return}
    if(r.mid==-2){if(!r.deleted)ylIn(r.data,tid);return}
    if(SY.dirty[r.mid]&&!tid)return;
    var i=H.findIndex(function(x){return x.mid==r.mid});
    if(i>=0&&(H[i].tid||null)!==(tid||null))return; // belongs to the other side (moved), leave it
    if(r.deleted){if(i>=0){H.splice(i,1);ch=true}if(r.mid==S.mid){S.noHist=1;try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}}return}
    var d=ren(r.data);if(!d||!d.teams)return;d.tid=tid||null;
    if(tid){
      if(d.mid==S.mid){var before=JSON.stringify(S.ev.length)+S.subs.length+(S.cu||0);S=mergeMatch(S,d);try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}vidWas=vidSig();if(i>=0)H[i]=d;else H.push(d);archive();ch=true;return}
      if(i<0){if(!d.ev.length&&!d.run)return;H.push(d);ch=true;return}var mg=mergeMatch(H[i],d);if(JSON.stringify(mg)!==JSON.stringify(H[i])){H[i]=mg;ch=true}
      if(mg.ev.length!=d.ev.length||(mg.subs||[]).length!=(d.subs||[]).length||(mg.del||[]).length!=(d.del||[]).length||stab(mg.vid||null)!==stab(d.vid||null)){mg.u=Date.now();SY.dirty[mg.mid]=1}return}
    if(i<0){H.push(d);ch=true}else if((H[i].u||0)<(d.u||0)){H[i]=d;ch=true}
    if(d.mid==S.mid&&!S.run&&(S.u||0)<(d.u||0)){localStorage.setItem(K,JSON.stringify(d));S=load()||S}
  });
  return ch}
function myTeam(id){return(SY.teams||[]).filter(function(t){return t.id==id})[0]}
function isOwner(id){var t=myTeam(id);return!!(t&&AU&&t.owner==AU.user.id)}
function dropTeamLocal(ids){YL=YL.filter(function(q){return!q.tid||ids.indexOf(q.tid)<0});saveYL();if(typeof SQ!='undefined'){SQ=SQ.filter(function(q){return!q.tid||ids.indexOf(q.tid)<0});saveSQ()} // teams this account is no longer in: take their matches off this phone
  var ch=false;H=H.filter(function(m){if(m.tid&&ids.indexOf(m.tid)>=0){delete SY.dirty[m.mid];ch=true;return false}return true});
  if(S.tid&&ids.indexOf(S.tid)>=0){S.tid=null;S.noHist=1;try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}}
  if(SY.track&&ids.indexOf(SY.track)>=0)SY.track='';
  ids.forEach(function(id){delete SY.tc[id];Object.keys(SY.tdel).forEach(function(k){if(SY.tdel[k]==id)delete SY.tdel[k]})});
  if(ch)saveH();saveSY()}
function loadTeams(){
  return sbFetch('/rest/v1/teams?select=id,name,code,owner,team_members(user_id,email,role)&order=created_at.asc',{auth:1}).then(function(list){
    var now=(list||[]).map(function(t){return{id:t.id,name:t.name,code:t.code,owner:t.owner,members:(t.team_members||[]).sort(function(a,b){return a.role=='owner'?-1:b.role=='owner'?1:String(a.email).localeCompare(b.email)})}});
    var gone=(SY.teams||[]).map(function(t){return t.id}).filter(function(id){return!now.some(function(t){return t.id==id})});
    SY.teams=now;saveSY();if(gone.length)dropTeamLocal(gone)})}
function syncNow(){
  if(HP)return hpSync();
  if(!AU||syncing||!navigator.onLine)return Promise.resolve();syncing=true;rSync();
  var sentD={},sentP={},sentT={},sentQ={},sentY={};
  return fresh().then(function(){touchSeen()}).then(loadTeams).then(loadRole).then(loadPlayerSide).then(function(){
    sentD=Object.assign({},SY.dirty);sentP=Object.assign({},SY.pdel);sentT=Object.assign({},SY.tdel);sentQ=Object.assign({},SY.sqd||{});sentY=Object.assign({},SY.yld||{});var QR=sqRows();
    var mine=[],byTeam={};
    Object.keys(sentD).forEach(function(mid){var m=H.filter(function(x){return x.mid==mid})[0];if(!m)return;
      if(m.tid){if(!myTeam(m.tid))return;(byTeam[m.tid]=byTeam[m.tid]||[]).push({team_id:m.tid,mid:+mid,data:m,deleted:false})}
      else mine.push({user_id:AU.user.id,mid:+mid,data:m,deleted:false})});
    Object.keys(sentP).forEach(function(mid){mine.push({user_id:AU.user.id,mid:+mid,data:{},deleted:true})});
    Object.keys(sentT).forEach(function(mid){var t=sentT[mid];if(myTeam(t))(byTeam[t]=byTeam[t]||[]).push({team_id:t,mid:+mid,data:{},deleted:true})});
    if(QR.own)mine.push({user_id:AU.user.id,mid:-1,data:{squads:QR.own},deleted:false});Object.keys(QR.teams).forEach(function(t){(byTeam[t]=byTeam[t]||[]).push({team_id:t,mid:-1,data:{squads:QR.teams[t]},deleted:false})});
    ylRows(sentY,mine,byTeam);
    var up=function(path,rows){return rows.length?sbFetch(path,{method:'POST',auth:1,headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:rows}):Promise.resolve()};
    var p=up('/rest/v1/matches?on_conflict=user_id,mid',mine);
    Object.keys(byTeam).forEach(function(t){p=p.then(function(){return up('/rest/v1/team_matches?on_conflict=team_id,mid',byTeam[t])})});
    return p;
  }).then(function(){
    Object.keys(sentD).forEach(function(k){delete SY.dirty[k]});Object.keys(sentP).forEach(function(k){delete SY.pdel[k]});Object.keys(sentT).forEach(function(k){delete SY.tdel[k]});Object.keys(sentQ).forEach(function(k){if(SY.sqd)delete SY.sqd[k]});Object.keys(sentY).forEach(function(k){if(SY.yld&&SY.yld[k]===sentY[k])delete SY.yld[k]});saveSY();
    return sbFetch('/rest/v1/matches?select=mid,data,deleted,updated_at&order=updated_at.asc'+(SY.cursor?'&updated_at=gt.'+encodeURIComponent(SY.cursor):''),{auth:1});
  }).then(function(list){
    var ch=rowsMerge(list,null),p=Promise.resolve();
    (SY.teams||[]).forEach(function(t){p=p.then(function(){var c=SY.tc[t.id];return sbFetch('/rest/v1/team_matches?select=mid,data,deleted,updated_at&team_id=eq.'+t.id+'&order=updated_at.asc'+(c?'&updated_at=gt.'+encodeURIComponent(c):''),{auth:1}).then(function(l){if(rowsMerge(l,t.id))ch=true})})});
    return p.then(function(){if(ch){H.sort(function(a,b){return b.date-a.date});saveH()}SY.last=Date.now();SY.err='';saveSY()});
  }).catch(function(e){SY.err=navigator.onLine?e.message:'';saveSY()}).then(function(){syncing=false;bgRender()});
}
function touchSeen(){if(!AU||Date.now()-(SY.seen||0)<300000)return;SY.seen=Date.now();saveSY();sbFetch('/rest/v1/rpc/touch_seen',{method:'POST',auth:1,body:{}}).catch(function(){})}
function rSync(){var el=document.getElementById('syst');if(el)el.innerHTML=syncTxt()}
function ago(t){var s=Math.round((Date.now()-t)/1000);return s<60?'just now':s<3600?Math.round(s/60)+' min ago':s<86400?Math.round(s/3600)+' h ago':s<86400*14?Math.round(s/86400)+(Math.round(s/86400)==1?' day ago':' days ago'):new Date(t).toLocaleDateString()}
function syncTxt(){if(!AU)return'';var n=Object.keys(SY.dirty).length+Object.keys(SY.pdel).length+Object.keys(SY.tdel).length;
  if(syncing)return'Syncing…';if(!navigator.onLine)return'Offline. '+(n?n+' change'+(n==1?'':'s')+' will sync when you have signal.':'Everything is saved on this phone.');
  if(SY.err)return'<span style="color:var(--b)">Sync problem: '+esc(SY.err)+'</span>';return SY.last?'Synced '+ago(SY.last)+(n?', '+n+' waiting':''):'Not synced yet'}
function acctCard(){
  if(!AU)return'<div class="card"><h3>Account</h3><div class="mut" style="margin-bottom:8px">Sign in to keep your matches safe and see them on any device. You can finish this match first.'+(SY.err?'<br><span style="color:var(--b)">'+esc(SY.err)+'</span>':'')+'</div><div class="row" style="margin-top:0"><button data-a="lgo" class="on">Sign in or create account</button></div><div class="mut" style="margin-top:6px"><a href="privacy.html" target="_blank" rel="noopener">Privacy policy</a></div></div>';
  return'<div class="card"><h3>Account</h3><div>Signed in as <b>'+esc(AU.user.email)+'</b></div><div class="mut" id="syst" style="margin:4px 0 0">'+syncTxt()+'</div><div class="row"><button data-a="sync">Sync now</button><button data-a="so">Sign out</button></div><div class="mut" style="margin-top:6px">Signing out keeps your matches on this device, but you need to sign in again to use the app.</div><div class="row"><button data-a="dla" style="color:var(--b);border-color:var(--b)">Delete account</button></div><div class="mut" style="margin-top:6px"><a href="privacy.html" target="_blank" rel="noopener">Privacy policy</a></div></div>'}
// The app needs an account. Someone whose sign-in runs out in the middle of a match can finish it first.
function midMatch(){if(MD!='md'||S.ft)return false;if(S.run)return true;var m=H.filter(function(x){return x.mid==S.mid})[0];return!!(m&&S.ev.length&&Date.now()-(m.u||0)<2*36e5)}
function locked(){return!HP&&!AU&&!midMatch()}
function loginView(){
  var nw=lg.step==2,h='<div class="card" style="margin-top:8vh;padding:20px 16px"><div style="text-align:center;margin-bottom:12px"><img src="icons/icon-192.png" alt="" width="64" height="64" style="border-radius:14px"><h2 style="margin:8px 0 4px">Stats tracker</h2><div class="mut">'+(nw?'You need a code to create an account.':'Sign in to use the app.')+'</div></div>';
  if(SY.err&&!nw)h+='<div class="mut" style="margin-bottom:10px;color:var(--b)">You have been signed out. Please sign in again.</div>';
  h+='<div class="row" style="margin:0 0 12px"><button data-a="lgm" data-v="1" class="'+(nw?'':'on')+'">Sign in</button><button data-a="lgm" data-v="2" class="'+(nw?'on':'')+'">Create account</button></div>';
  h+='<label for="em">Email</label><input id="em" type="email" inputmode="email" autocomplete="email" placeholder="you@example.com" value="'+esc(lg.email)+'"><label for="pw">Password'+(nw?' (at least 6 characters)':'')+'</label><input id="pw" type="password" autocomplete="'+(nw?'new-password':'current-password')+'" value="'+esc(lg.pw)+'">';
  if(nw)h+='<label for="lgc">Code</label><input id="lgc" maxlength="12" autocapitalize="characters" autocomplete="off" placeholder="K7Q-4FM" value="'+esc(lg.code)+'">'+(lg.kind=='player'?'<label for="lgn">Your name, as on the team sheet</label><input id="lgn" maxlength="60" autocomplete="name" placeholder="e.g. Sean Dunne" value="'+esc(lg.name)+'">':'')+'<div class="mut" style="margin:-4px 0 12px">The coach, player or invite code you were sent. No code? Ask your coach.</div>';
  h+='<button data-a="lgs" class="on" style="width:100%"'+(lg.busy?' disabled':'')+'>'+(lg.busy?'Please wait…':nw?'Create account':'Sign in')+'</button>';
  if(lg.msg)h+='<div class="mut" style="margin-top:10px">'+esc(lg.msg)+'</div>';
  return h+(nw||!locked()?'':'<div class="row" style="margin-top:12px"><button data-a="hlc">Helping at a match? Use your code</button></div>')+(H.length?'<div class="mut" style="margin-top:12px">The '+(H.length==1?'match':H.length+' matches')+' saved on this device '+(H.length==1?'is':'are')+' safe. You can add '+(H.length==1?'it':'them')+' to your account after you sign in.</div>':'')+(locked()?'':'<div class="row" style="margin-top:16px"><button data-a="lgx">Back to the match</button></div>')+'<div class="mut" style="margin-top:12px;text-align:center"><a href="privacy.html" target="_blank" rel="noopener">Privacy policy</a></div></div>'}
var dla=null;
function dlaBox(){if(!dla||!AU)return'';var hd='<div class="bd" data-a="dlx"></div><div class="sheet"><h3>Delete your account?</h3>';
  if(dla.step!=2)return hd+'<div class="mut" style="margin-bottom:8px">This permanently deletes <b>'+esc(AU.user.email)+'</b> and everything saved to it online:</div><ul class="mut" style="margin:0 0 8px;padding-left:20px"><li>your personal matches and saved squads</li><li>teams you own with no other coaches, and their matches</li><li>your place on any other team</li></ul><div class="mut" style="margin-bottom:8px">Teams you own that have other coaches are handed to the coach who joined first, so they keep their matches. This can\'t be undone.</div><label class="mut" style="display:flex;gap:8px;align-items:center;margin:10px 0"><input type="checkbox" id="dlclr"'+(dla.clr?' checked':'')+' style="width:auto"> Also clear all matches from this phone</label><div class="row"><button data-a="dlx">Cancel</button><button data-a="dl2" style="color:var(--b);border-color:var(--b)">Continue</button></div></div>';
  return hd+'<div class="mut" style="margin-bottom:8px">Last check: your account and its online data will be gone for good'+(dla.clr?', and this phone will be cleared':'')+'.</div>'+(dla.msg?'<div class="mut" style="color:var(--b);margin-bottom:8px">'+esc(dla.msg)+'</div>':'')+'<div class="row"><button data-a="dlx"'+(dla.busy?' disabled':'')+'>Cancel</button><button data-a="dlgo" class="on" style="background:var(--b);border-color:var(--b);color:#fff"'+(dla.busy?' disabled':'')+'>'+(dla.busy?'Deleting…':'Delete my account')+'</button></div></div>'}
function delAccount(){dla.busy=true;dla.msg='';render();var clr=dla.clr;
  fresh().then(function(){return sbFetch('/rest/v1/rpc/delete_account',{method:'POST',auth:1,body:{}})}).then(function(){
    dla=null;AU=null;lsSet(AK,null);SY=newSY(1);saveSY();PL={teams:[],m:{}};savePL();
    if(clr){try{Object.keys(localStorage).filter(function(k){return/^gaatracker\./.test(k)}).forEach(function(k){localStorage.removeItem(k)})}catch(e){}location.reload();return}
    toast='Account deleted';render()
  }).catch(function(e){if(!dla)return;dla.busy=false;dla.msg=/function|404|schema cache/i.test(e.message||'')?'Account deletion isn\'t switched on yet. Please try again later.':(e.message||'Could not delete. Check your connection and try again.');render()})}
function upBox(){if(!askUp||!AU)return'';return'<div class="bd"></div><div class="sheet"><h3>Add this phone\'s matches to your account?</h3><div class="mut" style="margin-bottom:8px">There '+(H.length==1?'is 1 match':'are '+H.length+' matches')+' saved on this phone. Adding them uploads them to '+esc(AU.user.email)+' so they are safe and show on your other devices. Nothing is deleted from this phone either way.</div><div class="sg" style="grid-template-columns:1fr"><button data-a="up1" class="on">Add them to my account</button><button data-a="up0">Not now, keep them on this phone only</button></div></div>'}
function acctAct(a,v){
  if(a=='lgo'){tab='login';lg.step=1;lg.msg=''}
  else if(a=='lgs')lgGo(lg.step==2?'new':'in');
  else if(a=='lgm'){lg.step=+v;lg.msg=''}
  else if(a=='lgx')tab=homeTab()
  else if(a=='so')signOut();
  else if(a=='dla')dla={step:1,clr:1};
  else if(a=='dlx'){if(!dla||!dla.busy)dla=null}
  else if(a=='dl2'){var cb=document.getElementById('dlclr');dla.clr=cb?cb.checked:dla.clr;dla.step=2}
  else if(a=='dlgo'){if(dla&&!dla.busy)delAccount()}
  else if(a=='sync')syncNow();
  else if(a=='up1'){askUp=false;H.forEach(function(m){SY.dirty[m.mid]=1});saveSY();syncNow()}
  else if(a=='up0'){askUp=false;syncNow()}
  else return false;
  return true}
app.addEventListener('input',function(ev){if(ev.target.id=='em')lg.email=ev.target.value;else if(ev.target.id=='pw')lg.pw=ev.target.value;else if(ev.target.id=='lgc'){lg.code=ev.target.value;lg.msg=''}else if(ev.target.id=='lgn')lg.name=ev.target.value});
app.addEventListener('keydown',function(ev){if(ev.key=='Enter'&&/^(em|pw|lgc|lgn)$/.test(ev.target.id)){ev.preventDefault();lgGo(lg.step==2?'new':'in')}});
window.addEventListener('online',function(){syncNow()});window.addEventListener('offline',rSync);
setInterval(function(){if(document.visibilityState==='visible')syncNow()},60000);
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible')syncNow()});
if(locked())tab='login';

// ---- Teams ----
var tm={name:'',code:'',msg:'',busy:false,sheet:null,typed:'',copy:true};
function inviteTxt(k,team,code){var pl=k=='player',iv=k=='invite';return(iv?'You\'re invited to use Stats tracker.':pl?'You\'re invited to see your stats for '+team+' on Stats tracker.':'You\'re invited to coach '+team+' on Stats tracker.')+'\n\n'+(iv?'INVITE CODE':pl?'PLAYER CODE':'COACH CODE')+':\n'+String(code||'').toUpperCase()+'\n\n1. Open https://cathalholl.github.io/Stats-app/\n2. Tap "Create account"\n3. Enter your email, a password and the code above'+(pl?'\n4. Type your name exactly as it is on the team sheet':'')+(iv?'\n\nThe code works once and lasts 7 days.':'')+(!pl&&!iv?'\n\nAlready have an account? Sign in and enter the code in Teams.':'')}
function codeBox(code,lab,a,v){return'<div class="codebx"><div class="mut">'+lab+'</div><div class="codev">'+fmtCode(code)+'</div><button data-a="ccp" data-v="'+esc(String(code))+'">Copy code</button></div>'}
function copyCode(c){var done=function(){toast='§Code '+fmtCode(c)+' copied';render()};try{navigator.clipboard.writeText(String(c)).then(done,function(){toast='§Code: '+fmtCode(c);render()})}catch(e){toast='§Code: '+fmtCode(c);render()}}
function fmtCode(c){c=String(c||'');return c.length==6?c.slice(0,3)+'-'+c.slice(3):c.length==8?c.slice(0,4)+'-'+c.slice(4):c.length==10?c.slice(0,5)+'-'+c.slice(5):c}
function teamCall(fn,body,ok){if(!navigator.onLine){tm.msg='You need signal to change teams.';return render()}
  tm.busy=true;tm.msg='';render();
  return fresh().then(function(){return sbFetch('/rest/v1/rpc/'+fn,{method:'POST',auth:1,body:body})}).then(function(j){if(ok)ok(j);return syncNow()})
  .catch(function(e){tm.msg=e.message}).then(function(){tm.busy=false;render()})}
function teamDel(path,ok){if(!navigator.onLine){tm.msg='You need signal to change teams.';return render()}
  tm.busy=true;tm.msg='';render();
  return fresh().then(function(){return sbFetch(path,{method:'DELETE',auth:1,headers:{Prefer:'return=minimal'}})}).then(function(){if(ok)ok();return syncNow()})
  .catch(function(e){tm.msg=e.message}).then(function(){tm.busy=false;render()})}
function setTrack(id){SY.track=id||'';saveSY();if(!S.ev.length){S.tid=id||null;if(S.tid&&!S.host)stampClock()}}
function teamCard(){
  if(!AU)return'';var T=SY.teams||[],c=function(a,v,on,l){return'<button data-a="'+a+'" data-v="'+esc(v)+'" class="'+(on?'on':'')+'">'+l+'</button>'};
  var h='<div class="card"><h3>Your teams</h3>';
  if(!T.length)h+='<div class="mut" style="margin-bottom:8px">Share matches with other coaches. Create a team and send them its join code, or join a team with a code you were given.</div>';
  T.forEach(function(t){var own=t.owner==AU.user.id;
    h+='<div style="border:1px solid var(--bd);border-radius:12px;padding:10px;margin-bottom:10px"><div style="display:flex;justify-content:space-between;gap:8px"><b>'+esc(t.name)+'</b><span class="mut">'+(own?'You own this team':'Coach')+'</span></div>';
    if(own)h+=codeBox(t.code,'Coach code')+'<div class="row" style="margin-top:4px"><button data-a="tsh" data-v="'+t.id+'">Share code</button><button data-a="tnc" data-v="'+t.id+'">New code</button></div>';
    h+='<div class="mut" style="margin-top:8px">Members ('+t.members.length+')</div>'+t.members.map(function(m){var me=m.user_id==AU.user.id;return'<div class="ev"><span>'+esc(m.email||'Coach')+(me?' (you)':'')+'<br><span class="mut">'+(m.role=='owner'?'Owner':'Coach')+'</span></span>'+(own&&!me?'<button data-a="trm" data-v="'+t.id+'|'+m.user_id+'">Remove</button>':'')+'</div>'}).join('');
    h+=plCoach(t);
    h+='<div class="row">'+(own?(SY.role?'<button data-a="tdl" data-v="'+t.id+'" style="color:var(--b)">Delete team</button>':''):'<button data-a="tlv" data-v="'+t.id+'">Leave team</button>')+'</div></div>'});
  h+='<div class="duo" style="margin-top:6px">'+(SY.role?'<div><label for="tmn">New team name</label><input id="tmn" maxlength="60" placeholder="e.g. Ballyhale U16s" value="'+esc(tm.name)+'"><button data-a="tcr" style="width:100%"'+(tm.busy?' disabled':'')+'>Create team</button></div>':'<div class="mut" style="align-self:center">Creating teams is limited to people the app admin allows. You can join a team with a code.</div>')+'<div><label for="tjc">Join code</label><input id="tjc" maxlength="8" autocapitalize="characters" placeholder="K7Q-4FM" value="'+esc(tm.code)+'"><button data-a="tjn" style="width:100%"'+(tm.busy?' disabled':'')+'>Join team</button></div></div>';
  if(tm.msg)h+='<div class="mut" style="margin-top:8px;color:var(--b)">'+esc(tm.msg)+'</div>';
  return h+'</div>'}
function teamBox(){var s=tm.sheet;if(!s||s.k=='adel'||s.k=='udel')return'';var t=myTeam(s.team);if(!t&&s.k!='move'){tm.sheet=null;return''}
  var hd='<div class="bd" data-a="tx"></div><div class="sheet">',ft='<button data-a="tx">Cancel</button></div></div>';
  if(s.k=='del'){var n=H.filter(function(m){return m.tid==t.id}).length,okName=tm.typed.trim().toLowerCase()==t.name.trim().toLowerCase();
    return hd+'<h3>Delete '+esc(t.name)+'?</h3><div class="mut" style="margin-bottom:8px">This removes the team, its join code and its '+n+' match'+(n==1?'':'es')+' for every coach on it. It cannot be undone.</div><label class="chp" style="align-items:center;gap:8px;color:var(--tx)"><input type="checkbox" id="tcp" style="width:auto;margin:0"'+(tm.copy?' checked':'')+'> Copy the team\'s matches into my own account first</label><label for="tty">Type the team name to confirm</label><input id="tty" value="'+esc(tm.typed)+'" placeholder="'+esc(t.name)+'"><div class="sg" style="grid-template-columns:1fr"><button data-a="tdy" style="border-color:var(--b);color:var(--b);font-weight:600"'+(okName&&!tm.busy?'':' disabled')+'>Delete team</button>'+ft}
  if(s.k=='leave')return hd+'<h3>Leave '+esc(t.name)+'?</h3><div class="mut" style="margin-bottom:8px">The team\'s matches will be taken off this phone. You can rejoin later with a code from the owner.</div><div class="sg" style="grid-template-columns:1fr"><button data-a="tly" style="border-color:var(--b);color:var(--b)">Leave team</button>'+ft;
  if(s.k=='rm'){var m=t.members.filter(function(x){return x.user_id==s.user})[0]||{};return hd+'<h3>Remove '+esc(m.email||'this coach')+'?</h3><div class="mut" style="margin-bottom:8px">They will no longer see '+esc(t.name)+' matches. If they still have the join code they could rejoin, so make a new code too if needed.</div><div class="sg" style="grid-template-columns:1fr"><button data-a="try" style="border-color:var(--b);color:var(--b)">Remove</button>'+ft}
  if(s.k=='move'){var mm=H.filter(function(x){return x.mid==s.mid})[0];if(!mm){tm.sheet=null;return''}
    return hd+'<h3>Move this match to a team</h3><div class="mut" style="margin-bottom:8px"><b>'+esc(mm.teams[0].name)+' v '+esc(mm.teams[1].name)+'</b>. Every coach on the team will see it. It is removed from your own matches.</div><div class="sg" style="grid-template-columns:1fr">'+(SY.teams||[]).map(function(x){return'<button data-a="tmv" data-v="'+x.id+'">'+esc(x.name)+'</button>'}).join('')+ft}
  return''}
function moveTo(mid,tid){var m=H.filter(function(x){return x.mid==mid})[0];if(!m||m.tid)return;m.tid=tid;m.u=Date.now();if(S.mid==mid){S.tid=tid;S.u=m.u;if(!S.host){stampClock();m.host=S.host;m.hostEmail=S.hostEmail;m.cs=S.cs;m.cu=S.cu}try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}}
  SY.pdel[mid]=1;SY.dirty[mid]=1;saveH();saveSY();syncNow()}
function teamAct(a,v){
  if(a=='tcr'){var n=tm.name.trim();if(!n){tm.msg='Give the team a name.';return true}teamCall('create_team',{p_name:n},function(t){tm.name='';if(!SY.track)setTrack(t.id)});}
  else if(a=='tjn'){var cd=tm.code.replace(/[^a-z0-9]/gi,'');if(cd.length!=6){tm.msg='Join codes have 6 letters and numbers.';return true}teamCall('join_team',{p_code:cd},function(){tm.code=''})}
  else if(a=='tnc')teamCall('new_team_code',{p_team:v});
  else if(a=='tsh'){var t=myTeam(v),txt=inviteTxt('coach',t.name,t.code);
    if(navigator.share)navigator.share({text:txt}).catch(function(){});else{try{navigator.clipboard.writeText(txt).then(function(){tm.msg='Invite copied. Paste it into WhatsApp or a text.';render()},function(){tm.msg=txt;render()})}catch(e){tm.msg=txt}}}
  else if(a=='tdl'){tm.sheet={k:'del',team:v};tm.typed='';tm.copy=true}
  else if(a=='tlv')tm.sheet={k:'leave',team:v};
  else if(a=='trm'){var pr=v.split('|');tm.sheet={k:'rm',team:pr[0],user:pr[1]}}
  else if(a=='tmo')tm.sheet={k:'move',mid:+v};
  else if(a=='tmv'){var mid=tm.sheet&&tm.sheet.mid;tm.sheet=null;moveTo(mid,v)}
  else if(a=='tx')tm.sheet=null;
  else if(a=='tdy'){var id=tm.sheet.team,cp=tm.copy;tm.sheet=null;
    if(cp)H.forEach(function(m){if(m.tid==id){m.tid=null;m.u=Date.now();SY.dirty[m.mid]=1;if(S.mid==m.mid){S.tid=null}}});saveH();saveSY();
    teamCall('delete_team',{p_team:id},function(){dropTeamLocal([id]);SY.teams=(SY.teams||[]).filter(function(t){return t.id!=id});saveSY()})}
  else if(a=='tly'){var lid=tm.sheet.team;tm.sheet=null;teamDel('/rest/v1/team_members?team_id=eq.'+lid+'&user_id=eq.'+AU.user.id)}
  else if(a=='try'){var s=tm.sheet;tm.sheet=null;teamDel('/rest/v1/team_members?team_id=eq.'+s.team+'&user_id=eq.'+s.user)}
  else return false;
  return true}
app.addEventListener('input',function(ev){var id=ev.target.id;if(id=='tmn')tm.name=ev.target.value;else if(id=='tjc')tm.code=ev.target.value;else if(id=='tty'){tm.typed=ev.target.value;var b=document.querySelector('[data-a="tdy"]'),t=tm.sheet&&myTeam(tm.sheet.team);if(b&&t)b.disabled=tm.typed.trim().toLowerCase()!=t.name.trim().toLowerCase();var b2=document.querySelector('[data-a="ady"],[data-a="udy"]');if(b2)b2.disabled=tm.typed.trim().toLowerCase()!=String(b2.dataset.v).trim().toLowerCase()}});
app.addEventListener('change',function(ev){if(ev.target.id=='tcp')tm.copy=ev.target.checked});

// ---- Teams tab: your teams, live games, create/join ----
function isLive(m){return!!(m.tid&&myTeam(m.tid)&&m.ev&&(m.ev.length||m.run)&&!(m.ft&&!m.run)&&(m.run||Date.now()-(m.u||m.cu||0)<30*60000))}
function liveCard(){
  var L=H.filter(isLive).sort(function(a,b){return(b.u||0)-(a.u||0)});
  var h='<div class="card"><h3><span style="color:#1a7f37">●</span> Live now</h3>';
  if(!L.length)return h+'<div class="mut">No team games going on right now. When a coach on one of your teams starts logging a match, it shows here and you can join in to log stats with them.</div></div>';
  return h+L.map(function(m){var cur=m.mid==S.mid,t=myTeam(m.tid),cl=Math.floor(clockNow(m)/60);
    return'<div class="ev"><span><b class="t0">'+esc(m.teams[0].name)+'</b> '+mSc(m)+' <b class="t1">'+esc(m.teams[1].name)+'</b><br><span class="mut">'+esc(t.name)+' · '+(m.per==2?'2nd':'1st')+' half '+cl+'\''+(m.run?'':' (clock paused)')+(m.hostEmail?' · clock: '+esc(m.hostEmail):'')+'</span></span><button data-a="tgo" data-v="'+m.mid+'" class="on" style="flex:none">'+(cur?'Go to it':'Join')+'</button></div>'}).join('')+'<div class="mut" style="margin-top:6px">Join opens the game on your Live tab. Anything you log is added to the same match for everyone.</div></div>'}
function lineupsTab(){return matchCard()+hlCard()+lineupsCard()+squadsCard()}
function matchCard(){return'<div class="card"><h3>Match</h3>'+(AU&&(SY.teams||[]).length?'<div class="mut" style="margin-bottom:8px">The match you have open is for <b>'+esc(forWho(S.tid))+'</b>.</div>':'')+'<label for="cmp">Competition (optional, shown on the match report)</label><input id="cmp" maxlength="60" placeholder="e.g. Senior Hurling League · Rd 3" value="'+esc(S.comp||'')+'"><div class="row">'+(S.ev.length||S.sec?'':'<button data-a="golv" class="on">Go to Live</button>')+'<button data-a="newm">New match</button></div><div class="mut" style="margin-top:6px">'+(S.ev.length||S.sec?'':'<b>This match is ready.</b> Check the names below, then go to Live to log it.<br>')+'New match starts a fresh one. The current one stays in History. You choose who it is for and whether to keep the team names. Your stats setup is always kept.</div></div>'}
function lineupsCard(){return'<div class="card"><h3>This match\'s line-ups</h3><div class="mut" style="margin-bottom:8px">Names and players for the match you have open now'+(S.tid&&myTeam(S.tid)?', shared with every coach on '+esc(myTeam(S.tid).name):'')+'.</div>'+setupTeams()+'<div class="row"><button data-a="saveset" class="on">Save line-ups</button></div></div>'}
function yourTeams(){
  if(!AU)return'<div class="card"><h3>Teams</h3><div class="mut" style="margin-bottom:8px">Sign in to share matches with other coaches, see your teams and join live games.</div><div class="row" style="margin-top:0"><button data-a="lgo" class="on">Sign in or create account</button></div></div>';
  return liveCard()+teamCard()+plJoinCard()}
function hubAct(a,v){
  if(a=='tgo'){var m=H.filter(function(x){return x.mid==+v})[0];if(m&&m.mid!=S.mid){if(!S.tid)S.run=false;save();localStorage.setItem(K,JSON.stringify(m));S=load()||def();newMatchUI()}tab='live';syncNow()}
  else return false;
  return true}
setInterval(function(){if(AU&&tab=='tms'&&navigator.onLine&&document.visibilityState==='visible'&&!syncing&&!S.tid)syncNow()},15000);

// ---- Several phones on one team match ----
var DV=(function(){var d=localStorage.getItem('gaatracker.dev');if(!d){d=Math.random().toString(36).slice(2,10);try{localStorage.setItem('gaatracker.dev',d)}catch(e){}}return d})();
function newId(){return Date.now()+Math.random()}
function me(){return AU?AU.user.id:''}
function follower(m){m=m||S;if(HP)return!HP.clock||!!(m.host&&m.host!='h'+HP.slot);return!!(m.tid&&m.host&&AU&&m.host!=AU.user.id)}
function canDel(e){return!S.tid||e.dv==DV||(HP?e.hp==HP.slot:!!e.hp)||(AU&&e.by==AU.user.id)||isOwner(S.tid)}
function uniq(a){var o={},r=[];a.forEach(function(x){if(!o[x]){o[x]=1;r.push(x)}});return r}
function pitchFrom(subs){var P=[start(),start()];subs.forEach(function(s){var i=(s.slot||0)-1;if(i>=0&&i<15)P[s.team][i]=s.on});return P}
function clockNow(m){return m.run&&m.cu?(m.cs||0)+(Date.now()-m.cu)/1000:(m.cs!=null&&m.cu?m.cs:m.sec)}
function mergeMatch(L,R){
  var B=JSON.parse(JSON.stringify((R.u||0)>(L.u||0)?R:L)),pick=function(a,b){return a.concat(b||[])};
  var del=uniq(pick(L.del||[],R.del).map(String)),D={};del.forEach(function(x){D[x]=1});
  var ev={};[L.ev,R.ev].forEach(function(a){(a||[]).forEach(function(e){if(!D[String(e.id)])ev[String(e.id)]=e})});
  B.ev=Object.keys(ev).map(function(k){return ev[k]}).sort(function(a,b){return(a.per-b.per)||(a.sec-b.sec)||(a.id-b.id)});B.del=del;
  var sdel=uniq(pick(L.sdel||[],R.sdel).map(String)),SD={};sdel.forEach(function(x){SD[x]=1});
  var sb={};[L.subs,R.subs].forEach(function(a){(a||[]).forEach(function(s){if(!SD[String(s.id)])sb[String(s.id)]=s})});
  B.subs=Object.keys(sb).map(function(k){return sb[k]}).sort(function(a,b){return(a.per-b.per)||(a.sec-b.sec)||(a.id-b.id)});B.sdel=sdel;B.pitch=pitchFrom(B.subs);
  var C=(R.cu||0)>(L.cu||0)?R:L;['host','hostEmail','cs','cu','run','per','ft'].forEach(function(k){if(C[k]===undefined)delete B[k];else B[k]=C[k]});if(C.h1!=null)B.h1=C.h1;
  B.sec=C===L?L.sec:clockNow(C);
  mergeVid(B,L,R);B.u=Math.max(L.u||0,R.u||0);B.team=L.team;B.noHist=L.noHist;
  return B}
function stampClock(){if(HP){S.host='h'+HP.slot;S.hostEmail=HP.name;S.cs=S.sec;S.cu=Math.max(Date.now(),(S.cu||0)+1);hpSoon();return}if(!S.tid||!AU)return;S.host=AU.user.id;S.hostEmail=AU.user.email;S.cs=S.sec;S.cu=Math.max(Date.now(),(S.cu||0)+1)}
// ---- Set clock, full time, edit events ----
var clkE=false,ftE=0,edE=null;
function mmss(sec){return{m:Math.floor(sec/60),s:Math.floor(sec%60)}}
function clkBox(){if(!clkE||tab!='live')return'';var t=mmss(S.sec);
  return'<div class="bd" data-a="cx"></div><div class="sheet"><h3>Set the clock</h3><div class="mut" style="margin-bottom:8px">'+hn(S.per)+'. The 2nd half starts at 30:00. Stats you log next use this time.</div><div class="duo"><div><label for="cmin">Minutes</label><input id="cmin" type="number" inputmode="numeric" min="0" max="120" value="'+t.m+'"></div><div><label for="csec">Seconds</label><input id="csec" type="number" inputmode="numeric" min="0" max="59" value="'+t.s+'"></div></div><div class="sg" style="grid-template-columns:1fr 1fr"><button data-a="cx">Cancel</button><button data-a="cok" class="on">Set clock</button></div></div>'}
function ftBox(){if(!ftE||tab!='live')return'';var a=tally(0),b=tally(1),T=S.teams;
  if(ftE==1)return'<div class="bd" data-a="fx"></div><div class="sheet"><h3>Full time?</h3><div class="mut" style="margin-bottom:8px">Stops the clock at '+fmt(S.sec)+'.'+(S.tid?' The match leaves "Live now" for every coach on the team.':'')+' You can reopen it later to log missed stats.</div><div class="sg" style="grid-template-columns:1fr 1fr"><button data-a="fx">Cancel</button><button data-a="fty" class="on">Full time</button></div></div>';
  var w=a.tot==b.tot?'Draw':(a.tot>b.tot?T[0].name:T[1].name)+' win by '+Math.abs(a.tot-b.tot);
  return'<div class="bd" data-a="fx"></div><div class="sheet"><h3>Full time</h3><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin:6px 0 4px"><b class="t0">'+esc(T[0].name)+'</b><b style="font-size:1.4rem">'+tstr(a)+' v '+tstr(b)+'</b><b class="t1">'+esc(T[1].name)+'</b></div><div class="mut" style="text-align:center;margin-bottom:10px">'+esc(w)+' · saved in History</div><div class="sg" style="grid-template-columns:1fr"><button data-a="rep" data-v="cur" class="on">Match report (PDF)</button>'+(S.ev.length?'<button data-a="ftv">Review this match (add video)</button>':'')+'<button data-a="ftn">Start a new match</button><button data-a="fx">Done</button></div></div>'}
function edBox(){if(!edE||(tab!='live'&&tab!='vid'&&tab!='tag'))return'';var e=edE,T=S.teams,opt=function(v,l,on){return'<option value="'+esc(v)+'"'+(on?' selected':'')+'>'+esc(l)+'</option>'};
  var pl=[opt(0,'Team',e.num==0)];for(var n=1;n<=30;n++)pl.push(opt(n,'#'+n+(T[e.team].players[n-1]?' '+T[e.team].players[n-1]:''),e.num==n));
  var st=S.stats.map(function(x){return opt(x.n,x.n,x.n==e.stat)});if(!S.stats.some(function(x){return x.n==e.stat}))st.unshift(opt(e.stat,e.stat,true));
  var sd=S.stats.filter(function(x){return x.n==e.stat})[0]||{},isShot=sd.loc&&!sd.po&&!isDl(sd);
  return'<div class="bd" data-a="ex"></div><div class="sheet"><h3>Edit event</h3>'+
   '<label for="edt">Team</label><select id="edt">'+T.map(function(t,i){return opt(i,t.name,e.team==i)}).join('')+'</select>'+
   '<label for="edp">Player</label><select id="edp">'+pl.join('')+'</select>'+
   '<label for="eds">Stat</label><select id="eds">'+st.join('')+'</select>'+
   (sd.po?'<label for="edr">Result</label><select id="edr">'+opt('won','Won',e.res=='won')+opt('lost','Lost',e.res=='lost')+'</select><label for="edh">How</label><select id="edh">'+opt('','Not recorded',!e.how)+opt('clean','Cleanly',e.how=='clean')+opt('break','Breaking ball',e.how=='break')+'</select>':'')+
   (isDl(sd)?'<label for="edr">Result</label><select id="edr">'+opt('retained','Won',e.ret=='retained')+opt('lost','Lost',e.ret=='lost')+'</select><label for="edh">How</label><select id="edh">'+opt('','Not recorded',!e.how)+opt('clean','Cleanly',e.how=='clean')+opt('break','Breaking ball',e.how=='break')+'</select>':'')+
   (isShot?'<label for="edf">Source</label><select id="edf">'+opt('','Open play',!e.src)+opt('free','Free',e.src=='free')+'</select>':'')+
   '<div class="duo"><div><label for="edhf">Half</label><select id="edhf">'+opt(1,'1st half',e.per==1)+opt(2,'2nd half',e.per==2)+'</select></div><div><label>Time</label><div style="display:flex;gap:6px;align-items:center"><input id="edm" type="number" inputmode="numeric" min="0" max="120" value="'+e.m+'" aria-label="Minutes" style="margin:4px 0 10px"><b>:</b><input id="edsc" type="number" inputmode="numeric" min="0" max="59" value="'+e.s+'" aria-label="Seconds" style="margin:4px 0 10px"></div></div></div>'+
   '<div class="mut" style="margin-bottom:6px">'+(e.x!=null?'The pitch location is kept.':'No pitch location.')+'</div><div class="sg" style="grid-template-columns:1fr 1fr"><button data-a="ex">Cancel</button><button data-a="eok" class="on">Save</button></div></div>'}
function edRead(){if(!edE)return;var g=function(id){var el=document.getElementById(id);return el?el.value:null};
  var t=g('edt');if(t!=null)edE.team=+t;var p=g('edp');if(p!=null)edE.num=+p;var st=g('eds');if(st!=null)edE.stat=st;var r=g('edr');if(r!=null){var sd=S.stats.filter(function(x){return x.n==edE.stat})[0]||{};if(isDl(sd))edE.ret=r;else edE.res=r}
  var hw=g('edh');if(hw!=null)edE.how=hw;var f=g('edf');if(f!=null)edE.src=f;var hf=g('edhf');if(hf!=null)edE.per=+hf;var m=g('edm');if(m!=null)edE.m=Math.max(0,+m||0);var sc=g('edsc');if(sc!=null)edE.s=Math.min(59,Math.max(0,+sc||0))}
function edSave(){edRead();var e=edE,o=S.ev.filter(function(x){return String(x.id)==String(e.id)})[0];if(!o){edE=null;return}
  var sd=S.stats.filter(function(x){return x.n==e.stat})[0]||{n:e.stat,p:0},n=JSON.parse(JSON.stringify(o));
  n.id=newId();n.dv=DV;n.by=me();n.team=e.team;n.num=e.num;n.stat=sd.n;n.p=sd.p||0;n.per=e.per;n.sec=e.m*60+e.s;
  delete n.res;delete n.how;delete n.ret;delete n.src;
  if(sd.po){n.res=e.res||'won';if(e.how)n.how=e.how}else if(isDl(sd)){n.ret=e.ret||'retained';if(e.how)n.how=e.how}else if(e.src&&sd.loc)n.src='free';if(!isDl(sd)){delete n.tx;delete n.ty}
  S.ev=S.ev.filter(function(x){return x!==o});if(S.tid)S.del=(S.del||[]).concat(String(o.id));
  S.ev.push(n);S.ev.sort(function(a,b){return(a.per-b.per)||(a.sec-b.sec)||(a.id-b.id)});if(S.vid&&vAt(o)!=null&&vAt(n)!=null)vShift(o,vAt(n)-vAt(o));vMoved(o.id,n.id);edE=null;toast='§Tag updated';clearTimeout(tt);tt=setTimeout(function(){toast='';softRender()},3000)}
function xAct(a,v){
  if(a=='cset'){clkE=true}
  else if(a=='cx')clkE=false;
  else if(a=='cok'){var m=+document.getElementById('cmin').value||0,sc=+document.getElementById('csec').value||0;S.sec=Math.max(0,m*60+Math.min(59,Math.max(0,sc)));clkE=false;if(S.tid&&!follower())stampClock()}
  else if(a=='ft'){ftE=S.ft?2:1}
  else if(a=='fx')ftE=0;
  else if(a=='fty'){S.run=false;S.ft=Date.now();ftE=2;if(S.tid&&!follower())stampClock()}
  else if(a=='ftn')nmGo()
  else if(a=='ftv'){ftE=0;setMode('pm');pickMatch(S.mid)}
  else if(a=='eed'){var e=S.ev.filter(function(x){return String(x.id)==v})[0];if(e&&canDel(e)){var t=mmss(e.sec);edE={id:e.id,team:e.team,num:e.num||0,stat:e.stat,per:e.per||1,m:t.m,s:t.s,res:e.res,how:e.how||'',ret:e.ret,src:e.src||'',x:e.x}}}
  else if(a=='ex')edE=null;
  else if(a=='eok')edSave();
  else return false;
  return true}
app.addEventListener('change',function(ev){var id=ev.target.id;if(edE&&(id=='edt'||id=='eds')){edRead();render()}});
function clockCtl(){
  if(HP&&!HP.clock)return'<div class="mut" style="text-align:center;margin-top:10px">'+(S.run?'':'Clock paused. ')+'Clock run by <b>'+esc(S.hostEmail||'a coach')+'</b>.</div>';
  if(!follower())return'<div class="row"><button data-a="run">'+ppIco(S.run,1)+(S.run?'Pause clock':S.ft?'Restart clock':'Start clock')+'</button><button data-a="ft">'+(S.ft?'Full time ✓':'Full time')+'</button></div>'+(S.ft?'<div class="mut" style="text-align:center;margin-top:6px">Full time. You can still log missed stats: set the clock by tapping it.</div>':'')+'<div class="row"><button data-a="per" data-v="1" class="'+(S.per==1?'on':'')+'">1st half</button><button data-a="per" data-v="2" class="'+(S.per==2?'on':'')+'">2nd half</button></div>';
  return'<div class="mut" style="text-align:center;margin-top:10px">Clock run by <b>'+esc(S.hostEmail||'another coach')+'</b>. It follows their phone when you have signal.</div><div class="row"><button data-a="tko">Take over clock</button></div>'}
var pre=null;
app.addEventListener('click',function(ev){var b=ev.target.closest('[data-a]');pre={mid:S.mid,run:S.run,per:S.per,sec:S.sec};
  if(b&&follower()&&/^(run|per|w1|w2|h2y|cset|ft|cok|fty)$/.test(b.dataset.a)){ev.stopImmediatePropagation()}},true);
app.addEventListener('click',function(ev){var b=ev.target.closest('[data-a]');if(!b||!pre)return;var a=b.dataset.a;
  if(a=='tko'){stampClock();save();render();return}
  if(S.tid&&pre.mid==S.mid&&!follower()&&(S.run!=pre.run||S.per!=pre.per||Math.abs(S.sec-pre.sec)>1)){stampClock();save()}});
setInterval(function(){if(AU&&S.tid&&navigator.onLine&&document.visibilityState==='visible'&&!syncing)syncNow()},5000);

// ---- Match day helpers: the helper's own screen ----
var hpT=0,hpBusy=false,hpAgain=false,hpMsg='',hpNet=true;
function hpSave(){lsSet(HPK,HP)}
function hpSoon(){if(HP&&HP.on&&!hpT&&(hpUnsent()||HP.cu!==S.cu))hpT=setTimeout(function(){hpT=0;hpSync()},800)}
function hpNew(a,k){return(a||[]).filter(function(e){return e.dv==DV&&!(k||{})[e.id]})}
function hpDels(a,k){return(a||[]).filter(function(x){return(k||{})[x]})}
function hpUnsent(){return hpNew(S.ev,HP.k).length+hpDels(S.del,HP.k).length+hpNew(S.subs,HP.ks).length+hpDels(S.sdel,HP.ks).length}
function hpCall(take,inp){return sbFetch('/rest/v1/rpc/helper_sync',{method:'POST',body:{p_code:HP.code,p_dev:DV,p_name:HP.name||'',p_take:!!take,p_in:inp||{}}})}
// Send what this phone logged, then show the match as the server has it plus anything logged while waiting.
function hpSync(take){
  if(!HP||!HP.on||!HP.code)return Promise.resolve();
  if(hpBusy){hpAgain=true;return Promise.resolve()}
  if(!navigator.onLine){hpNet=false;hpLine();return Promise.resolve()}
  hpBusy=true;var cu=S.cu||0,ck=HP.clock&&!follower()&&HP.cu!==S.cu&&cu>0,sent={},ss={},inp={ev:hpNew(S.ev,HP.k),del:hpDels(S.del,HP.k),subs:hpNew(S.subs,HP.ks),sdel:hpDels(S.sdel,HP.ks)};
  inp.ev.forEach(function(e){sent[e.id]=1});inp.subs.forEach(function(e){ss[e.id]=1});
  if(ck)inp.clock={run:!!S.run,per:S.per,cs:S.cs,cu:S.cu,h1:S.h1,ft:S.ft};
  if(HP.at&&!inp.ev.length&&!inp.del.length&&!inp.subs.length&&!inp.sdel.length&&!ck)inp.at=HP.at;
  return hpCall(take,inp).then(function(r){hpNet=true;r=r||{};
    if(r.state=='bad'||r.state=='busy'){HP.st=r.state;HP.by=r.name||'';if(r.state=='bad')HP.lost=hpUnsent();else{HP.k=HP.k||{};inp.ev.forEach(function(e){HP.k[e.id]=1})}HP.on=0;S.run=false;hpSave();return}
    HP.st=r.state;HP.slot=r.slot;HP.stats=r.stats;HP.clock=r.clock;if(r.name)HP.name=r.name;HP.at=r.at;
    if(r.match)hpTake(r.match,sent,ss,ck?cu:0);
    hpSave();
  }).catch(function(e){hpNet=e&&e.status?'err':false}).then(function(){hpBusy=false;if(sel==null&&!subSt)bgRender();else hpLine();if(hpAgain){hpAgain=false;hpSoon()}})}
function hpTake(m,sent,ss,cu){
  var gone={},sg={},k={},ks={};(S.del||[]).forEach(function(x){gone[x]=1});(S.sdel||[]).forEach(function(x){sg[x]=1});
  var keep=S.ev.filter(function(e){return e.dv==DV&&!(HP.k||{})[e.id]&&!sent[e.id]}),kp=S.subs.filter(function(e){return e.dv==DV&&!(HP.ks||{})[e.id]&&!ss[e.id]}),srt=function(a,b){return(a.per-b.per)||(a.sec-b.sec)||(a.id-b.id)};
  m.ev.forEach(function(e){if(e.hp==HP.slot)k[e.id]=1});m.subs.forEach(function(e){if(e.hp==HP.slot)ks[e.id]=1});HP.k=k;HP.ks=ks;
  var O=S,mine=!!HP.clock&&!follower(O)&&(O.cu||0)>(m.cu||0)&&(O.cu||0)!==cu;
  S=Object.assign(def(),{stats:m.stats,teams:m.teams.map(function(t){var p=(t.players||[]).slice();while(p.length<30)p.push('');return{name:t.name||'',players:p}}),comp:m.comp||'',mid:m.mid,tid:'helper',noHist:1,team:O.mid==m.mid?O.team:0,h1:m.h1});
  S.ev=m.ev.filter(function(e){return!gone[e.id]}).concat(keep).sort(srt);S.subs=m.subs.filter(function(e){return!sg[e.id]}).concat(kp).sort(srt);S.pitch=pitchFrom(S.subs);
  S.del=(O.del||[]).filter(function(x){return k[x]});S.sdel=(O.sdel||[]).filter(function(x){return ks[x]});
  var C=mine?O:m;['host','hostEmail','cs','cu','per','ft'].forEach(function(x){if(C[x]!=null)S[x]=C[x]});if(mine&&O.h1!=null)S.h1=O.h1;S.run=!!C.run;S.sec=mine||(C.cu===O.cu&&O.mid==m.mid)?O.sec:clockNow(m)||0;if(!mine)HP.cu=S.cu;
  if(!vidWas||vidWas.split('|')[0]!=String(S.mid))vidWas=vidSig();
  try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}}
function hpStat(){var n=hpUnsent(),t=n+' stat'+(n==1?'':'s')+' waiting';if(!navigator.onLine||hpNet===false)return'<span style="color:#b7791f">● No signal. '+(n?t+', saved on this phone.':'Keep going, it all saves on this phone.')+'</span>';
  if(hpNet=='err')return'<span style="color:var(--b)">● Can\'t send right now. '+(n?t+', saved on this phone.':'Trying again.')+'</span>';return'<span style="color:#1a7f37">● '+(n?'Sending…':'All sent')+'</span>'}
function hpLine(){var e=document.getElementById('hpst');if(e)e.innerHTML=hpStat()}
function stList(a){a=(a||[]).map(function(x){x=x.toLowerCase();return x=='block/hook'?'blocks/hooks':/s$/.test(x)?x:x+'s'});return a.length>1?a.slice(0,-1).join(', ')+' and '+a[a.length-1]:a[0]||''}
function hpJoin(){
  var h='<div class="card" style="margin-top:8vh;padding:20px 16px"><div style="text-align:center;margin-bottom:12px"><img src="icons/icon-192.png" alt="" width="64" height="64" style="border-radius:14px"><h2 style="margin:8px 0 4px">Match day helper</h2><div class="mut">'+(HP.st=='busy'?'':'Type your name and you\'re in. No account needed.')+'</div></div>';
  if(HP.st=='busy')return h+'<div style="margin-bottom:12px"><b>'+esc(HP.by||'Someone')+'</b> is using this code on another phone. A code works on one phone at a time.</div><button data-a="hltk" class="on" style="width:100%"'+(hpMsg=='…'?' disabled':'')+'>Use it on this phone instead</button><div class="row"><button data-a="hlq">Leave</button></div></div>';
  if(HP.st=='bad')h+='<div style="margin-bottom:12px;color:var(--b)">That code isn\'t working. It may have been changed, or the match was removed. Ask the coach for a new one.'+(HP.lost?' '+HP.lost+' stat'+(HP.lost==1?'':'s')+' from this phone couldn\'t be sent.':'')+'</div>';
  h+='<label for="hlcd">Helper code</label><input id="hlcd" maxlength="14" autocapitalize="characters" autocomplete="off" value="'+esc(fmtCode(HP.code))+'"><label for="hlnm">Your name</label><input id="hlnm" maxlength="40" autocomplete="name" placeholder="e.g. Mary" value="'+esc(HP.name||'')+'"><button data-a="hlgo" class="on" style="width:100%"'+(hpMsg=='…'?' disabled':'')+'>'+(hpMsg=='…'?'Please wait…':'Start')+'</button>';
  if(hpMsg&&hpMsg!='…')h+='<div class="mut" style="margin-top:10px;color:var(--b)">'+esc(hpMsg)+'</div>';
  return h+'<div class="row" style="margin-top:12px"><button data-a="hlq">I\'m not a helper</button></div><div class="mut" style="margin-top:12px;text-align:center">The coaches will see your name. <a href="privacy.html" target="_blank" rel="noopener">Privacy policy</a></div></div>'}
function hpView(){
  if(!HP.on)return hpJoin();
  var T=S.teams,L=HP.stats||[],box=function(i){var x=tally(i);return'<div><div class="tn t'+i+'">'+esc(T[i].name)+'</div><div class="sc t'+i+'">'+tstr(x)+'</div><div class="tot">'+x.tot+' pts</div></div>'};
  var hd='<div class="card hphd"><div><b>'+esc(HP.name||'Helper')+'</b> · '+(L.length?'you have <b>'+esc(stList(L))+'</b>'+(HP.clock?', plus the clock and subs':''):HP.clock?'you have <b>the clock and subs</b>':'the coach hasn\'t given you any stats yet')+'.</div><div class="mut" id="hpst">'+hpStat()+'</div></div>';
  var board='<div class="board">'+box(0)+'<div><div id="clk"'+(follower()?'':' data-a="cset" role="button" title="Tap to set the time"')+'>'+fmt(S.sec)+'</div><div class="mut">'+hn(S.per)+'</div></div>'+box(1)+'</div>';
  if(S.ft&&!S.run){var n=hpUnsent();return hd+'<div class="card">'+board+'<div style="text-align:center;margin:14px 0 4px"><b>Full time. Thanks for helping!</b><div class="mut" style="margin-top:4px">'+(n?n+' stat'+(n==1?'':'s')+' still to send. Keep this page open until you have signal.':'Everything you logged is with the coaches. You can close this page.')+'</div></div><div class="row">'+(HP.clock&&!follower()?'<button data-a="hlre">Not over? Reopen it</button>':'')+(n?'':'<button data-a="hlq">Finish</button>')+'</div></div>'}
  var me=S.ev.filter(function(e){return e.dv==DV||e.hp==HP.slot}),po=S.stats.findIndex(function(s){return s.po&&L.indexOf(s.n)>=0}),other=L.some(function(x){return S.stats.some(function(s){return s.n==x&&!s.po})});
  var h=hd+'<div class="card">'+board+clockCtl()+'</div>';
  if(L.length||HP.clock){h+='<div class="card"><div class="row tt" style="margin-top:0">'+T.map(function(t,i){return'<button data-a="team" data-v="'+i+'" class="t'+i+(S.team==i?' on':'')+'">'+(i?'← ':'')+esc(t.name)+(i?'':' →')+'</button>'}).join('')+'</div>';
    if(po>=0)h+='<div class="row"><button data-a="hlpo" class="on" style="padding:16px 6px;font-weight:700">'+esc(S.stats[po].n)+' by '+esc(T[S.team].name)+'</button></div>'+poStrip();
    if(other)h+='<div class="pitch">'+ROWS.map(function(r){return'<div class="pr">'+r.map(function(n){var pn=S.pitch[S.team][n-1],x=tally(S.team,pn),nm=T[S.team].players[pn-1];return'<button class="pb" data-a="pp" data-v="'+n+'"><b class="t'+S.team+'">'+pn+'</b><span>'+esc(nm||(pn==1?'GK':' '))+'</span>'+((x.g||x.p)?'<em>'+tstr(x)+'</em>':'')+'</button>'}).join('')+'</div>'}).join('')+'</div>';
    h+='<div class="row">'+(other?'<button data-a="pp" data-v="0">Not sure who</button>':'')+(HP.clock?'<button data-a="sub">Substitution</button>':'')+'</div></div>'}
  h+='<div class="card"><h3>What you logged ('+me.length+')</h3>'+(me.length?me.slice(-4).reverse().map(function(e){return evrow(e)}).join('')+'<div class="row"><button data-a="undo">Undo last</button></div>':'<div class="mut">'+(other?'Tap a player, then the stat.':'Nothing yet.')+'</div>')+'</div><div style="text-align:center;margin:4px 0 16px"><button data-a="hlq" class="lnk">Stop helping</button></div>';
  return h+sheet()+warnBox()+warn2Box()+subBox()+clkBox()+(ftE==1?ftBox():'')+(hlE=='quit'?'<div class="bd" data-a="hlx"></div><div class="sheet"><h3>Stop helping?</h3><div class="mut" style="margin-bottom:8px">'+(hpUnsent()?'<b style="color:var(--b)">'+hpUnsent()+' of your stats haven\'t been sent yet and would be lost.</b> Wait for signal first.':'What you logged stays with the match. You can come back with the same link.')+'</div><div class="sg" style="grid-template-columns:1fr 1fr"><button data-a="hlx">Stay</button><button data-a="hlqy">Stop helping</button></div></div>':'')+(toast&&sel==null?'<div class="toast"><span>'+esc(toast.replace(/^§/,''))+'</span>'+(toast[0]=='§'?'':'<button data-a="undo">Undo</button>')+'</div>':'')}
function hpEnter(take){var g=function(i){var e=document.getElementById(i);return e?e.value.trim():null},c=g('hlcd'),n=g('hlnm');
  if(c!=null){c=c.toUpperCase().replace(/[^A-Z0-9]/g,'');if(c!=HP.code){HP={code:c,name:HP.name};S=def()}}if(n!=null)HP.name=n;
  if(!HP.code){hpMsg='Enter the code the coach sent you.';return}if(!HP.name){hpMsg='Type your name so the coaches know who is logging.';return}
  if(!navigator.onLine){hpMsg='You need signal to join. After that it works without.';return}
  hpMsg='…';HP.on=1;HP.at=null;HP.st='';hpSync(take).then(function(){hpMsg='';if(HP.st!='ok'&&HP.st!='ended'){HP.on=0;if(!HP.st)hpMsg=hpNet=='err'?'Couldn\'t join. Please try again in a minute.':'No connection. Try again when you have signal.'}hpSave();render()});HP.on=1}
function hpLeave(){try{[HPK,K].concat([MDK,HK,AK,YK,PK]).forEach(function(k){if(/helper/.test(k))localStorage.removeItem(k)})}catch(e){}HP=null;save=function(){};location.reload()}
window.addEventListener('hashchange',function(){if(/^#h=/.test(location.hash))location.reload()});
if(HP)window.addEventListener('online',function(){hpSync()});
setInterval(function(){if(HP&&HP.on&&document.visibilityState==='visible')hpSync()},5000);
// ---- Match day helpers: the coach's side ----
var HL={mid:0,list:null,msg:'',off:0},hlE=null,hlD=null,hlAll=0;
function hlSimple(){return S.stats.filter(isSimple).map(function(s){return s.n})}
function hlReady(){return!!(AU&&S.tid&&myTeam(S.tid)&&!HP)}
function hlRpc(fn,b){b.p_team=S.tid;b.p_mid=S.mid;var mid=S.mid;return fresh().then(function(){return sbFetch('/rest/v1/rpc/'+fn,{method:'POST',auth:1,body:b})}).then(function(r){if(S.mid==mid){HL.mid=mid;HL.list=r||[];HL.off=0}return r})}
function hlErr(e){return e&&e.status==404?'Helpers aren\'t switched on yet. The app admin needs to run helpers.sql in Supabase.':(e&&e.message)||'Something went wrong. Try again.'}
function hlLoad(){if(hlReady()&&S.hlp&&navigator.onLine)hlRpc('helper_list',{}).then(function(){if(tab=='live'||tab=='lu')bgRender()},function(e){if(e.status==404)HL.off=1})}
setInterval(function(){if(document.visibilityState==='visible'&&(tab=='live'||tab=='lu')&&!S.ft)hlLoad()},15000);
function hlRows(){return HL.mid==S.mid&&HL.list||[]}
function hlOn(x){return x.seen&&Date.now()-Date.parse(x.seen)<75000}
function hlWho(x){return x.name||'Helper '+x.slot}
// Which helper has which stat, for the coach's own buttons. Null when there is nothing to split.
function hlOwn(){if(HP||MD=='pm'||!S.hlp||S.ft||!hlReady())return null;var o={},k=0;hlRows().forEach(function(x){x.stats.forEach(function(n){o[n]=hlWho(x);k=1})});return k?o:null}
function hlLeft(){var g=[];hlRows().forEach(function(x){g=g.concat(x.stats)});return hlSimple().filter(function(n){return g.indexOf(n)<0})}
function hlLive(){if(!hlReady()||!S.hlp||S.ft)return'';var L=hlRows();if(!L.length)return'';return'<button data-a="hlm" class="hlbar">'+L.map(function(x){return'<span><i class="'+(hlOn(x)?'ok':x.joined?'mid':'')+'"></i>'+esc(hlWho(x))+(x.joined?'':' (not joined)')+'</span>'}).join('')+'</button>'}
function hlCard(){
  if(!AU||HP||!(SY.teams||[]).length)return'';var h='<div class="card" id="hlc"><h3>Match day helpers</h3>';
  if(!hlReady())return h+'<div class="mut">Volunteers can log a couple of stats each, with no account. They work on team matches, so tap New match and choose a team first.</div></div>';
  if(HL.mid!=S.mid&&S.hlp&&!HL.wait){HL.wait=1;setTimeout(function(){HL.wait=0;hlLoad()},50)}
  if(!S.hlp)return h+'<div class="mut" style="margin-bottom:8px">Split the stats between volunteers. Each one gets a link for this match only, and needs no account.</div><div class="row" style="margin-top:0"><button data-a="hle" class="on">Add helpers</button></div></div>';
  var L=hlRows(),lf=hlLeft();
  if(HL.mid!=S.mid)return h+'<div class="mut">Loading…</div></div>';
  h+=L.map(function(x){return'<div class="hlr"><div><i class="dot '+(hlOn(x)?'ok':x.joined?'mid':'')+'"></i><b>'+esc(hlWho(x))+'</b> <span class="mut">'+(hlOn(x)?'connected':x.joined?'last seen '+ago(Date.parse(x.seen)):'not joined yet')+' · '+x.n+' logged</span><div class="mut">'+esc(x.stats.length?x.stats.join(', '):'No stats')+(x.clock?' · Clock and subs':'')+'</div></div><button data-a="hlsh" data-v="'+x.slot+'"'+(x.joined?'':' class="on"')+'>'+(x.joined?'Link':'Send link')+'</button></div>'}).join('');
  if(L.length&&lf.length)h+='<div class="mut" style="margin-top:8px">Coaches log: <b>'+esc(lf.join(', '))+'</b></div>';
  return h+'<div class="row"><button data-a="hle">'+(L.length?'Change helpers':'Add helpers')+'</button></div><div class="mut" style="margin-top:6px">Links stop working at full time.</div></div>'}
function hlDefault(n){var A=hlSimple(),pick=function(re){return A.filter(function(x){return re.test(x)})},P=[pick(/^(goal|point|wide)$/i),pick(/^(puckout|kickout|possession)$/i),pick(/^(tackle|block|hook|yellow|red)/i)];
  if(n==1)P=[A];if(n==2)P=[P[0].concat(pick(/^(puckout|kickout)$/i)),pick(/^(possession|tackle|block|hook|yellow|red)/i)];
  return P.map(function(s,i){return{slot:i+1,stats:s,clock:i==0}})}
function hlBox(){if(!hlE||hlE=='quit'||HP)return'';
  if(hlE=='new'){var y=hlRows().filter(function(q){return q.slot==hlD})[0];if(!y)return'';var used=y.joined;
    return'<div class="bd" data-a="hlx"></div><div class="sheet"><h3>'+esc(hlWho(y))+'</h3><div class="mut">'+esc(y.stats.join(', '))+(y.clock?' · Clock and subs':'')+'</div>'+codeBox(y.code,'Helper code')+(HL.msg?'<div class="mut" style="margin-top:8px">'+esc(HL.msg)+'</div>':'')+'<div class="sg" style="grid-template-columns:1fr"><button data-a="hlsd" data-v="'+y.slot+'" class="on">Send link</button><button data-a="hlnc" data-v="'+y.slot+'">'+(used?'Give this job to someone else (new code)':'New code')+'</button><button data-a="hlx">Close</button></div></div>'}
  var A=hlSimple(),D=hlD,own={};D.forEach(function(x,i){x.stats.forEach(function(n){own[n]=i})});
  return'<div class="bd" data-a="hlx"></div><div class="sheet"><h3>Who logs what?</h3><div class="mut" style="margin-bottom:8px">Tap a stat to give it to someone. Each stat has one owner, so nothing is counted twice.</div>'+
    '<div class="hled"><b>Coaches</b><div class="mut">Logging too? Tap your stats here.</div><div class="chp">'+A.map(function(n){return'<button data-a="hlt" data-v="-1|'+esc(n)+'" class="'+(own[n]==null?'on':'oth')+'" aria-pressed="'+(own[n]==null)+'">'+esc(n)+'</button>'}).join('')+'<button data-a="hlck" data-v="-1" class="'+(D.some(function(x){return x.clock})?'':'on')+'" aria-pressed="'+!D.some(function(x){return x.clock})+'">⏱ Clock and subs</button></div></div>'+
    D.map(function(x,i){var r=hlRows().filter(function(q){return q.slot==x.slot})[0];return'<div class="hled"><div style="display:flex;justify-content:space-between;align-items:center"><b>'+esc(r?hlWho(r):'Helper '+x.slot)+'</b>'+(D.length>1?'<button data-a="hlrm" data-v="'+i+'" class="lnk">Remove</button>':'')+'</div><div class="chp">'+A.map(function(n){return'<button data-a="hlt" data-v="'+i+'|'+esc(n)+'" class="'+(own[n]==i?'on':own[n]!=null?'oth':'')+'" aria-pressed="'+(own[n]==i)+'">'+esc(n)+'</button>'}).join('')+'<button data-a="hlck" data-v="'+i+'" class="'+(x.clock?'on':'')+'" aria-pressed="'+!!x.clock+'">⏱ Clock and subs</button></div></div>'}).join('')+
    (HL.msg?'<div style="color:var(--b);margin:4px 0 8px">'+esc(HL.msg)+'</div>':'')+
    '<div class="row">'+(D.length<6?'<button data-a="hlad">+ Another helper</button>':'')+'</div><div class="sg" style="grid-template-columns:1fr 1fr"><button data-a="hlx">Cancel</button><button data-a="hlsv" class="on"'+(HL.busy?' disabled':'')+'>'+(HL.busy?'Saving…':'Save')+'</button></div></div>'}
function hlTxt(x){var u='https://cathalholl.github.io/Stats-app/#h='+x.code;return'Thanks for helping with the stats for '+S.teams[0].name+' v '+S.teams[1].name+'.\n\nYou\'re looking after: '+(x.stats.length?stList(x.stats):'')+(x.clock?(x.stats.length?', plus ':'')+'the clock and substitutions':'')+'.\n\nOpen this link, type your name and tap Start. You don\'t need an account:\n'+u+'\n\nThis link is just for you, so please don\'t forward it. It stops at full time.'}
function hlAct(a,v){
  if(a.slice(0,2)!='hl')return false;var row=function(){return hlRows().filter(function(q){return q.slot==+v})[0]};
  if(a=='hlc'){lsSet(HPK,{code:'',name:''});location.reload()}
  else if(a=='hlgo')hpEnter();
  else if(a=='hltk')hpEnter(true);
  else if(a=='hlq'){if(!HP.on||(S.ft&&!S.run))hpLeave();else hlE='quit'}
  else if(a=='hlqy'){hlE=null;hpLeave()}
  else if(a=='hlre'){delete S.ft;stampClock()}
  else if(a=='hlpo'){sel=S.pitch[S.team][0];pend=S.stats.findIndex(function(s){return s.po});pc=null;fr=false}
  else if(a=='hlx'){hlE=null;hlD=null;HL.msg=''}
  else if(a=='hlm'){tab='lu';setTimeout(function(){var c=document.getElementById('hlc');if(c)c.scrollIntoView({block:'start'})},30)}
  else if(a=='hle'){HL.msg='';hlE='set';var A=hlSimple();hlD=hlRows().length?hlRows().map(function(x){return{slot:x.slot,stats:x.stats.filter(function(n){return A.indexOf(n)>=0}),clock:x.clock}}):hlDefault(3)}
  else if(a=='hlt'){var p=v.split('|'),i=+p[0],n=p.slice(1).join('|'),had=i>=0&&hlD[i].stats.indexOf(n)>=0;hlD.forEach(function(x){x.stats=x.stats.filter(function(z){return z!=n})});if(!had&&i>=0)hlD[i].stats.push(n)}
  else if(a=='hlall')hlAll=1;
  else if(a=='hlck')hlD.forEach(function(x,i){x.clock=i==+v?!x.clock:false})
  else if(a=='hlad'){for(var k=1;hlD.some(function(x){return x.slot==k});)k++;hlD.push({slot:k,stats:[],clock:false})}
  else if(a=='hlrm'){hlD.splice(+v,1);if(!hlRows().length&&hlD.length<3)hlD=hlDefault(hlD.length)}
  else if(a=='hlsv'){if(HL.busy)return true;if(!navigator.onLine){HL.msg='You need signal to set up helpers.';return true}
    var D=hlD.filter(function(x){return x.stats.length||x.clock});if(!D.length){HL.msg='Give at least one stat to a helper.';return true}
    var was=S.hlp,ckl=hlRows().some(function(x){return x.clock}),ckn=D.some(function(x){return x.clock});HL.busy=true;HL.msg='';S.hlp=1;save();SY.dirty[S.mid]=1;
    // The match has to be on the server before a helper can open it.
    var w=function(n){return syncing&&n?new Promise(function(r){setTimeout(r,250)}).then(function(){return w(n-1)}):syncNow()};
    w(40).then(function(){if(SY.err)throw new Error(SY.err);return hlRpc('helper_set',{p_list:D})}).then(function(){hlE=null;hlD=null;HL.busy=false;
      if(ckl&&!ckn&&/^h\d$/.test(S.host||'')){stampClock();save()} // clock taken back from a helper
      return syncNow()}).catch(function(e){HL.busy=false;if(!was)delete S.hlp;HL.msg=hlErr(e)}).then(function(){render()})}
  else if(a=='hlsh'){hlE='new';hlD=+v;HL.msg=''}
  else if(a=='hlsd'){var x=row();if(x){var tx=hlTxt(x),ok=function(){HL.msg='Copied. Paste it into WhatsApp or a text to '+hlWho(x)+'.';render()};if(navigator.share)navigator.share({text:tx}).catch(function(){});else try{navigator.clipboard.writeText(tx).then(ok,function(){HL.msg=tx;render()})}catch(e){HL.msg=tx}}}
  else if(a=='hlnc'){HL.msg='';hlRpc('helper_new_code',{p_slot:+v}).then(function(){HL.msg='New code made. The old link no longer works.';render()},function(e){HL.msg=hlErr(e);render()})}
  else return false;
  return true}

// ---- Admin: who can create teams ----
var AD={users:[],teams:[],at:0},IV={list:undefined,note:'',cr:false,last:'',block:''};
app.addEventListener('input',function(ev){if(ev.target.id=='ivn')IV.note=ev.target.value});
app.addEventListener('change',function(ev){if(ev.target.id=='ivt')IV.cr=ev.target.checked});
function loadRole(){
  return sbFetch('/rest/v1/rpc/my_role',{method:'POST',auth:1,body:{}}).then(function(r){SY.role=r||'';saveSY();
    if(SY.role!='admin')return;
    return Promise.all([sbFetch('/rest/v1/rpc/admin_users',{method:'POST',auth:1,body:{}}),sbFetch('/rest/v1/rpc/admin_teams',{method:'POST',auth:1,body:{}})]).then(function(x){AD={users:x[0]||[],teams:x[1]||[],at:Date.now()};
      return sbFetch('/rest/v1/rpc/admin_invites',{method:'POST',auth:1,body:{}}).then(function(r){IV.list=r||[]}).catch(function(e){if(e.status==404)IV.list=null})})
  }).catch(function(){})}
function inviteCard(){
  if(!AU||SY.role!='admin')return'';
  var h='<div class="card"><h3>Invites</h3>';
  if(IV.list===undefined)return h+'<div class="mut">Loading…</div></div>';
  if(!IV.list)return h+'<div class="mut">Sign-up is still open to anyone with the link. Run invites.sql in Supabase to turn on invite codes.</div></div>';
  h+='<div class="mut" style="margin-bottom:8px">For someone who isn\'t on a team yet. Coaches and players on a team can sign up with that team\'s code instead. Each invite works once and lasts 7 days.</div><label for="ivn">Who is it for? (optional)</label><input id="ivn" maxlength="60" placeholder="e.g. Tom, minor coach" value="'+esc(IV.note)+'"><label class="mut" style="display:flex;gap:8px;align-items:center;margin:0 0 10px"><input type="checkbox" id="ivt"'+(IV.cr?' checked':'')+' style="width:auto;margin:0"> Let them create teams</label><div class="row" style="margin-top:0"><button data-a="ivg" class="on">Create invite</button></div>';
  if(IV.last)h+='<div style="margin-top:10px">'+codeBox(IV.last,'New invite code')+'</div><div class="row"><button data-a="ivs" data-v="'+esc(IV.last)+'">Send invite</button><button data-a="ivc" data-v="'+esc(IV.last)+'">Cancel invite</button></div>';
  var L=IV.list.filter(function(x){return x.code!=IV.last||x.used_at});
  if(L.length)h+='<div class="mut" style="margin-top:12px">Recent invites</div>'+L.map(function(x){var ex=!x.used_at&&Date.parse(x.expires_at)<Date.now(),d=Math.max(1,Math.ceil((Date.parse(x.expires_at)-Date.now())/864e5));
    return'<div class="ev"><span><b>'+fmtCode(esc(x.code))+'</b>'+(x.note?' · '+esc(x.note):'')+'<br><span class="mut">'+(x.used_at?'Used by '+esc(x.used_email||'a deleted account'):ex?'Expired':d+' day'+(d==1?'':'s')+' left')+(x.creator?' · can create teams':'')+'</span></span>'+(x.used_at?'':(ex?'':'<button data-a="ivs" data-v="'+esc(x.code)+'">Send</button>')+'<button data-a="ivc" data-v="'+esc(x.code)+'" style="color:var(--b)">'+(ex?'Remove':'Cancel')+'</button>')+'</div>'}).join('');
  return h+(IV.msg?'<div class="mut" style="margin-top:8px">'+esc(IV.msg)+'</div>':'')+'</div>'}
function adminCard(){
  if(!AU||SY.role!='admin')return'';
  var h='<div class="card"><h3>Admin</h3><div class="mut" style="margin-bottom:6px">You decide who can create teams. People you allow can create teams and delete only their own. Only you can delete any team.</div>';
  h+='<div class="mut" style="margin-top:8px">People ('+AD.users.length+'), most recently online first</div>'+AD.users.slice().sort(function(a,b){return(b.last_seen?Date.parse(b.last_seen):0)-(a.last_seen?Date.parse(a.last_seen):0)}).map(function(u){var me2=u.user_id==AU.user.id;return'<div class="ev evu"><span>'+esc(u.email||'(no email)')+(me2?' (you)':'')+'<br><span class="mut">'+(u.blocked?'<b style="color:var(--b)">Blocked</b>':u.role=='admin'?'Admin':u.role=='creator'?'Can create teams':'Can join teams')+(u.last_seen!==undefined?' · '+(u.last_seen?'online '+ago(Date.parse(u.last_seen)):'not seen yet'):'')+'</span></span>'+(u.role=='admin'?'':u.role=='creator'?'<button data-a="arv" data-v="'+u.user_id+'">Remove right</button>':u.blocked?'':'<button data-a="agr" data-v="'+u.user_id+'">Allow teams</button>')+(u.role=='admin'||u.blocked===undefined?'':u.blocked?'<button data-a="bl0" data-v="'+u.user_id+'">Unblock</button>':'<button data-a="bla" data-v="'+u.user_id+'" style="color:var(--b)">Block</button>')+(u.role=='admin'?'':'<button data-a="udl" data-v="'+u.user_id+'" style="color:var(--b)">Delete</button>')+'</div>'+(IV.block==u.user_id?'<div class="mut" style="padding:8px 0">Block '+esc(u.email||'this account')+'? They are signed out and lose access to all team data. A player also needs approving again if you unblock them.<div class="row"><button data-a="blx">Cancel</button><button data-a="bl1" data-v="'+u.user_id+'" style="color:var(--b);border-color:var(--b)">Block account</button></div></div>':'')}).join('');
  h+='<div class="mut" style="margin-top:12px">All teams ('+AD.teams.length+')</div>'+AD.teams.map(function(t){return'<div class="ev"><span><b>'+esc(t.name)+'</b><br><span class="mut">'+esc(t.owner_email||'?')+' · '+t.members+' member'+(t.members==1?'':'s')+'</span></span><button data-a="adl" data-v="'+t.id+'" style="color:var(--b)">Delete</button></div>'}).join('');
  if(AD.msg)h+='<div class="mut" style="margin-top:8px;color:var(--b)">'+esc(AD.msg)+'</div>';
  if(AD.ok)h+='<div style="margin-top:8px;font-weight:600">'+esc(AD.ok)+'</div>';
  return h+'<div class="row"><button data-a="arf">Refresh</button></div></div>'}
function userDelBox(s){var u=AD.users.filter(function(x){return x.user_id==s.user})[0];if(!u){tm.sheet=null;return''}
  var L=s.teams,go=tm.typed.trim().toLowerCase()=='delete',cn=function(n,w){return n+' '+w+(n==1?'':w=='match'?'es':'s')},h='<div class="bd" data-a="tx"></div><div class="sheet"><h3>Delete this account?</h3><div style="margin-bottom:8px;overflow-wrap:anywhere"><b>'+esc(u.email||'(no email)')+'</b></div>';
  if(!L)return h+'<div class="mut" style="margin-bottom:8px'+(s.err?';color:var(--b)':'')+'">'+esc(s.err||'Checking which teams they own…')+'</div><div class="row"><button data-a="tx">Close</button></div></div>';
  h+='<div class="mut">This permanently deletes their account, their own matches and saved squads, and their place on any team. Matches they logged for a team stay with that team.</div>';
  if(L.length)h+='<div class="mut" style="margin-top:10px">Teams they own</div>'+L.map(function(t){return'<div class="ev"><span><b>'+esc(t.name)+'</b><br><span class="mut">'+(t.heir_email?'Goes to '+esc(t.heir_email)+', with all its matches':'<b style="color:var(--b)">Will be deleted</b>, with '+cn(t.matches,'match')+(t.players?' and '+cn(t.players,'player link'):'')+'. No other coach can take it over.')+'</span></span></div>'}).join('');
  return h+'<div class="mut" style="margin:10px 0 8px">This can\'t be undone. To only keep them out, use Block instead.</div><label for="tty">Type DELETE to confirm</label><input id="tty" autocomplete="off" autocapitalize="characters" value="'+esc(tm.typed)+'" placeholder="DELETE"><div class="sg" style="grid-template-columns:1fr"><button data-a="udy" data-v="delete" style="border-color:var(--b);color:var(--b);font-weight:600"'+(go?'':' disabled')+'>Delete account</button><button data-a="tx">Cancel</button></div></div>'}
function userDelAsk(v){var s=tm.sheet={k:'udel',user:v};tm.typed='';IV.block='';
  if(!navigator.onLine){s.err='You need signal for this.';return}
  fresh().then(function(){return sbFetch('/rest/v1/rpc/admin_delete_preview',{method:'POST',auth:1,body:{p_user:v}})}).then(function(r){s.teams=r||[]}).catch(function(e){s.err=e.status==404?'The Delete button isn\'t switched on yet. Run admindelete.sql in Supabase first.':(e.message||'Could not check their teams. Please try again.')}).then(function(){if(tm.sheet==s)render()})}
function adminBox(){var s=tm.sheet;if(s&&s.k=='udel')return userDelBox(s);if(!s||s.k!='adel')return'';var t=AD.teams.filter(function(x){return x.id==s.team})[0];if(!t){tm.sheet=null;return''}
  var okName=tm.typed.trim().toLowerCase()==t.name.trim().toLowerCase();
  return'<div class="bd" data-a="tx"></div><div class="sheet"><h3>Delete '+esc(t.name)+'?</h3><div class="mut" style="margin-bottom:8px">Created by '+esc(t.owner_email||'?')+'. This removes the team and all its matches for its '+t.members+' member'+(t.members==1?'':'s')+'. It cannot be undone.</div><label for="tty">Type the team name to confirm</label><input id="tty" value="'+esc(tm.typed)+'" placeholder="'+esc(t.name)+'"><div class="sg" style="grid-template-columns:1fr"><button data-a="ady" data-v="'+esc(t.name)+'" style="border-color:var(--b);color:var(--b);font-weight:600"'+(okName?'':' disabled')+'>Delete team</button><button data-a="tx">Cancel</button></div></div>'}
function adminCall(fn,body){if(!navigator.onLine){AD.msg='You need signal for this.';return render()}AD.msg=AD.ok='';
  return fresh().then(function(){return sbFetch('/rest/v1/rpc/'+fn,{method:'POST',auth:1,body:body})}).then(loadRole).then(function(){return syncNow()}).catch(function(e){AD.msg=e.message}).then(render)}
function adminAct(a,v){
  if(a=='agr')adminCall('set_creator',{p_user:v,p_allow:true});
  else if(a=='arv')adminCall('set_creator',{p_user:v,p_allow:false});
  else if(a=='arf')adminCall('my_role',{});
  else if(a=='bla')IV.block=v;
  else if(a=='blx')IV.block='';
  else if(a=='bl1'){IV.block='';adminCall('set_blocked',{p_user:v,p_block:true})}
  else if(a=='bl0')adminCall('set_blocked',{p_user:v,p_block:false})
  else if(a=='ivc'){if(IV.last==v)IV.last='';adminCall('cancel_invite',{p_code:v})}
  else if(a=='ivg'){if(!navigator.onLine){IV.msg='You need signal for this.';return true}IV.msg='';
    fresh().then(function(){return sbFetch('/rest/v1/rpc/create_invite',{method:'POST',auth:1,body:{p_note:IV.note,p_creator:IV.cr}})}).then(function(c){IV.last=c;IV.note='';IV.cr=false;return loadRole()}).catch(function(e){IV.msg=e.message}).then(render)}
  else if(a=='ivs'){var tx=inviteTxt('invite','',v),ok=function(){IV.msg='Invite copied. Paste it into WhatsApp or a text.';render()};
    if(navigator.share)navigator.share({text:tx}).catch(function(){});else try{navigator.clipboard.writeText(tx).then(ok,function(){IV.msg=tx;render()})}catch(e){IV.msg=tx}}
  else if(a=='udl')userDelAsk(v);
  else if(a=='udy'){var du=tm.sheet;if(du&&du.k=='udel'&&du.teams&&tm.typed.trim().toLowerCase()=='delete'){tm.sheet=null;adminCall('admin_delete_user',{p_user:du.user}).then(function(){if(!AD.msg){AD.ok='Account deleted.';render()}})}}
  else if(a=='adl'){tm.sheet={k:'adel',team:v};tm.typed=''}
  else if(a=='ady'){var id=tm.sheet&&tm.sheet.team;tm.sheet=null;if(id)adminCall('delete_team',{p_team:id})}
  else return false;
  return true}

// ---- App additions ----

// Save whenever the app is hidden (screen lock, app switch) so nothing is lost
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden')save();else wake()});
window.addEventListener('pagehide',save);

// Backup file: save the whole match, load it back
var ldPend=null;
function bkName(){var d=new Date(),p=function(n){return String(n).padStart(2,'0')},slug=function(t){return String(t).replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'').toLowerCase()||'team'};return'stats-'+slug(S.teams[0].name)+'-v-'+slug(S.teams[1].name)+'-'+d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'-'+p(d.getHours())+p(d.getMinutes())+'.json'}
function backup(){
  save();
  var name=bkName(),data=JSON.stringify({app:'stats-tracker',version:2,saved:new Date().toISOString(),state:S,history:H,squads:SQ.filter(function(q){return!q.del}),playlists:YL.filter(function(q){return!q.del})},null,1),file;
  try{file=new File([data],name,{type:'application/json'})}catch(e){}
  if(file&&navigator.canShare&&navigator.canShare({files:[file]})){navigator.share({files:[file],title:name}).catch(function(){});return}
  var url=URL.createObjectURL(new Blob([data],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url)},10000);
}
function ldBox(){if(!ldPend)return'';var st=ldPend.state,x=st.ev.length;return'<div class="bd" data-a="l0"></div><div class="sheet"><h3>Load this backup?</h3><div class="mut" style="margin-bottom:8px"><b>'+esc(st.teams[0].name)+' v '+esc(st.teams[1].name)+'</b>, '+x+' event'+(x==1?'':'s')+(ldPend.saved?', saved '+esc(new Date(ldPend.saved).toLocaleString()):'')+'.<br>This replaces the match on the Live tab'+(ldPend.hist.length?', and adds '+ldPend.hist.length+' match'+(ldPend.hist.length==1?'':'es')+' to History (matches already there are updated, none are removed)':'')+'. Save a backup of the current one first if you need it.</div><div class="sg" style="grid-template-columns:1fr"><button data-a="l1" class="on">Replace with this backup</button><button data-a="bk">Save current match first</button><button data-a="l0">Cancel</button></div></div>'}
app.addEventListener('change',function(ev){
  if(ev.target.id!='ldf')return;var f=ev.target.files&&ev.target.files[0];ev.target.value='';if(!f)return;
  var r=new FileReader();r.onload=function(){var j=null;try{j=JSON.parse(r.result)}catch(e){}var st=j&&(j.state||j);
    if(!st||!st.teams||st.teams.length!=2||!Array.isArray(st.ev)||!Array.isArray(st.stats)){toast='That file is not a Stats tracker backup';render();return}
    ldPend={state:st,saved:j.saved||null,hist:Array.isArray(j.history)?j.history:[],squads:Array.isArray(j.squads)?j.squads:[]};render()};r.readAsText(f);
});

// Keep the screen awake while the clock is running
var wl=null;
function wake(){
  if(!('wakeLock' in navigator))return;
  if(S.run&&!wl&&document.visibilityState==='visible'){wl='pending';navigator.wakeLock.request('screen').then(function(l){if(!S.run){l.release();wl=null;return}wl=l;l.addEventListener('release',function(){wl=null})}).catch(function(){wl=null})}
  else if(!S.run&&wl&&wl!=='pending'){wl.release();wl=null}
}
app.addEventListener('click',wake);

// Updates: never reload on its own; show a prompt and let the user choose when
var updW=null,updGo=false,swReg=null,appV='',verMsg='';
function verCard(){return'<div class="card" style="display:flex;align-items:center;gap:10px"><div style="flex:1"><b>Updates</b><div class="mut">'+(verMsg||'Tap to get the newest version of the app.')+(SY.role=='admin'&&appV?' (admin: '+appV+')':'')+'</div></div><button data-a="vchk" style="flex:none;padding:10px 14px">Check for update</button></div>'}
function readV(){try{caches.keys().then(function(k){var v=k.filter(function(x){return x.indexOf('stats-tracker-')==0}).map(function(x){return x.slice(14)}).sort(function(a,b){return(+b.slice(1))-(+a.slice(1))});if(navigator.serviceWorker&&navigator.serviceWorker.controller&&v.length){var cur=v[v.length>1&&updW?1:0];if(cur!==appV){appV=cur;bgRender()}}})}catch(e){}}
function chkUpd(){if(!swReg){verMsg='Updates can\'t be checked in this browser.';return}verMsg='Checking…';swReg.update().then(function(){setTimeout(function(){if(swReg.installing||swReg.waiting){verMsg='New version found. Installing…';var w=swReg.waiting||swReg.installing;var go=function(){save();updGo=true;(swReg.waiting||w).postMessage('skip')};if(swReg.waiting)go();else w.addEventListener('statechange',function(){if(w.state==='installed')go()})}else verMsg='You have the latest version.';bgRender()},800)},function(){verMsg='Couldn\'t check. Are you online?';bgRender()})}
function updBar(){if(!updW)return'';return'<div class="card" style="display:flex;align-items:center;gap:10px;border-color:var(--a)"><div style="flex:1"><b>Update ready</b><div class="mut">Your match is saved and stays as it is.</div></div><button data-a="upd" class="on" style="flex:none;padding:10px 14px">Update now</button></div>'}
if('serviceWorker' in navigator){
  window.addEventListener('load',function(){
    navigator.serviceWorker.register('sw.js').then(function(reg){swReg=reg;readV();
      var seen=function(w){if(w&&navigator.serviceWorker.controller){updW=w;bgRender()}};
      if(reg.waiting)seen(reg.waiting);
      reg.addEventListener('updatefound',function(){var w=reg.installing;if(!w)return;w.addEventListener('statechange',function(){if(w.state==='installed')seen(w)})});
      setInterval(function(){reg.update().catch(function(){})},30*60*1000);
    }).catch(function(){});
    navigator.serviceWorker.addEventListener('controllerchange',function(){if(updGo){updGo=false;location.reload()}});
  });
}

if(mq&&(S.run||(mdMatch()||{}).run)){mqDone();setMode('md')}
if(MD=='pm'&&tab=='live')tab=S.vid?'vid':'pick';
render();wake();

// ---- Match report (2-page PDF made on the phone) ----
var REP=null,RK='gaatracker.rep.v1';
function repUs(m){var r=lsGet(RK)||{},n=r.us;var i=m.teams.findIndex(function(t){return nk(t.name)==nk(n||'')});return i<0?0:i}
function repData(m,us){
  var them=1-us,st=m.stats||[],has=function(re){return st.some(function(s){return re.test(s.n)})};
  var isShot=function(e){return st.some(function(s){return s.n==e.stat&&s.loc&&!s.po&&!isDl(s)})};
  var tl=function(t,per){var g=0,p=0;m.ev.forEach(function(e){if(e.team==t&&(!per||e.per==per)){if(isG(e.stat))g++;else p+=e.p}});return{g:g,p:p,tot:g*3+p}};
  var cnt=function(t,re){return m.ev.filter(function(e){return e.team==t&&re.test(e.stat)}).length};
  var pn=function(t,n){var nm=(m.teams[t].players[n-1]||'').trim();return'#'+n+(nm?' '+nm:'')};
  var scorers=function(t){var o={};m.ev.forEach(function(e){if(e.team!=t||!e.num||!(e.p>0||isG(e.stat)))return;var r=o[e.num]=o[e.num]||{n:e.num,g:0,p:0,f:0};if(isG(e.stat))r.g++;else r.p+=e.p;if(e.src)r.f++});
    return Object.keys(o).map(function(k){return o[k]}).sort(function(a,b){return(b.g*3+b.p)-(a.g*3+a.p)||b.g-a.g||a.n-b.n}).slice(0,4).map(function(r){return{name:pn(t,r.n),v:r.g+'-'+String(r.p).padStart(2,'0')+(r.f?' ('+r.f+'f)':'')}})};
  var top=function(t,re){var o={};m.ev.forEach(function(e){if(e.team==t&&e.num&&re.test(e.stat))o[e.num]=(o[e.num]||0)+1});return Object.keys(o).map(function(k){return{name:pn(t,+k),v:o[k]}}).sort(function(a,b){return b.v-a.v||a.name.localeCompare(b.name)}).slice(0,5)};
  var shots=function(t){return m.ev.filter(function(e){return e.team==t&&isShot(e)})};
  var rows=[],sa=shots(us),sb=shots(them),sc=function(z){return z.filter(function(e){return e.p>0}).length};
  if(sa.length||sb.length){rows.push(['Shots',sa.length,sb.length]);rows.push(['Shot accuracy',sa.length?Math.round(sc(sa)/sa.length*100)+'%':'–',sb.length?Math.round(sc(sb)/sb.length*100)+'%':'–',sa.length?sc(sa)/sa.length:0,sb.length?sc(sb)/sb.length:0])}
  if(has(/^wide$/i))rows.push(['Wides',cnt(us,/^wide$/i),cnt(them,/^wide$/i)]);
  var po=function(t){var z=m.ev.filter(function(e){return e.team==t&&e.res});return{w:z.filter(function(e){return e.res=='won'}).length,n:z.length}},pa=po(us),pb=po(them);
  if(pa.n||pb.n)rows.push(['Own puckouts won',pa.w+'/'+pa.n,pb.w+'/'+pb.n,pa.n?pa.w/pa.n:0,pb.n?pb.w/pb.n:0]);
  [['Turnovers won',/^turnover for$/i],['Frees conceded',/^free conceded$/i],['Yellow cards',/^yellow/i],['Red cards',/^red card/i]].forEach(function(x){var a=cnt(us,x[1]),b=cnt(them,x[1]);if(has(x[1])&&(a||b))rows.push([x[0],a,b])});
  var fh=0;m.ev.forEach(function(e){if(e.per<2)fh=Math.max(fh,e.sec)});var off=Math.max(0,Math.max(fh,m.h1||0)-1800),TT=function(e){return e.per>=2?e.sec+off:e.sec};
  var prog=[[],[]];[us,them].forEach(function(t,k){var s=0;m.ev.filter(function(e){return e.team==t&&e.p>0}).sort(function(a,b){return TT(a)-TT(b)}).forEach(function(e){s+=e.p;prog[k].push([TT(e),s,isG(e.stat)])})});
  var end=Math.max(4200,m.ev.reduce(function(a,e){return Math.max(a,TT(e))},0));
  var A=tl(us),B=tl(them),HA=tl(us,1),HB=tl(them,1),fin=m.ev.some(function(e){return e.per>=2});
  return{us:us,them:them,names:[m.teams[us].name,m.teams[them].name],A:A,B:B,HA:HA,HB:HB,ht:fin,
    sc:[scorers(us),scorers(them)],rows:rows,tk:top(us,/^tackle$/i),bl:top(us,/^block/i),hasTk:has(/^tackle$/i),hasBl:has(/^block/i),tkN:[cnt(us,/^tackle$/i),cnt(them,/^tackle$/i)],blN:[cnt(us,/^block/i),cnt(them,/^block/i)],
    prog:prog,ht0:1800+off,end:end,shots:sa.filter(function(e){return e.x!=null}),pos:m.ev.filter(function(e){return e.team==us&&e.res&&e.x!=null}),
    comp:m.comp||'',date:new Date(mDate(m)),n:m.ev.length,coaches:uniq(m.ev.map(function(e){return e.by||e.dv||''}).filter(Boolean)).length}}
function sx(s){return esc(s).replace(/'/g,'&#39;')}
function cut(s,n){s=String(s);return s.length>n?s.slice(0,n-1)+'…':s}
var RF='font-family="system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif"';
function rt(x,y,s,a){return'<text x="'+x+'" y="'+y+'" '+(a||'')+'>'+sx(s)+'</text>'}
function rHead(y,s){return rt(33,y,s.toUpperCase(),'font-size="13" font-weight="700" fill="#667085" letter-spacing="1"')}
function rPitch(w,h,goals){var L='fill="none" stroke="#fff" stroke-width=".5" opacity=".75"',g='<rect width="90" height="'+h+'" fill="#3d8b4f"/><g '+L+'>';
  var marks=h>100?[13,20,45,65,72.5,80,100,125,132]:[13,20,45,65,72.5];marks.forEach(function(y){if(y<h)g+='<line x1="0" y1="'+y+'" x2="90" y2="'+y+'"/>'});
  g+='<rect x="35.5" y="0" width="19" height="13"/><rect x="38" y="0" width="14" height="4.5"/><path d="M32 20 A13 13 0 0 0 58 20"/>';
  if(h>100)g+='<rect x="35.5" y="132" width="19" height="13"/><rect x="38" y="140.5" width="14" height="4.5"/><path d="M32 125 A13 13 0 0 1 58 125"/>';return g+'</g>'}
function hcol2(p){return'hsl('+Math.round(p*120)+',60%,45%)'}
function rGrid(rows,pts,ok,h){var C=[[0,30],[30,60],[60,90]],o='',cells={};pts.forEach(function(e){for(var i=0;i<rows.length;i++)if(e.d>=rows[i][0]&&e.d<rows[i][1]){var j=e.a<30?0:e.a<60?1:2,k=i+','+j;cells[k]=cells[k]||[0,0];cells[k][1]++;if(ok(e))cells[k][0]++;break}});
  rows.forEach(function(R,i){C.forEach(function(c,j){var v=cells[i+','+j],y0=Math.max(0,R[2]),y1=Math.min(h,R[3]),cy=(y0+y1)/2;o+='<rect x="'+c[0]+'" y="'+y0+'" width="30" height="'+(y1-y0)+'" fill="'+(v?hcol2(v[0]/v[1]):'#3d8b4f')+'" opacity="'+(v?.9:.3)+'" stroke="#fff" stroke-width=".6"/>';
    if(v)o+='<text x="'+(c[0]+15)+'" y="'+(cy-1)+'" text-anchor="middle" font-size="6.5" font-weight="700" fill="#fff">'+v[0]+'/'+v[1]+'</text><text x="'+(c[0]+15)+'" y="'+(cy+5.5)+'" text-anchor="middle" font-size="4.8" fill="#fff">'+Math.round(v[0]/v[1]*100)+'%</text>'})});
  return{svg:o,cells:cells}}
function repPages(m,us){
  var d=repData(m,us),W=794,H=1123,BL='#1f6feb',RD='#e5484d',GR='#0f3d2e',a=d.A,b=d.B,f=function(x){return x.g+'-'+String(x.p).padStart(2,'0')};
  var foot=function(n){return'<line x1="0" x2="'+W+'" y1="1085" y2="1085" stroke="#e0e4ea"/>'+rt(33,1110,'Page '+n+' of 2'+(n==2?' · '+d.n+' events'+(d.coaches>1?' · logged by '+d.coaches+' phones':''):''),'font-size="12" fill="#667085"')+rt(W-33,1110,'Stats tracker','font-size="12" font-weight="700" fill="'+GR+'" text-anchor="end"')};
  var open='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W+' '+H+'" width="'+W+'" height="'+H+'" '+RF+'><rect width="'+W+'" height="'+H+'" fill="#fff"/>';
  var ds=d.date.toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short',year:'numeric'});
  var p=open+'<rect width="'+W+'" height="128" fill="'+GR+'"/>'+rt(33,32,(d.comp?d.comp+' · ':'')+ds,'font-size="13" fill="#fff" opacity=".75" letter-spacing="1"');
  // Long team names get smaller type so they fit beside the score (about 200 wide each side).
  var nm=[0,1].map(function(k){return cut(d.names[k],28)}),ns=nm.map(function(n){return Math.min(22,Math.floor(200/(n.length*.58)))});
  p+=rt(33,80,nm[0],'font-size="'+ns[0]+'" font-weight="700" fill="#fff"')+rt(W-33,80,nm[1],'font-size="'+ns[1]+'" font-weight="700" fill="#fff" text-anchor="end"');
  p+='<text x="'+W/2+'" y="84" text-anchor="middle" fill="#fff" font-size="38" font-weight="800">'+f(a)+' <tspan font-size="15" font-weight="500" opacity=".8">('+a.tot+')</tspan>  v  '+f(b)+' <tspan font-size="15" font-weight="500" opacity=".8">('+b.tot+')</tspan></text>';
  var mg=a.tot-b.tot,res=mg==0?'Draw':(mg>0?d.names[0]:d.names[1])+' win by '+Math.abs(mg);
  p+=rt(W/2,113,(d.ht?'Half time: '+f(d.HA)+' v '+f(d.HB)+' · ':'')+res,'font-size="14" fill="#fff" opacity=".85" text-anchor="middle"');
  var y=158,line=function(x0,x1,yy){return'<line x1="'+x0+'" x2="'+x1+'" y1="'+(yy+9)+'" y2="'+(yy+9)+'" stroke="#e0e4ea" stroke-dasharray="3 3"/>'},sep=function(){p+='<line x1="0" x2="'+W+'" y1="'+y+'" y2="'+y+'" stroke="#e0e4ea"/>';y+=27};
  var list=function(items,x0,x1,yy){items.forEach(function(it,i){var Y=yy+i*28;p+=rt(x0,Y,cut(it.name,26),'font-size="16" fill="#14181f"')+rt(x1,Y,it.v,'font-size="16" font-weight="700" fill="#14181f" text-anchor="end"')+line(x0,x1,Y)})};
  [0,1].forEach(function(k){var s=d.sc[k];p+=rHead(y,cut(d.names[k],24)+' top scorers');y+=30;if(!s.length){p+=rt(33,y,'No scores','font-size="15" fill="#667085"');y+=28}else{list(s.slice(0,2),33,385,y);list(s.slice(2,4),409,761,y);y+=Math.min(2,s.length)*28}y+=2;sep()});
  if(d.rows.length){p+=rHead(y,'Team stats');y+=26;d.rows.forEach(function(r){var va=r.length>3?r[3]:+r[1],vb=r.length>3?r[4]:+r[2],t=va+vb,fa=t?va/t:.5,x0=123,x1=671;
    p+=rt(110,y+12,r[1],'font-size="17" font-weight="700" fill="'+BL+'" text-anchor="end"')+rt(684,y+12,r[2],'font-size="17" font-weight="700" fill="'+RD+'"')+rt(W/2,y,r[0],'font-size="13" fill="#667085" text-anchor="middle"')+'<rect x="'+x0+'" y="'+(y+7)+'" width="'+(x1-x0)+'" height="7" rx="3.5" fill="'+RD+'"/><rect x="'+x0+'" y="'+(y+7)+'" width="'+((x1-x0)*fa).toFixed(1)+'" height="7" rx="3.5" fill="'+BL+'"/>';y+=31});sep()}
  if((d.hasTk&&d.tk.length)||(d.hasBl&&d.bl.length)){p+=rHead(y,cut(d.names[0],24)+' defence');y+=24;p+=rt(33,y,'MOST TACKLES'+(d.hasTk?'  ('+d.tkN[0]+' v '+d.tkN[1]+')':''),'font-size="12" fill="#667085" letter-spacing=".5"')+rt(409,y,'MOST BLOCKS/HOOKS'+(d.hasBl?'  ('+d.blN[0]+' v '+d.blN[1]+')':''),'font-size="12" fill="#667085" letter-spacing=".5"');y+=26;
    list(d.tk,33,385,y);list(d.bl,409,761,y);y+=Math.max(d.tk.length,d.bl.length,1)*28;y+=2;sep()}
  var ch=1062-y-56;if(ch>=100){p+=rHead(y,'Score over time');y+=16;var L=60,R=W-40,T2=y,B2=y+ch,mx=Math.max(1,a.tot,b.tot),ys=[1,2,5,10].filter(function(s){return mx/s<=6})[0]||10,ym=Math.ceil(mx/ys)*ys||1,X=function(s){return L+s/d.end*(R-L)},Y=function(v){return B2-v/ym*(B2-T2)};
    for(var v=0;v<=ym;v+=ys)p+='<line x1="'+L+'" x2="'+R+'" y1="'+Y(v)+'" y2="'+Y(v)+'" stroke="#e0e4ea"/>'+rt(L-8,Y(v)+4,v,'font-size="12" fill="#667085" text-anchor="end"');
    for(var mm=0;mm*60<=d.end;mm+=10)p+=rt(X(mm*60),B2+18,mm+"'",'font-size="12" fill="#667085" text-anchor="middle"');
    if(d.ht)p+='<line x1="'+X(d.ht0)+'" x2="'+X(d.ht0)+'" y1="'+T2+'" y2="'+B2+'" stroke="#667085" stroke-dasharray="4 4"/>'+rt(X(d.ht0)+6,T2+12,'Half time','font-size="12" fill="#667085"');
    [BL,RD].forEach(function(c,k){var pr=d.prog[k],path='M'+X(0)+' '+Y(0),dots='',last=0;pr.forEach(function(q){path+=' H'+X(q[0]).toFixed(1)+' V'+Y(q[1]).toFixed(1);last=q[1];if(q[2])dots+='<circle cx="'+X(q[0]).toFixed(1)+'" cy="'+Y(q[1]).toFixed(1)+'" r="5" fill="'+c+'" stroke="#fff" stroke-width="2"/>'});path+=' H'+X(d.end);
      p+='<path d="'+path+'" fill="none" stroke="'+c+'" stroke-width="3"/>'+dots+rt(R-2,Y(last)-8,last,'font-size="13" font-weight="700" fill="'+c+'" text-anchor="end"')});
    y=B2+44;p+='<circle cx="39" cy="'+(y-4)+'" r="5" fill="'+BL+'"/>'+rt(50,y,d.names[0],'font-size="13" fill="#667085"')+'<circle cx="'+(70+d.names[0].length*7.5)+'" cy="'+(y-4)+'" r="5" fill="'+RD+'"/>'+rt(81+d.names[0].length*7.5,y,d.names[1],'font-size="13" fill="#667085"')+rt(105+(d.names[0].length+d.names[1].length)*7.5,y,'Big dot = goal','font-size="13" fill="#667085"')}
  p+=foot(1)+'</svg>';
  // page 2
  var q=open+'<rect width="'+W+'" height="44" fill="'+GR+'"/>'+rt(33,28,cut(d.names[0]+' '+f(a)+' v '+f(b)+' '+d.names[1],60),'font-size="15" font-weight="700" fill="#fff"')+rt(W-33,28,'Shots and puckouts','font-size="15" fill="#fff" opacity=".8" text-anchor="end"');
  var sp=d.shots.map(function(e){return{d:(1-e.x)*145,a:e.y*90,e:e}}),bands=[[0,20,0,20,'Inside 20m'],[20,45,20,45,'20–45m'],[45,65,45,65,'45–65m'],[65,999,65,90,'65m+']];
  y=70;q+=rHead(y,cut(d.names[0],24)+' shots by sector');y+=14;
  var sw=360,sh=360;
  if(sp.length){var dots='';sp.forEach(function(o){if(o.d>90)return;var k=isG(o.e.stat)?'g':o.e.p>0?'p':'w';dots+='<circle cx="'+o.a.toFixed(1)+'" cy="'+o.d.toFixed(1)+'" r="'+(k=='g'?2.6:2)+'" fill="'+(k=='g'?'#ffd33d':k=='p'?'#fff':RD)+'" stroke="'+(k=='p'?'#14181f':'#fff')+'" stroke-width=".35"/>'});
    var gr=rGrid(bands.map(function(x){return[x[0],x[1],x[2],x[3]]}),sp,function(o){return o.e.p>0},90);
    q+='<svg x="33" y="'+y+'" width="'+sw+'" height="'+sh+'" viewBox="0 0 90 90">'+rPitch(90,90)+dots+'</svg><svg x="'+(W-33-sw)+'" y="'+y+'" width="'+sw+'" height="'+sh+'" viewBox="0 0 90 90" '+RF+'>'+gr.svg+'</svg>';
    y+=sh+22;q+='<circle cx="39" cy="'+(y-4)+'" r="5" fill="#ffd33d"/>'+rt(50,y,'Goal','font-size="13" fill="#667085"')+'<circle cx="99" cy="'+(y-4)+'" r="5" fill="#fff" stroke="#667085"/>'+rt(110,y,'Point','font-size="13" fill="#667085"')+'<circle cx="163" cy="'+(y-4)+'" r="5" fill="'+RD+'"/>'+rt(174,y,'Wide','font-size="13" fill="#667085"')+rt(W-33-sw,y,'Scores / shots per sector','font-size="13" fill="#667085"');
    y+=26;var parts=bands.map(function(x){var z=sp.filter(function(o){return o.d>=x[0]&&o.d<x[1]}),s=z.filter(function(o){return o.e.p>0}).length;return z.length?x[4]+': '+s+'/'+z.length+' ('+Math.round(s/z.length*100)+'%)':''}).filter(Boolean);q+=rt(33,y,parts.join('  ·  '),'font-size="14" fill="#14181f"')}
  else{y+=20;q+=rt(33,y,'No shot locations logged for this match.','font-size="15" fill="#667085"')}
  y+=24;q+='<line x1="0" x2="'+W+'" y1="'+y+'" y2="'+y+'" stroke="#e0e4ea"/>';y+=32;
  q+=rHead(y,cut(d.names[0],24)+' puckouts');y+=14;
  var pp=d.pos.map(function(e){return{d:e.x*145,a:e.y*90,e:e}});
  if(pp.length){var ph=Math.min(1040-y-60,520),pw=ph*90/145,pd='';pp.forEach(function(o){pd+='<circle cx="'+o.a.toFixed(1)+'" cy="'+(145-o.d).toFixed(1)+'" r="2.4" fill="'+(o.e.res=='won'?BL:RD)+'" stroke="#fff" stroke-width=".4"/>'});
    var prow=[[0,45,100,145,'Inside our 45'],[45,80,65,100,'45 to their 65'],[80,999,0,65,'Past their 65']];
    var g2=rGrid(prow.map(function(x){return[x[0],x[1],x[2],x[3]]}),pp,function(o){return o.e.res=='won'},145);
    var cx1=33+(W/2-33-pw)/2,cx2=W/2+(W/2-33-pw)/2;
    q+='<svg x="'+cx1.toFixed(0)+'" y="'+y+'" width="'+pw.toFixed(0)+'" height="'+ph+'" viewBox="0 0 90 145">'+rPitch(90,145)+pd+'<circle cx="45" cy="140" r="2.2" fill="#ffd33d" stroke="#000" stroke-width=".3"/></svg><svg x="'+cx2.toFixed(0)+'" y="'+y+'" width="'+pw.toFixed(0)+'" height="'+ph+'" viewBox="0 0 90 145" '+RF+'>'+g2.svg+'</svg>';
    y+=ph+22;q+='<circle cx="39" cy="'+(y-4)+'" r="5" fill="'+BL+'"/>'+rt(50,y,'Won','font-size="13" fill="#667085"')+'<circle cx="99" cy="'+(y-4)+'" r="5" fill="'+RD+'"/>'+rt(110,y,'Lost','font-size="13" fill="#667085"')+rt(cx2,y,'Won / taken per sector','font-size="13" fill="#667085"');
    y+=26;var tw=pp.filter(function(o){return o.e.res=='won'}).length;q+=rt(33,y,prow.map(function(x){var z=pp.filter(function(o){return o.d>=x[0]&&o.d<x[1]});return x[4]+': '+z.filter(function(o){return o.e.res=='won'}).length+'/'+z.length}).join('  ·  ')+'  ·  Total '+tw+'/'+pp.length,'font-size="14" fill="#14181f"');var hw=d.pos.filter(function(e){return e.how});if(hw.length){y+=22;var hc=function(r,h){return hw.filter(function(e){return e.res==r&&e.how==h}).length};var hp=function(h){var w2=hc('won',h),t=w2+hc('lost',h);return t?'won '+w2+'/'+t+' ('+Math.round(w2/t*100)+'%)':'none'};q+=rt(33,y,'Clean: '+hp('clean')+'  ·  Breaking ball: '+hp('break'),'font-size="14" fill="#14181f"')}}
  else{y+=20;q+=rt(33,y,'No puckout locations logged for this match.','font-size="15" fill="#667085"')}
  q+=foot(2)+'</svg>';
  return[p,q]}
function svgJpeg(svg){return new Promise(function(ok,no){var im=new Image();im.onload=function(){var c=document.createElement('canvas');c.width=1588;c.height=2246;var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);c.toBlob(function(b){if(!b)return no(new Error('Could not draw the report'));b.arrayBuffer().then(function(a){ok({w:c.width,h:c.height,d:new Uint8Array(a)})})},'image/jpeg',.9)};im.onerror=function(){no(new Error('Could not draw the report'))};im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)})}
function makePdf(imgs){var enc=new TextEncoder(),parts=[],len=0,offs=[],add=function(x){var b=typeof x=='string'?enc.encode(x):x;parts.push(b);len+=b.length};
  var n=imgs.length,obj=function(i,body){offs[i]=len;add(i+' 0 obj\n');body();add('\nendobj\n')};
  add('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  obj(1,function(){add('<< /Type /Catalog /Pages 2 0 R >>')});
  obj(2,function(){add('<< /Type /Pages /Count '+n+' /Kids ['+imgs.map(function(_,i){return(3+i*3)+' 0 R'}).join(' ')+'] >>')});
  imgs.forEach(function(im,i){var pg=3+i*3,ct=pg+1,ix=pg+2,cs='q 595.28 0 0 841.89 0 0 cm /Im0 Do Q';
    obj(pg,function(){add('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 '+ix+' 0 R >> >> /Contents '+ct+' 0 R >>')});
    obj(ct,function(){add('<< /Length '+cs.length+' >>\nstream\n'+cs+'\nendstream')});
    obj(ix,function(){add('<< /Type /XObject /Subtype /Image /Width '+im.w+' /Height '+im.h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+im.d.length+' >>\nstream\n');add(im.d);add('\nendstream')})});
  var xr=len,tot=3+n*3;add('xref\n0 '+tot+'\n0000000000 65535 f \n');for(var i=1;i<tot;i++)add(String(offs[i]).padStart(10,'0')+' 00000 n \n');
  add('trailer\n<< /Size '+tot+' /Root 1 0 R >>\nstartxref\n'+xr+'\n%%EOF');
  return new Blob(parts,{type:'application/pdf'})}
function repMatch(){if(!REP)return null;if(REP.cur)return S;return H.filter(function(x){return x.mid==REP.mid})[0]||null}
function repFile(){var m=repMatch();if(!m)return Promise.reject(new Error('Match not found'));var pg=repPages(m,REP.us),nm=(m.teams[0].name+' v '+m.teams[1].name).replace(/[^\w\- ]+/g,'').trim().replace(/\s+/g,'-')||'match';
  return Promise.all(pg.map(svgJpeg)).then(function(im){return new File([makePdf(im)],nm+'-report.pdf',{type:'application/pdf'})})}
var repC=null;function repBox(){if(!REP)return'';var m=repMatch();if(!m){REP=null;return''}
  var k=[REP.cur?'c':REP.mid,REP.us,REP.busy?1:0,REP.msg||'',(m.ev||[]).length,m.u||'',(m.del||[]).length,m.teams[0].name,m.teams[1].name].join('|');
  if(!repC||repC.k!=k)repC={k:k,pg:repPages(m,REP.us)};var pg=repC.pg;
  return'<div class="rep" data-k="'+esc(k)+'"><div class="repbar"><button data-a="rpx">Close</button><span style="flex:1"></span><button data-a="rps" class="on"'+(REP.busy?' disabled':'')+'>'+(REP.busy?'Making PDF…':'Share')+'</button><button data-a="rpd"'+(REP.busy?' disabled':'')+'>Save PDF</button></div>'+
  '<div class="repin"><div class="mut" style="margin:4px 0">Report for</div><div class="chp">'+m.teams.map(function(t,i){return'<button data-a="rpu" data-v="'+i+'" class="'+(REP.us==i?'on':'')+'">'+esc(t.name)+'</button>'}).join('')+'</div>'+(REP.msg?'<div class="mut" style="color:var(--b);margin:6px 0">'+esc(REP.msg)+'</div>':'')+pg.map(function(s){return'<div class="reppg">'+s.replace('width="794" height="1123"','width="100%"')+'</div>'}).join('')+'</div></div>'}
function repOpen(o){var m=o.cur?S:H.filter(function(x){return x.mid==o.mid})[0];if(!m)return;o.us=repUs(m);o.busy=false;o.msg='';REP=o}
function repAct(a,v){
  if(a=='rep'){if(v=='cur')repOpen({cur:1});else repOpen({mid:+v})}
  else if(a=='nrep'){nm=false;repOpen({cur:1,back:1})}
  else if(a=='rpx'){var bk=REP&&REP.back;REP=null;if(bk)nm=true}
  else if(a=='rpu'){REP.us=+v;var m=repMatch();if(m)lsSet(RK,{us:m.teams[REP.us].name})}
  else if(a=='rps'||a=='rpd'){if(REP.busy)return true;REP.busy=true;REP.msg='';var share=a=='rps';
    repFile().then(function(f){
      if(share&&navigator.canShare&&navigator.canShare({files:[f]}))return navigator.share({files:[f],title:f.name}).catch(function(e){if(e&&e.name!='AbortError')throw e});
      var u=URL.createObjectURL(f),l=document.createElement('a');l.href=u;l.download=f.name;document.body.appendChild(l);l.click();l.remove();setTimeout(function(){URL.revokeObjectURL(u)},60000);if(share)REP.msg='Sharing isn\'t available here, so the PDF was downloaded instead.'})
    .catch(function(e){REP.msg='Could not make the PDF: '+e.message}).then(function(){if(REP)REP.busy=false;render()})}
  else return false;
  return true}
app.addEventListener('change',function(ev){if(ev.target.id=='cmp'){S.comp=ev.target.value.trim();save()}});
app.addEventListener('change',function(ev){var id=ev.target.id||'';if(/^tn[01]$/.test(id)||(/^p[01]_\d+$/.test(id)&&ev.target.tagName=='INPUT')){readTeamInputs();S.u=Date.now();save();if(/^tn/.test(id))pendR=true}});

// ---- Saved squads ----
var QK='gaatracker.squads.v1',SQ=lsGet(QK)||[],sqE=null;
function saveSQ(){lsSet(QK,SQ)}
function sqLive(){return SQ.filter(function(q){return!q.del&&(!q.tid||myTeam(q.tid))})}
function sqTxt(q){return q.players.map(function(p){return(p.n?p.n+' ':'')+p.name}).join('\n')}
function sqParse(t){var out=[],seen={};String(t||'').split('\n').forEach(function(l){l=l.trim();if(!l)return;var m=l.match(/^#?(\d{1,2})[\s.\-:)]+(.+)$/),n=null,name=l;if(m&&+m[1]>=1&&+m[1]<=30){n=+m[1];name=m[2].trim()}if(!name||seen[nk(name)])return;seen[nk(name)]=1;out.push({n:n,name:name})});return out}
function sqDirty(tid){SY.sqd=SY.sqd||{};SY.sqd[tid||'_']=1;saveSY()}
function sqIn(d,tid){var L=(d&&d.squads)||[],grp=function(q){return(q.tid||null)===(tid||null)},ch=false,push=false;
  L.forEach(function(r){r.tid=tid||null;var i=SQ.findIndex(function(q){return q.id==r.id});if(i<0){SQ.push(r);ch=true}else if((r.u||0)>(SQ[i].u||0)){SQ[i]=r;ch=true}else if((SQ[i].u||0)>(r.u||0))push=true});
  SQ.forEach(function(q){if(grp(q)&&!L.some(function(r){return r.id==q.id}))push=true});
  if(ch)saveSQ();if(push)sqDirty(tid);return ch}
function sqRows(){var o={own:null,teams:{}},d=SY.sqd||{};Object.keys(d).forEach(function(k){var tid=k=='_'?null:k;if(tid&&!myTeam(tid))return;var list=SQ.filter(function(q){return(q.tid||null)===tid});if(tid)o.teams[tid]=list;else o.own=list});return o}
function squadsCard(){
  var L=sqLive(),h='<div class="card"><h3>Squads</h3><div class="mut" style="margin-bottom:8px">Save your panel once, then choose it as a team\'s squad in the line-ups and pick each player from a list. Players\' names are then spelled the same every match, so season stats add up correctly.'+(AU&&(SY.teams||[]).length?' A squad shared with a team is seen and can be edited by every coach on it.':'')+'</div>';
  h+=L.map(function(q){var t=q.tid&&myTeam(q.tid);return'<div class="ev"><span><b>'+esc(q.name)+'</b><br><span class="mut">'+q.players.length+' player'+(q.players.length==1?'':'s')+(t?' · shared with '+esc(t.name):'')+'</span></span><button data-a="sqe" data-v="'+esc(q.id)+'">Edit</button></div>'}).join('');
  return h+'<div class="row"><button data-a="sqn">New squad</button></div></div>'}
function sqBox(){if(!sqE)return'';var T=AU?(SY.teams||[]):[],c=function(v,on,l){return'<button data-a="sqt" data-v="'+esc(v)+'" class="'+(on?'on':'')+'">'+l+'</button>'};
  return'<div class="bd" data-a="sqx"></div><div class="sheet" style="max-height:90%;overflow:auto"><h3>'+(sqE.id?'Edit squad':'New squad')+'</h3><label for="sqnm">Squad name</label><input id="sqnm" maxlength="60" placeholder="e.g. Ballyhale U16s" value="'+esc(sqE.name)+'">'+
  (T.length?'<div class="mut" style="margin-top:6px">Shared with</div><div class="chp">'+c('',!sqE.tid,'Just me')+T.map(function(t){return c(t.id,sqE.tid==t.id,esc(t.name))}).join('')+'</div>':'')+
  '<label for="sqtx">Players, one per line. Put their usual number first if they have one.</label><textarea id="sqtx" style="min-height:220px" placeholder="1 Seán Murphy&#10;2 Evan Shefflin&#10;12 Conor Walsh&#10;Tom Byrne">'+esc(sqE.txt)+'</textarea>'+(sqE.msg?'<div class="mut" style="color:var(--b)">'+esc(sqE.msg)+'</div>':'')+
  '<div class="sg" style="grid-template-columns:1fr;margin-top:8px"><button data-a="sqs" class="on">Save squad</button>'+(sqE.id?'<button data-a="sqd" style="color:var(--b)">Delete squad</button>':'')+'<button data-a="sqx">Cancel</button></div></div>'}
function sqFill(i,id){var q=SQ.filter(function(x){return x.id==id})[0];if(!q)return;readTeamInputs();var T=S.teams[i];T.name=q.name;T.sq=q.id;for(var n=0;n<30;n++)T.players[n]='';
  var free=[];q.players.forEach(function(p){if(p.n&&!T.players[p.n-1])T.players[p.n-1]=p.name;else free.push(p)});
  free.forEach(function(p){for(var n=16;n<=30;n++)if(!T.players[n-1]){T.players[n-1]=p.name;return}});save();toast='';sqMsg='Filled '+T.name+' from the squad. Change any numbers below, then Save setup.'}
var sqMsg='';
function readTeamInputs(){[0,1].forEach(function(i){var ne=document.getElementById('tn'+i);if(ne)S.teams[i].name=ne.value.trim()||('Team '+(i+1));for(var n=1;n<=30;n++){var pe=document.getElementById('p'+i+'_'+n);if(pe)S.teams[i].players[n-1]=pe.value.trim()}})}
var clrI=null;
function sqOf(i){var id=S.teams[i].sq;return id?SQ.filter(function(q){return q.id==id&&!q.del})[0]:null}
function sqSel(i,n,q){var T=S.teams[i],cur=T.players[n-1]||'',used={};T.players.forEach(function(p,k){if(p&&k!=n-1)used[nk(p)]=1});
  var opts=q.players.filter(function(p){return!used[nk(p.name)]}).map(function(p){return p.name});if(cur&&!opts.some(function(x){return nk(x)==nk(cur)}))opts.unshift(cur);
  return'<select id="p'+i+'_'+n+'" class="psel" aria-label="'+esc(T.name)+' number '+n+'"><option value="">'+(n==1?'Goalkeeper':n>15?'Sub '+n:'Player '+n)+'</option>'+opts.map(function(x){return'<option'+(nk(x)==nk(cur)?' selected':'')+'>'+esc(x)+'</option>'}).join('')+'</select>'}
function sqPick(){var L=sqLive();if(!L.length)return'';return'<div class="duo" style="margin-top:8px">'+[0,1].map(function(i){var q=sqOf(i);return'<div><label for="sqs'+i+'">Team '+(i+1)+' squad</label><select id="sqs'+i+'"><option value="">None, type names</option>'+L.map(function(x){return'<option value="'+esc(x.id)+'"'+(q&&q.id==x.id?' selected':'')+'>'+esc(x.name)+'</option>'}).join('')+'</select>'+(S.teams[i].players.some(function(p){return p})?'<button data-a="pclr" data-v="'+i+'" style="width:100%'+(clrI===i?';border-color:var(--b);color:var(--b)':'')+'">'+(clrI===i?'Tap again to clear all names':'Clear player names')+'</button>':'')+'</div>'}).join('')+'</div>'+(sqMsg?'<div class="mut" style="color:#1a7f37">'+esc(sqMsg)+'</div>':'')+'<datalist id="sqdl">'+uniq([].concat.apply([],L.map(function(q){return q.players.map(function(p){return p.name})}))).map(function(n){return'<option value="'+esc(n)+'">'}).join('')+'</datalist>'}
function sqAct(a,v){if(a!='pclr')clrI=null;
  if(a=='sqn')sqE={id:null,name:'',tid:(SY.track&&myTeam(SY.track))?SY.track:null,txt:'',msg:''};
  else if(a=='sqe'){var q=SQ.filter(function(x){return x.id==v})[0];if(q)sqE={id:q.id,name:q.name,tid:q.tid||null,txt:sqTxt(q),msg:''}}
  else if(a=='sqt')sqE.tid=v||null;
  else if(a=='sqx')sqE=null;
  else if(a=='sqs'){var nm=sqE.name.trim(),pl=sqParse(sqE.txt);if(!nm){sqE.msg='Give the squad a name.';return true}if(!pl.length){sqE.msg='Add at least one player.';return true}
    var now=Date.now(),old=sqE.id&&SQ.filter(function(x){return x.id==sqE.id})[0];
    if(old&&(old.tid||null)!==(sqE.tid||null)){old.del=1;old.players=[];old.u=now;sqDirty(old.tid);old=null}
    if(old){old.name=nm;old.players=pl;old.u=now}else SQ.push({id:'q'+now.toString(36)+Math.random().toString(36).slice(2,6),name:nm,tid:sqE.tid||null,players:pl,u:now});
    saveSQ();sqDirty(sqE.tid);sqE=null;syncNow()}
  else if(a=='sqd'){var q2=SQ.filter(function(x){return x.id==sqE.id})[0];if(q2){q2.del=1;q2.players=[];q2.u=Date.now();saveSQ();sqDirty(q2.tid)}sqE=null;syncNow()}
  else if(a=='pclr'){var ci=+v;if(clrI!==ci){readTeamInputs();clrI=ci;return true}readTeamInputs();for(var k=0;k<30;k++)S.teams[ci].players[k]='';clrI=null;save()}
  else if(a=='sqf'){var pr=v.split('|');sqFill(+pr[0],pr[1])}
  else return false;
  return true}
app.addEventListener('input',function(ev){if(!sqE)return;if(ev.target.id=='sqnm')sqE.name=ev.target.value;else if(ev.target.id=='sqtx')sqE.txt=ev.target.value});

app.addEventListener('change',function(ev){var id=ev.target.id||'';
  if(/^sqs[01]$/.test(id)){var i=+id[3],v=ev.target.value;readTeamInputs();if(!v){delete S.teams[i].sq;save();sqMsg='';render();return}
    S.teams[i].sq=v;var q=sqOf(i);if(q&&/^(home|away|team \d)$/i.test(S.teams[i].name.trim()))S.teams[i].name=q.name;save();render();return}
  if(/^p[01]_\d+$/.test(id)&&ev.target.tagName=='SELECT'){readTeamInputs();save();sqMsg='';render()}});
app.addEventListener('change',function(ev){var id=ev.target.id||'';
  if(id=='plmh'){plMH=+ev.target.value;render()}
  if(id=='plmf'){plMF=ev.target.value;render()}
  if(id=='plm'){plClipAct('pvm',ev.target.value);render()}
  if(id=='plst'){if(PP.on)ylClose();plSF=ev.target.value;render()}
  if(id=='vfs'){V.f.s=ev.target.value;render()}
  if(id=='vfp'){V.f.p=ev.target.value;render()}
  else if(id=='vfile'){var f=ev.target.files&&ev.target.files[0];if(!f)return;if(V.fileURL)try{URL.revokeObjectURL(V.fileURL)}catch(e){}V.fileURL=URL.createObjectURL(f);V.files=V.files||{};V.files[S.mid]=V.fileURL;var keep=S.vid&&S.vid.src=='file'&&S.vid.name==f.name;S.vid={src:'file',name:f.name,s:keep?S.vid.s||{}:{}};V.add=false;save();vOpen();render()}});
