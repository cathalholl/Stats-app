var K='gaatracker.v1',tab='live',sel=null,pend=null,pc=null,plT=-1,plOn={},hmS=1,hmP=1,mapS=0,fr=false,poT=-1,poH=0,poOff={},mapT=-1,mapH=0,mapOff={},toast='',tt=0,app=document.getElementById('app'),last=Date.now();
var ROWS=[[1],[2,3,4],[5,6,7],[8,9],[10,11,12],[13,14,15]];
function blank(){var a=[];for(var i=0;i<30;i++)a.push('');return a}
function start(){var a=[];for(var i=1;i<=15;i++)a.push(i);return a}
function def(){return{teams:[{name:'Home',players:blank()},{name:'Away',players:blank()}],stats:[{n:'Goal',p:3,loc:1},{n:'Point',p:1,loc:1},{n:'Wide',p:0,loc:1},{n:'Puckout',p:0,loc:1,po:1},{n:'Delivery',p:0,loc:1},{n:'Assist',p:0},{n:'Free won',p:0},{n:'Free conceded',p:0},{n:'Turnover for',p:0},{n:'Turnover against',p:0},{n:'Tackle',p:0},{n:'Block/hook',p:0},{n:'Yellow card',p:0},{n:'Red card',p:0}],ev:[],per:1,sec:0,run:false,team:0,noBlack:1,poMig:1,dlMig:1,subs:[],mode:'detailed',pitch:[start(),start()],mid:Date.now()}}
var REN={'Possession won':'Turnover for','Possession lost':'Turnover against','Block':'Block/hook'};
function ren(m){if(!m)return m;(m.stats||[]).forEach(function(x){if(REN[x.n])x.n=REN[x.n]});(m.ev||[]).forEach(function(e){if(REN[e.stat])e.stat=REN[e.stat]});return m}
function load(){try{var s=JSON.parse(localStorage.getItem(K));if(s&&s.teams&&s.teams.length==2){s.teams.forEach(function(t){while(t.players.length<30)t.players.push('')});if(!s.mode)s.mode='detailed';if(!s.mid)s.mid=(s.ev&&s.ev.length?s.ev[0].id:Date.now());if(!s.subs)s.subs=[];if(!s.pitch)s.pitch=[start(),start()];s.stats.forEach(function(x){if(x.loc===undefined)x.loc=/^(goal|point|wide)$/i.test(x.n)});ren(s);if(!s.noBlack){var used=(s.ev||[]).some(function(e){return e.stat=='Black card'});if(!used)s.stats=s.stats.filter(function(x){return x.n!='Black card'});s.noBlack=1}if(!s.poMig){if(!s.stats.some(function(x){return/^(puckout|kickout)$/i.test(x.n)})){var wi=s.stats.findIndex(function(x){return x.n=='Wide'});s.stats.splice(wi<0?s.stats.length:wi+1,0,{n:'Puckout',p:0,loc:1,po:1})}s.poMig=1}s.stats.forEach(function(x){if(/^(puckout|kickout)$/i.test(x.n)){x.po=1;x.loc=1}});if(!s.dlMig){if(!s.stats.some(isDl)){var pi=s.stats.findIndex(function(x){return/^(puckout|kickout)$/i.test(x.n)});s.stats.splice(pi<0?s.stats.length:pi+1,0,{n:'Delivery',p:0,loc:1})}s.dlMig=1}return s}}catch(e){}return null}
function save(){try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}try{archive()}catch(e){}}
var S=load()||def();
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function fmt(s){s=Math.floor(s);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function isG(n){return String(n).toLowerCase()=='goal'}
function tally(t,num){var g=0,p=0;S.ev.forEach(function(e){if(e.team==t&&(num==null||e.num==num)){if(isG(e.stat))g++;else p+=e.p}});return{g:g,p:p,tot:g*3+p}}
function tstr(x){return x.g+'-'+String(x.p).padStart(2,'0')}
function pname(t,n){return n==0?'Team':'#'+n+(S.teams[t].players[n-1]?' '+S.teams[t].players[n-1]:'')}
function tot(t){return S.ev.filter(function(e){return e.team==t}).reduce(function(a,e){return a+e.p},0)}
function render(){
  var tabs=[['live','Live'],['an','Stats'],['tms','Teams'],['set','Setup']];
  if(tab=='login'){app.innerHTML=updBar()+loginView();return}
  app.innerHTML=updBar()+'<div class="tabs">'+tabs.map(function(t){return'<button data-a="tab" data-v="'+t[0]+'" class="'+(tab==t[0]?'on':'')+(t[0]=='live'?' lv':'')+'">'+(t[0]=='live'?'● ':'')+t[1]+'</button>'}).join('')+'</div>'+({live:live,log:log,an:statsTab,hist:history,tms:teamsTab,set:setup}[tab])()+sheet()+warnBox()+warn2Box()+nmBox()+subBox()+logBox()+ldBox()+hDelBox()+upBox()+teamBox()+adminBox()+(toast&&!sel?'<div class="toast"><span>'+esc(toast)+'</span><button data-a="undo">Undo</button></div>':'');
}
function live(){
  var tn=S.tid&&myTeam(S.tid),T=S.teams,h=(tn?'<div class="mut" style="text-align:center;margin:-4px 0 8px">Team match · <b>'+esc(tn.name)+'</b></div>':'')+'<div class="card"><div class="board">';
  [0,1].forEach(function(i){var x=tally(i);h+=(i==1?'<div><div id="clk">'+fmt(S.sec)+'</div><div class="mut">'+hn(S.per)+'</div></div>':'')+'<div><div class="tn t'+i+'">'+esc(T[i].name)+'</div><div class="sc t'+i+'">'+tstr(x)+'</div><div class="tot">'+x.tot+' pts</div><div class="tot" id="sl'+i+'" style="font-variant-numeric:tabular-nums">'+sinceTxt(i)+'</div></div>'});
  h+='</div>'+clockCtl()+'</div>';
  h+='<div class="card"><div class="row tt" style="margin-top:0">'+T.map(function(t,i){return'<button data-a="team" data-v="'+i+'" class="t'+i+(S.team==i?' on':'')+'">'+(i?'← ':'')+esc(t.name)+(i?'':' →')+'</button>'}).join('')+'</div>'+poStrip()+'<div class="pitch">'+ROWS.map(function(r){return'<div class="pr">'+r.map(function(n){var pn=S.pitch[S.team][n-1],x=tally(S.team,pn),nm=T[S.team].players[pn-1];return'<button class="pb" data-a="pp" data-v="'+n+'"><b class="t'+S.team+'">'+pn+'</b><span>'+esc(nm||(pn==1?'GK':' '))+'</span>'+((x.g||x.p)?'<em>'+tstr(x)+'</em>':'')+cards(S.team,pn)+'</button>'}).join('')+'</div>'}).join('')+'</div><div class="row"><button data-a="pp" data-v="0">Team event</button><button data-a="sub">Substitution</button></div></div>';
  h+='<div class="card"><h3>Latest</h3>'+(S.ev.length?S.ev.slice(-4).reverse().map(function(e){return evrow(e)}).join('')+'<div class="row"><button data-a="undo">Undo last</button><button data-a="lg">All events ('+S.ev.length+')</button></div>':'<div class="mut">Tap a player to log their first stat.</div>')+'</div>';
  h+=timeline();
  return h;
}
function sheet(){
  if(sel==null||tab!='live')return'';
  if(pend!=null){var ps=S.stats[pend];if(ps.po)return poSheet(ps);if(isDl(ps))return dlSheet(ps);return'<div class="bd" data-a="close"></div><div class="sheet"><h3><span class="t'+S.team+'">'+esc(S.teams[S.team].name)+'</span> · '+esc(pname(S.team,sel))+' · '+esc(ps.n)+'</h3>'+dirBan()+'<div class="mut">Tap where it was taken.</div><div class="chp" style="margin:8px 0 0"><button data-a="fr" data-v="0" class="'+(fr?'':'on')+'">Open play</button><button data-a="fr" data-v="1" class="'+(fr?'on':'')+'">Free</button></div>'+pitch(dirArrow(),1)+'<div class="row"><button data-a="back">Back</button><button data-a="skip">Skip location</button></div></div>'}
  return'<div class="bd" data-a="close"></div><div class="sheet"><h3><span class="t'+S.team+'">'+esc(S.teams[S.team].name)+'</span> · '+esc(pname(S.team,sel))+'</h3><div class="sg">'+stOrder().map(function(i){var s=S.stats[i];return'<button data-a="st" data-v="'+i+'" class="'+(s.p?'on':'')+'">'+esc(s.n)+(s.p?' <span class="mut">+'+s.p+'</span>':'')+'</button>'}).join('')+'</div><div class="row"><button data-a="close">Cancel</button></div></div>';
}
function evrow(e,del){return'<div class="ev"><span><b class="t'+e.team+'">'+esc(S.teams[e.team].name)+'</b> · '+esc(pname(e.team,e.num))+' · '+esc(e.stat)+(e.src?' (free)':'')+(e.res?' ('+e.res+')':'')+(e.ret?' ('+e.ret+')':'')+(e.x!=null?' · mapped':'')+'<br><span class="mut">'+hn(e.per)+' · '+fmt(e.sec)+'</span></span>'+(del&&canDel(e)?'<button data-a="del" data-v="'+e.id+'">Delete</button>':'')+'</div>'}
function log(){return'<div class="card"><h3>All events ('+S.ev.length+')</h3>'+(S.ev.length?S.ev.slice().reverse().map(function(e){return evrow(e,1)}).join(''):'<div class="mut">Nothing logged yet.</div>')+'</div>'+subLog()}
function cnt(t,stat,num,per){return S.ev.filter(function(e){return e.team==t&&(stat==null||e.stat==stat)&&(num==null||e.num==num)&&(per==null||e.per==per)}).length}
var stSub='m';
function statsTab(){return'<div class="row" style="margin:0 0 12px"><button data-a="sst" data-v="m" class="'+(stSub=='m'?'on':'')+'">This match</button><button data-a="sst" data-v="h" class="'+(stSub=='h'?'on':'')+'">History &amp; season</button></div>'+(stSub=='h'?history():analyze())}
function analyze(){
  if(!S.ev.length)return'<div class="card mut">Log some events, then come back for the breakdown.</div>';
  var T=S.teams,h='<div class="card"><h3>Team comparison</h3><div class="srow"><div class="l"><b class="t0">'+tstr(tally(0))+'</b><span>Score</span><b class="t1">'+tstr(tally(1))+'</b></div></div>';
  vis().forEach(function(s){var c=[cnt(0,s.n),cnt(1,s.n)],t=c[0]+c[1];
    h+='<div class="srow"><div class="l"><b class="t0">'+c[0]+'</b><span>'+esc(s.n)+'</span><b class="t1">'+c[1]+'</b></div><div class="bar">'+(t?'<i style="width:'+c[0]/t*100+'%;background:var(--a)"></i><i style="width:'+c[1]/t*100+'%;background:var(--b)"></i>':'')+'</div></div>'});
  h+='</div>';
  h+=scoreChart();
  h+=shotmap();
  h+=poCard();h+=dlCard();
  var isS=function(e){return S.stats.some(function(s){return s.n==e.stat&&s.loc&&!s.po&&!isDl(s)})},sh=function(t,p){return S.ev.filter(function(e){return e.team==t&&e.per==p&&isS(e)})},pm=1;
  [1,2].forEach(function(p){[0,1].forEach(function(t){pm=Math.max(pm,sh(t,p).length)})});
  h+='<div class="card"><h3>Shots by half</h3>'+[1,2].map(function(p){var a=sh(0,p),b=sh(1,p),sc=function(z){return z.filter(function(e){return e.p>0}).length};return'<div class="srow"><div class="l"><span>'+hn(p)+'</span><span class="mut">'+a.length+' vs '+b.length+' · scored '+sc(a)+' vs '+sc(b)+'</span></div><div class="bar"><i style="width:'+a.length/pm*100+'%;background:var(--a)"></i></div><div class="bar"><i style="width:'+b.length/pm*100+'%;background:var(--b)"></i></div></div>'}).join('')+'<div class="mut">'+esc(S.teams[0].name)+' on top, '+esc(S.teams[1].name)+' below. Counts every shot, with or without a location.</div></div>';
  h+=plControls();[0,1].forEach(function(t){if(plT<0||plT==t)h+=playerTable(t)});
  h+='<div class="card"><h3>Export</h3><textarea id="csv" readonly>'+esc(csv())+'</textarea><div class="row" style="margin-top:0"><button data-a="copy">Copy CSV</button></div><div class="mut" style="margin-top:6px">Paste into Excel or Sheets, or back into Claude for deeper analysis.</div></div>';
  return h;
}
function csv(){var q=function(v){return'"'+String(v).replace(/"/g,'""')+'"'};return['id,half,clock,team,player_no,player_name,stat,points,x_toward_goal,y_from_top,distance_to_goal_m,result,source,possession'].concat(S.ev.map(function(e){return[e.id,e.per,fmt(e.sec),q(S.teams[e.team].name),e.num,q(e.num?S.teams[e.team].players[e.num-1]||'':''),q(e.stat),e.p,e.x==null?'':e.x,e.y==null?'':e.y,e.x==null?'':Math.round((1-e.x)*145),e.res||'',e.src||'',e.ret||''].join(',')})).join('\n')}
function setup(){return acctCard()+(AU?'<div class="card"><h3>Teams</h3><div class="mut">Your teams, live games and team settings are on the Teams tab.</div><div class="row"><button data-a="tab" data-v="tms">Go to Teams</button></div></div>':'')+'<div class="card"><h3>Backup</h3><div class="row" style="margin-top:0"><button data-a="bk">Save backup file</button><label class="fbtn">Load backup file<input type="file" id="ldf" accept=".json,application/json"></label></div><div class="mut" style="margin-top:6px">A backup holds the current match (teams, stats setup, events, subs, clock) and every match in History. Save one to Files, Drive or email at half time and full time. Loading a backup replaces what is on this phone.</div></div><div class="card"><h3>Mode</h3><div class="row" style="margin-top:0"><button data-a="mode" data-v="simple" class="'+(S.mode=='simple'?'on':'')+'">Simple</button><button data-a="mode" data-v="detailed" class="'+(S.mode=='simple'?'':'on')+'">Detailed</button></div><div class="mut" style="margin:6px 0 14px">Simple shows only Goal, Point, Wide, Puckout, Yellow card and Red card. Detailed shows every stat. The stats list further down always shows all your stats, so nothing is lost when you switch.</div><h3>Teams</h3>'+setupTeams()+'<h3>Stats</h3><label>One per line as Name:points. Keep one named Goal for the G-PP score. Add @ at the end to ask for a pitch location (Wide@, Point:1@).</label><textarea id="stx" style="min-height:150px">'+esc(S.stats.map(function(s){return s.n+(s.p?':'+s.p:'')+(s.loc?'@':'')}).join('\n'))+'</textarea><div class="row"><button data-a="saveset" class="on">Save setup</button></div></div><div class="card"><h3>Match</h3><div class="row" style="margin-top:0"><button data-a="newm">New match</button></div><div class="mut" style="margin-top:6px">Starts a fresh match. The current one stays in History. You choose whether to keep the team names. Your stats setup is always kept.</div></div>'}
function scoreChart(){
  var mx=60,ms=1,sc=[0,0],pts=[[[0,0]],[[0,0]]];
  var fh=0;S.ev.forEach(function(e){if(e.per<2)fh=Math.max(fh,e.sec)});var off=Math.max(0,fh-1800),T=function(e){return e.per>=2?e.sec+off:e.sec},ce=S.sec+(S.per>=2?off:0);S.ev.forEach(function(e){mx=Math.max(mx,T(e))});mx=Math.max(mx,ce);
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
function playerTable(t){
  var rows=[];for(var n=0;n<=30;n++)if(cnt(t,null,n)||(n&&n<=15&&S.teams[t].players[n-1]))rows.push(n);
  var sk=(sortK=='#'||sortK=='$'||plOn[sortK])?sortK:'#',val=function(n){return sk=='#'?n:sk=='$'?tally(t,n).tot:sk=='__f'?fz(t,n).w:cnt(t,sk,n)};
  rows.sort(function(a,b){return(val(a)-val(b))*sortD||a-b});
  var th=function(k,l){return'<th class="sh'+(sk==k?' on':'')+'" data-a="sort" data-v="'+esc(k)+'">'+esc(l)+(sk==k?(sortD<0?' ▼':' ▲'):'')+'</th>'};
  return'<div class="card"><h3 class="t'+t+'">'+esc(S.teams[t].name)+' players</h3><div class="mut" style="margin-bottom:6px">Tap a heading to sort. Tap again to reverse.</div><div class="sw"><table><tr>'+th('#','Player')+th('$','Score')+S.stats.filter(function(s){return plOn[s.n]}).map(function(s){return th(s.n,s.n)}).join('')+(plOn.__f?th('__f','Frees'):'')+'</tr>'+rows.map(function(n){return'<tr><td>'+esc(pname(t,n))+'</td><td>'+tstr(tally(t,n))+'</td>'+S.stats.filter(function(s){return plOn[s.n]}).map(function(s){return'<td>'+cnt(t,s.n,n)+'</td>'}).join('')+(plOn.__f?'<td>'+fzs(fz(t,n))+'</td>':'')+'</tr>'}).join('')+'<tr style="font-weight:600"><td>Team total</td><td>'+tstr(tally(t))+'</td>'+S.stats.filter(function(s){return plOn[s.n]}).map(function(s){return'<td>'+cnt(t,s.n)+'</td>'}).join('')+(plOn.__f?'<td>'+fzs(fz(t))+'</td>':'')+'</tr></table></div></div>'
}
var warn=false;
function warnBox(){if(!warn)return'';return'<div class="bd" data-a="w0"></div><div class="sheet"><h3>Switch to 1st half?</h3><div class="mut" style="margin-bottom:8px">The clock is at '+fmt(S.sec)+'. Do you want to reset it to 00:00? Logged events are not affected.</div><div class="sg" style="grid-template-columns:1fr"><button data-a="w1" class="on">Reset clock to 00:00</button><button data-a="w2">Keep the clock as it is</button><button data-a="w0">Cancel</button></div></div>'}
var nm=false,subSt=null,showLog=false;
function newMatch(keep){var d=def();d.stats=S.stats;d.mode=S.mode;if(keep)d.teams=S.teams;d.tid=(SY&&SY.track)||null;S=d;if(S.tid)stampClock();tab='live';newMatchUI()}
function newMatchUI(){nm=false;subSt=null;showLog=false;warn=false;warn2=false;sel=null;pend=null;pc=null;poT=-1;poH=0;poOff={};dlT=-1;dlH=0;dlOff={};mapT=-1;mapH=0;mapOff={};sortK='#';sortD=1;plOn={};toast=''}
function nmBox(){if(!nm)return'';return'<div class="bd" data-a="n0"></div><div class="sheet"><h3>Start a new match?</h3><div class="mut" style="margin-bottom:8px">This clears the Live tab for a new match. The finished match stays in History. Your stats setup is always kept.</div><div class="sg" style="grid-template-columns:1fr"><button data-a="bk">Save backup file first</button><button data-a="n1" class="on">Keep team names and players</button><button data-a="n2">Reset team names and players</button><button data-a="n0">Cancel</button></div></div>'}
var SHARED=/^(free won|free conceded|turnover for|turnover against|turnover conceded|assist)$/i;
function stOrder(){var a=[],b=[],c=[];S.stats.forEach(function(s,i){if(S.mode=='simple'&&!isSimple(s))return;if(s.po&&sel!=1&&sel!=16)return;if(/^assist$/i.test(s.n))c.push(i);else(SHARED.test(s.n)?b:a).push(i)});return sel==0?b.concat(a,c):a.concat(b,c)}
function poStrip(){var e=S.ev.filter(function(x){return x.team==S.team&&x.res}),w=e.filter(function(x){return x.res=='won'}).length,po=S.stats.filter(function(s){return s.po})[0]||{n:'Puckout'};if(!e.length)return'';return'<div style="margin-top:10px"><div style="display:flex;justify-content:space-between;font-size:.85rem"><span class="mut">'+esc(po.n)+'s</span><b>'+w+' of '+e.length+' won</b></div><div class="bar"><i style="width:'+w/e.length*100+'%;background:#2da44e"></i><i style="width:'+(e.length-w)/e.length*100+'%;background:#e5484d"></i></div></div>'}
function poSheet(ps){
  var hd='<div class="bd" data-a="close"></div><div class="sheet"><h3><span class="t'+S.team+'">'+esc(S.teams[S.team].name)+'</span> · '+esc(pname(S.team,sel))+' · '+esc(ps.n)+'</h3>';
  if(!pc)return hd+dirBan()+'<div class="mut">Tap where it landed. '+(S.team==1?'Your own goal is on the right.':'Your own goal is on the left.')+'</div>'+pitch(dirArrow(),1)+'<div class="row"><button data-a="back">Back</button><button data-a="skip">Skip location</button></div></div>';
  var fl=S.team==1,mx=(fl?1-pc.x:pc.x)*145,my=(fl?1-pc.y:pc.y)*90,mk=pc.x!=null?'<line x1="'+(fl?132:13)+'" y1="45" x2="'+mx+'" y2="'+my+'" stroke="#fff" stroke-width=".5" stroke-dasharray="2 1.5" opacity=".85"/><circle cx="'+mx+'" cy="'+my+'" r="2.6" fill="#fff" stroke="#1f6feb" stroke-width="1"/>':'';
  return hd+dirBan()+'<div class="mut">'+(pc.x!=null?'Landed '+Math.round(pc.x*145)+'m from your goal. Tap again to move it.':'No location saved. Who won it?')+'</div>'+pitch(dirArrow()+mk,pc.x!=null)+'<div class="sg"><button data-a="pw" data-v="won" style="padding:18px 6px;border-color:#2da44e;background:color-mix(in srgb,#2da44e 18%,var(--card))">Won</button><button data-a="pw" data-v="lost" style="padding:18px 6px;border-color:#e5484d;background:color-mix(in srgb,#e5484d 18%,var(--card))">Lost</button></div><div class="row"><button data-a="back">Back</button></div></div>'}
function prow(l,z){var pn=((S.stats.filter(function(s){return s.po})[0]||{n:'Puckout'}).n).toLowerCase()+'s',n=z.length,w=z.filter(function(e){return e.res=='won'}).length;return'<div class="srow"><div class="l"><span>'+l+'</span><span class="mut">'+w+'/'+n+' '+pn+' · '+(n?Math.round(w/n*100)+'% won':'–')+'</span></div><div class="bar">'+(n?'<i style="width:'+w/n*100+'%;background:#2da44e"></i><i style="width:'+(n-w)/n*100+'%;background:#e5484d"></i>':'')+'</div></div>'}
function poCard(){
  if(!S.ev.some(function(e){return e.res}))return'';
  var ev=S.ev.filter(function(e){return e.res&&(poT<0||e.team==poT)&&(!poH||e.per==poH)}),w=ev.filter(function(e){return e.res=='won'}).length,loc=ev.filter(function(e){return e.x!=null}),
  dots=loc.filter(function(e){return!poOff[e.res]}).map(function(e){return'<circle cx="'+(e.team==1?1-e.x:e.x)*145+'" cy="'+(e.team==1?1-e.y:e.y)*90+'" r="1.7" fill="'+(e.res=='won'?'#1f6feb':'#e5484d')+'" stroke="#fff" stroke-width=".4"/>'}).join(''),
  chip=function(a,v,on,l){return'<button data-a="'+a+'" data-v="'+v+'" class="'+(on?'on':'')+'">'+l+'</button>'},
  po=S.stats.filter(function(s){return s.po})[0]||{n:'Puckout'},
  mc=function(l,v){return'<div style="background:var(--bg);border-radius:10px;padding:10px"><div class="mut">'+l+'</div><b style="font-size:1.5rem">'+v+'</b></div>'},
  bands=[['0 to 45m',0,45],['45 to 65m',45,65],['65 to 80m',65,80],['80m and beyond',80,999]],
  lanes=['Left','Centre','Right'],
  guides='<line x1="0" x2="145" y1="30" y2="30" stroke="#fff" stroke-width=".3" stroke-dasharray="2 2" opacity=".5"/><line x1="0" x2="145" y1="60" y2="60" stroke="#fff" stroke-width=".3" stroke-dasharray="2 2" opacity=".5"/>',
  lane=function(e){return e.y<.33?0:e.y>.67?2:1};
  return'<div class="card"><h3>'+esc(po.n)+'s</h3><div class="chp">'+chip('pt',-1,poT<0,'All')+S.teams.map(function(t,i){return chip('pt',i,poT==i,esc(t.name))}).join('')+'</div><div class="chp">'+[['Full game',0],['1st half',1],['2nd half',2]].map(function(x){return chip('ph',x[1],poH==x[1],x[0])}).join('')+'</div><div class="chp">'+['won','lost'].map(function(r){return chip('pr',r,!poOff[r],'<span style="color:'+(r=='won'?'#1f6feb':'#e5484d')+'">●</span> '+(r=='won'?'Won':'Lost'))}).join('')+'</div><div class="row" style="margin-top:0">'+mc('Won',ev.length?Math.round(w/ev.length*100)+'%':'–')+mc('Taken',ev.length)+'</div>'+pitch(guides+dots)+''+dirKey()+'<div class="mut">'+loc.length+' of '+ev.length+' have a location</div><h3 style="margin-top:12px">By distance from your goal</h3>'+bands.map(function(b){return prow(b[0],loc.filter(function(e){var d=e.x*145;return d>=b[1]&&d<b[2]}))}).join('')+'<h3 style="margin-top:12px">By side</h3>'+lanes.map(function(l,i){return prow(l,loc.filter(function(e){return lane(e)==i}))}).join('')+'</div>';
}
function cards(t,n){var c=function(re){return S.ev.filter(function(e){return e.team==t&&e.num==n&&re.test(e.stat)}).length},y=c(/^yellow/i),r=c(/^red/i);return(y||r)?'<span class="cd">'+(y?'<i style="background:#f5c400">'+(y>1?y:'')+'</i>':'')+(r?'<i style="background:#e5484d;color:#fff">'+(r>1?r:'')+'</i>':'')+'</span>':''}
var LG='<line x1="0" x2="145" y1="30" y2="30" stroke="#fff" stroke-width=".3" stroke-dasharray="2 2" opacity=".5"/><line x1="0" x2="145" y1="60" y2="60" stroke="#fff" stroke-width=".3" stroke-dasharray="2 2" opacity=".5"/>';
function smc(a){var n=a.length,s=a.filter(function(e){return e.p>0}).length,g=a.filter(function(e){return/^goal$/i.test(e.stat)}).length,pt=a.reduce(function(t,e){return t+(/^goal$/i.test(e.stat)?0:e.p)},0),m=function(l,v){return'<div style="background:var(--bg);border-radius:10px;padding:10px"><div class="mut">'+l+'</div><b style="font-size:1.5rem">'+v+'</b></div>'};return'<div class="row" style="margin:8px 0 0">'+m('Scored',n?Math.round(s/n*100)+'%':'–')+m('Shots',n)+m('Score',g+'-'+String(pt).padStart(2,'0'))+'</div>'}
function shrow(l,z){var n=z.length,w=z.filter(function(e){return e.p>0}).length;return'<div class="srow"><div class="l"><span>'+l+'</span><span class="mut">'+w+'/'+n+' shots · '+(n?Math.round(w/n*100)+'% scored':'–')+'</span></div><div class="bar">'+(n?'<i style="width:'+w/n*100+'%;background:#2da44e"></i><i style="width:'+(n-w)/n*100+'%;background:#e5484d"></i>':'')+'</div></div>'}
function plControls(){var c=function(a,v,on,l){return'<button data-a="'+a+'" data-v="'+esc(v)+'" class="'+(on?'on':'')+'">'+l+'</button>'},all=vis().every(function(s){return plOn[s.n]})&&!!plOn.__f;return'<div class="card"><h3>Player stats</h3><div class="chp">'+c('plt',-1,plT<0,'Both teams')+S.teams.map(function(t,i){return c('plt',i,plT==i,esc(t.name))}).join('')+'</div><div class="mut">Tap a stat to add it as a column in the tables below.</div><div class="chp">'+vis().map(function(s){return c('pls',s.n,plOn[s.n],esc(s.n))}).join('')+c('pls','__f',plOn.__f,'Frees')+c('pla','',all,all?'Clear all':'Add all')+'</div></div>'}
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
function setupTeams(){var T=S.teams,h='<div class="duo">'+T.map(function(t,i){return'<div><label>Team '+(i+1)+' name</label><input id="tn'+i+'" value="'+esc(t.name)+'"></div>'}).join('')+'</div><label>Players by position (optional)</label><div class="prow" style="margin-top:4px"><b></b>'+T.map(function(t){return'<span class="mut" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+esc(t.name)+'</span>'}).join('')+'</div>';
  for(var n=1;n<=30;n++){if(n==16)h+='<label style="display:block;margin:10px 0 4px">Substitutes</label>';h+='<div class="prow"><b>'+n+'</b>'+T.map(function(t,i){return'<input id="p'+i+'_'+n+'" value="'+esc(t.players[n-1]||'')+'" placeholder="'+(n==1?'Goalkeeper':n>15?'Sub '+n:'Player '+n)+'" aria-label="'+esc(t.name)+' number '+n+'">'}).join('')+'</div>'}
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
function isSimple(s){return /^(goal|point|wide|puckout|kickout|yellow card|red card)$/i.test(s.n)}
function vis(){return S.mode=='simple'?S.stats.filter(isSimple):S.stats}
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
  h+='<div class="hd"><span class="t0">'+esc(T[0].name)+'</span><span></span><span class="t1">'+esc(T[1].name)+'</span></div>';
  var last=null;
  out.slice().reverse().forEach(function(o){var e=o.e;
    if(last!==null&&e.per<last)h+='<div class="ht">End of '+hn(e.per)+'</div>';
    last=e.per;
    var tx='<b>'+esc(e.stat)+(e.src?' (free)':'')+'</b><br>'+esc(pname(e.team,e.num))+'<br><span class="mut">'+o.s[0]+' – '+o.s[1]+'</span>',tm='<div class="tm">'+fmt(e.sec)+'</div>';
    h+='<div class="r">'+(e.team==0?'<div class="c c0">'+tx+'</div>'+tm+'<div></div>':'<div></div>'+tm+'<div class="c c1">'+tx+'</div>')+'</div>';
  });
  return h+'<div class="ht">Throw-in</div><div class="mut" style="text-align:center">Running score shown as '+esc(T[0].name)+' – '+esc(T[1].name)+'</div></div>';
}
function sinceScore(t){var fh=0;S.ev.forEach(function(e){if(e.per<2)fh=Math.max(fh,e.sec)});var off=Math.max(0,fh-1800),ce=S.sec+(S.per>=2?off:0),la=null;S.ev.forEach(function(e){if(e.team==t&&e.p>0){var x=e.per>=2?e.sec+off:e.sec;if(la===null||x>la)la=x}});return la===null?null:Math.max(0,ce-la)}
function sinceTxt(t){var s=sinceScore(t);return s===null?'No score yet':fmt(s)+' since last score'}
function sinceUpd(){[0,1].forEach(function(t){var el=document.getElementById('sl'+t);if(el)el.textContent=sinceTxt(t)})}
var warn2=false;
function warn2Box(){if(!warn2)return'';return'<div class="bd" data-a="h2n"></div><div class="sheet"><h3>Start the 2nd half?</h3><div class="mut" style="margin-bottom:8px">The clock is at '+fmt(S.sec)+'. Starting the 2nd half jumps it to 30:00, and new events are logged as 2nd half. Events already logged are not affected.</div><div class="sg" style="grid-template-columns:1fr"><button data-a="h2y" class="on">Yes, start 2nd half</button><button data-a="h2n">Cancel</button></div></div>'}
function gapInfo(t){var fh=0;S.ev.forEach(function(e){if(e.per<2)fh=Math.max(fh,e.sec)});var off=Math.max(0,fh-1800),T=function(e){return e.per>=2?e.sec+off:e.sec},z=S.ev.filter(function(e){return e.team==t&&e.p>0}),best=null;for(var i=1;i<z.length;i++){var d=Math.max(0,T(z[i])-T(z[i-1]));if(!best||d>best.d)best={d:d,a:z[i-1].sec,b:z[i].sec}}return best}
function gapRows(){var T=S.teams;return'<div style="margin-top:10px"><div class="mut" style="margin-bottom:4px">Longest time between scores</div>'+[0,1].map(function(t){var g=gapInfo(t);return'<div style="display:flex;justify-content:space-between;gap:8px"><span class="t'+t+'" style="font-weight:600">'+esc(T[t].name)+'</span><span>'+(g?'<b>'+fmt(g.d)+'</b> <span class="mut">('+fmt(g.a)+' to '+fmt(g.b)+')</span>':'<span class="mut">Needs 2 scores</span>')+'</span></div>'}).join('')+'</div>'}
function isDl(s){return /^delivery$/i.test(s.n)}
var dlT=-1,dlH=0,dlOff={};
function dlSheet(ps){
  var hd='<div class="bd" data-a="close"></div><div class="sheet"><h3><span class="t'+S.team+'">'+esc(S.teams[S.team].name)+'</span> · '+esc(pname(S.team,sel))+' · '+esc(ps.n)+'</h3>'+dirBan();
  if(!pc)return hd+'<div class="mut">Tap where the delivery was taken from.</div>'+pitch(dirArrow(),1)+'<div class="row"><button data-a="back">Back</button><button data-a="skip">Skip location</button></div></div>';
  var fl=S.team==1,mx=(fl?1-pc.x:pc.x)*145,my=(fl?1-pc.y:pc.y)*90,mk=pc.x!=null?'<circle cx="'+mx+'" cy="'+my+'" r="2.6" fill="#fff" stroke="#1f6feb" stroke-width="1"/>':'';
  return hd+'<div class="mut">'+(pc.x!=null?'Taken '+Math.round(pc.x*145)+'m from your own goal. Tap again to move it. Was possession retained?':'No location saved. Was possession retained?')+'</div>'+pitch(dirArrow()+mk,pc.x!=null)+'<div class="sg"><button data-a="pw" data-v="retained" style="padding:18px 6px;border-color:#1f6feb;background:color-mix(in srgb,#1f6feb 18%,var(--card))">Retained</button><button data-a="pw" data-v="lost" style="padding:18px 6px;border-color:#e5484d;background:color-mix(in srgb,#e5484d 18%,var(--card))">Lost</button></div><div class="row"><button data-a="back">Back</button></div></div>'}
function drow(l,z){var n=z.length,w=z.filter(function(e){return e.ret=='retained'}).length;return'<div class="srow"><div class="l"><span>'+l+'</span><span class="mut">'+w+'/'+n+' retained · '+(n?Math.round(w/n*100)+'%':'–')+'</span></div><div class="bar">'+(n?'<i style="width:'+w/n*100+'%;background:#1f6feb"></i><i style="width:'+(n-w)/n*100+'%;background:#e5484d"></i>':'')+'</div></div>'}
function dlCard(){
  if(S.mode=='simple'||!S.ev.some(function(e){return e.ret}))return'';
  var ev=S.ev.filter(function(e){return e.ret&&(dlT<0||e.team==dlT)&&(!dlH||e.per==dlH)}),w=ev.filter(function(e){return e.ret=='retained'}).length,loc=ev.filter(function(e){return e.x!=null}),
  dots=loc.filter(function(e){return!dlOff[e.ret]}).map(function(e){return'<circle cx="'+(e.team==1?1-e.x:e.x)*145+'" cy="'+(e.team==1?1-e.y:e.y)*90+'" r="1.7" fill="'+(e.ret=='retained'?'#1f6feb':'#e5484d')+'" stroke="#fff" stroke-width=".4"/>'}).join(''),
  chip=function(a,v,on,l){return'<button data-a="'+a+'" data-v="'+v+'" class="'+(on?'on':'')+'">'+l+'</button>'},
  mc=function(l,v){return'<div style="background:var(--bg);border-radius:10px;padding:10px"><div class="mut">'+l+'</div><b style="font-size:1.5rem">'+v+'</b></div>'},
  bands=[['0 to 45m',0,45],['45 to 65m',45,65],['65 to 80m',65,80],['80m and beyond',80,999]],
  lane=function(e){return e.y<.33?0:e.y>.67?2:1};
  return'<div class="card"><h3>Deliveries</h3><div class="chp">'+chip('dt',-1,dlT<0,'All')+S.teams.map(function(t,i){return chip('dt',i,dlT==i,esc(t.name))}).join('')+'</div><div class="chp">'+[['Full game',0],['1st half',1],['2nd half',2]].map(function(x){return chip('dh',x[1],dlH==x[1],x[0])}).join('')+'</div><div class="chp">'+['retained','lost'].map(function(r){return chip('dr',r,!dlOff[r],'<span style="color:'+(r=='retained'?'#1f6feb':'#e5484d')+'">●</span> '+(r=='retained'?'Retained':'Lost'))}).join('')+'</div><div class="row" style="margin-top:0">'+mc('Retained',ev.length?Math.round(w/ev.length*100)+'%':'–')+mc('Deliveries',ev.length)+'</div>'+pitch(LG+dots)+dirKey()+'<div class="mut">'+loc.length+' of '+ev.length+' have a location</div><h3 style="margin-top:12px">By distance from own goal</h3>'+bands.map(function(b){return drow(b[0],loc.filter(function(e){var d=e.x*145;return d>=b[1]&&d<b[2]}))}).join('')+'<h3 style="margin-top:12px">By side</h3>'+['Left','Centre','Right'].map(function(l,i){return drow(l,loc.filter(function(e){return lane(e)==i}))}).join('')+'</div>';
}
function hn(p){return p==1?'1st half':p==2?'2nd half':'Half '+p}
var PAL=['#ffe600','#1f6feb','#e5484d','#ff8c00','#8250df'],PAL2=['#1f6feb','#ff8c00','#8250df','#14b8a6','#ec4899'];
function scol(ls,i){var n=String(ls[i].n).toLowerCase();if(/^goal/.test(n))return'#ffe600';if(/^point/.test(n))return'#ffffff';if(/^wide/.test(n))return'#e5484d';var k=0;for(var j=0;j<i;j++)if(!/^(goal|point|wide)/.test(String(ls[j].n).toLowerCase()))k++;return PAL2[k%5]}
function pitch(inner,click){var L='fill="none" stroke="#fff" stroke-width=".5"',ls='';[13,20,45,65,72.5,80,100,125,132].forEach(function(x){ls+='<line x1="'+x+'" y1="0" x2="'+x+'" y2="90" '+L+(x==72.5?'':' opacity=".6"')+'/>'});return'<svg class="pm" viewBox="0 0 145 90"'+(click?' data-a="loc"':'')+' role="img" aria-label="Pitch"><rect x=".25" y=".25" width="144.5" height="89.5" '+L+'/>'+ls+'<rect x="0" y="35.5" width="13" height="19" '+L+'/><rect x="0" y="38" width="4.5" height="14" '+L+'/><rect x="132" y="35.5" width="13" height="19" '+L+'/><rect x="140.5" y="38" width="4.5" height="14" '+L+'/><path d="M20 32A13 13 0 0 1 20 58M125 32A13 13 0 0 0 125 58" '+L+' opacity=".6"/>'+(inner||'')+'</svg>'}
function logEv(i,x,y,res){var s=S.stats[i],e={id:newId(),sec:S.sec,per:S.per,team:S.team,num:sel,stat:s.n,p:s.p,dv:DV,by:me()};if(x!=null){e.x=+x.toFixed(3);e.y=+y.toFixed(3)}if(res){if(isDl(s))e.ret=res;else e.res=res}if(fr&&!s.po&&!isDl(s)&&s.loc)e.src='free';S.ev.push(e);toast=s.n+(e.src?' (free)':'')+(res?' '+res:'')+' · '+pname(S.team,sel);sel=null;pend=null;pc=null;fr=false;clearTimeout(tt);tt=setTimeout(function(){toast='';render()},4000);if(navigator.vibrate)try{navigator.vibrate(15)}catch(ex){}}
function shotmap(){
  var ls=vis().filter(function(s){return s.loc&&!s.po&&!isDl(s)});if(!ls.length)return'';
  var on=ls.filter(function(s){return!mapOff[s.n]});
  var inb=S.ev.filter(function(e){return(mapT<0||e.team==mapT)&&(!mapH||e.per==mapH)&&ls.some(function(s){return s.n==e.stat})}),inf=inb.filter(function(e){return!mapS||(mapS==2)==!!e.src}),sl=inf.filter(function(e){return e.x!=null}),es=sl.filter(function(e){return on.some(function(s){return s.n==e.stat})});
  var dots=es.map(function(e){var i=ls.findIndex(function(s){return s.n==e.stat}),c=scol(ls,i);return'<circle cx="'+(e.team==1?1-e.x:e.x)*145+'" cy="'+(e.team==1?1-e.y:e.y)*90+'" r="1.7" fill="'+c+'" stroke="'+(c=='#ffffff'?'#14181f':'#fff')+'" stroke-width=".4"/>'}).join('');
  var h='<div class="card"><h3>Shot map</h3><div class="chp">'+['All'].concat(S.teams.map(function(t){return t.name})).map(function(n,i){return'<button data-a="mt" data-v="'+(i-1)+'" class="'+(mapT==i-1?'on':'')+'">'+esc(n)+'</button>'}).join('')+'</div><div class="chp">'+[['Full game',0],['1st half',1],['2nd half',2]].map(function(h2){return'<button data-a="mh" data-v="'+h2[1]+'" class="'+(mapH==h2[1]?'on':'')+'">'+h2[0]+'</button>'}).join('')+'</div><div class="chp">'+[['All shots',0],['Open play',1],['Frees',2]].map(function(x){return'<button data-a="ms" data-v="'+x[1]+'" class="'+(mapS==x[1]?'on':'')+'">'+x[0]+'</button>'}).join('')+'</div><div class="chp">'+ls.map(function(s,i){return'<button data-a="mo" data-v="'+esc(s.n)+'" class="'+(mapOff[s.n]?'':'on')+'"><span style="color:'+scol(ls,i)+(scol(ls,i)=='#ffffff'?';-webkit-text-stroke:1px #667085':'')+'">●</span> '+esc(s.n)+'</button>'}).join('')+'</div>'+smc(inf)+pitch(LG+dots)+''+dirKey()+'<div class="mut">'+sl.length+' of '+inf.length+' shots have a location</div>';
  var bands=[['0 to 20m',0,20],['20 to 45m',20,45],['45 to 65m',45,65],['65m and beyond',65,999]],lane=function(e){return e.y<.33?0:e.y>.67?2:1};
  h+='<h3 style="margin-top:12px">By distance from goal</h3>'+bands.map(function(b){return shrow(b[0],sl.filter(function(e){var d=(1-e.x)*145;return d>=b[1]&&d<b[2]}))}).join('')+'<h3 style="margin-top:12px">By side</h3>'+['Left','Centre','Right'].map(function(l,i){return shrow(l,sl.filter(function(e){return lane(e)==i}))}).join('')+'<h3 style="margin-top:12px">By source</h3>'+shrow('Open play',inb.filter(function(e){return!e.src}))+shrow('Frees',inb.filter(function(e){return e.src}))+'</div>';
  return h;
}
app.addEventListener('click',function(ev){
  var b=ev.target.closest('[data-a]');if(!b)return;var a=b.dataset.a,v=b.dataset.v;
  if(a=='tab'){tab=v;sel=null;warn=false;warn2=false;nm=false;subSt=null;showLog=false}
  else if(a=='run')S.run=!S.run;
  else if(a=='per'){if(+v==1&&(S.per!=1||S.sec>0))warn=true;else if(+v==2&&S.per!=2)warn2=true;else S.per=+v}
  else if(a=='team'){S.team=+v;sel=null;subSt=null}
  else if(a=='pp'){sel=+v?S.pitch[S.team][+v-1]:0;pend=null;pc=null}
  else if(a=='close'){sel=null;pend=null;pc=null}
  else if(a=='st'){if(S.stats[+v].loc||S.stats[+v].po||isDl(S.stats[+v])){pend=+v;pc=null;fr=false}else logEv(+v)}
  else if(a=='loc'){var r=b.getBoundingClientRect(),lx=Math.min(1,Math.max(0,(ev.clientX-r.left)/r.width)),ly=Math.min(1,Math.max(0,(ev.clientY-r.top)/r.height));if(S.team==1){lx=1-lx;ly=1-ly}if(S.stats[pend].po||isDl(S.stats[pend]))pc={x:lx,y:ly};else logEv(pend,lx,ly)}
  else if(a=='skip'){if(S.stats[pend].po||isDl(S.stats[pend]))pc={};else logEv(pend)}
  else if(a=='pw')logEv(pend,pc.x,pc.y,v)
  else if(a=='back'){if(pc)pc=null;else pend=null}
  else if(a=='mt')mapT=+v
  else if(a=='mh')mapH=+v
  else if(a=='pt')poT=+v
  else if(a=='ph')poH=+v
  else if(a=='pr')poOff[v]=!poOff[v]
  else if(a=='plt')plT=+v
  else if(a=='hs')hmS=!hmS
  else if(a=='ms')mapS=+v
  else if(a=='hp')hmP=!hmP
  else if(a=='fr')fr=v=='1'
  else if(a=='pls')plOn[v]=!plOn[v]
  else if(a=='pla'){var al=vis().every(function(s){return plOn[s.n]})&&!!plOn.__f;plOn={};if(!al){vis().forEach(function(s){plOn[s.n]=1});plOn.__f=1}}
  else if(a=='sort'){if(sortK==v)sortD=-sortD;else{sortK=v;sortD=v=='#'?1:-1}}
  else if(a=='w1'){S.per=1;S.sec=0;warn=false}
  else if(a=='w2'){S.per=1;warn=false}
  else if(a=='w0')warn=false
  else if(a=='h2y'){S.sec=1800;S.per=2;warn2=false}
  else if(a=='h2n')warn2=false
  else if(a=='dt')dlT=+v
  else if(a=='dh')dlH=+v
  else if(a=='dr')dlOff[v]=!dlOff[v]
  else if(a=='mo')mapOff[v]=!mapOff[v]
  else if(a=='undo'){for(var ui=S.ev.length-1;ui>=0;ui--)if(!S.tid||S.ev[ui].dv==DV){var ue=S.ev.splice(ui,1)[0];if(S.tid)S.del=(S.del||[]).concat(String(ue.id));break}toast=''}
  else if(a=='del'){S.ev=S.ev.filter(function(e){return String(e.id)!=v});if(S.tid)S.del=(S.del||[]).concat(String(v))}
  else if(a=='copy'){var t=document.getElementById('csv');t.select();try{navigator.clipboard.writeText(t.value)}catch(e){document.execCommand('copy')}b.textContent='Copied';return}
  else if(a=='saveset'){
    [0,1].forEach(function(i){S.teams[i].name=document.getElementById('tn'+i).value.trim()||('Team '+(i+1));var l=[];for(var n=1;n<=30;n++)l.push(document.getElementById('p'+i+'_'+n).value.trim());S.teams[i].players=l});
    var st=document.getElementById('stx').value.split('\n').map(function(l){var loc=/@\s*$/.test(l);l=l.replace(/@\s*$/,'');var p=l.split(':');var nn=p[0].trim(),po=/^(puckout|kickout)$/i.test(nn);return{n:nn,p:+p[1]||0,loc:loc||po,po:po}}).filter(function(s){return s.n});
    if(st.length)S.stats=st;tab='live'}
  else if(hAct(a,v)){}
  else if(acctAct(a,v)){}
  else if(teamAct(a,v)){}
  else if(hubAct(a,v)){}
  else if(a=='sst')stSub=v;
  else if(adminAct(a,v)){}
  else if(a=='bk'){backup();return}
  else if(a=='l0')ldPend=null
  else if(a=='l1'){var bk=ldPend;ldPend=null;if(bk){mergeH(bk.hist);bk.state.run=false;localStorage.setItem(K,JSON.stringify(bk.state));S=load()||def();newMatchUI();tab='live'}}
  else if(a=='upd'){save();updGo=true;if(updW)updW.postMessage('skip');return}
  else if(a=='newm')nm=true
  else if(a=='n0')nm=false
  else if(a=='n1')newMatch(1)
  else if(a=='n2')newMatch(0)
  else if(a=='sub')subSt={st:1}
  else if(a=='lg')showLog=true
  else if(a=='lx')showLog=false
  else if(a=='mode'){[0,1].forEach(function(i){var ne=document.getElementById('tn'+i);if(ne)S.teams[i].name=ne.value.trim()||('Team '+(i+1));for(var n=1;n<=30;n++){var pe=document.getElementById('p'+i+'_'+n);if(pe)S.teams[i].players[n-1]=pe.value.trim()}});var ps=parseStats();if(ps)S.stats=ps;S.mode=v=='simple'?'simple':'detailed';plOn={}}
  else if(a=='sx')subSt=null
  else if(a=='son')subSt={st:2,on:+v}
  else if(a=='soff'){subSt.off=+v;subSt.st=3}
  else if(a=='sback'){if(subSt.st==3){subSt.st=2;subSt.off=null}else subSt={st:1}}
  else if(a=='sok'){var tm=S.team,sl=S.pitch[tm].indexOf(subSt.off);if(sl>=0){S.pitch[tm][sl]=subSt.on;S.subs.push({id:newId(),dv:DV,sec:S.sec,per:S.per,team:tm,on:subSt.on,off:subSt.off,slot:sl+1})}subSt=null}
  else if(a=='sundo'){var tm2=S.team,li=-1;S.subs.forEach(function(s,i){if(s.team==tm2&&(!S.tid||s.dv==DV))li=i});if(li>=0){var u=S.subs.splice(li,1)[0];if(S.tid)S.sdel=(S.sdel||[]).concat(String(u.id));var s2=S.pitch[tm2].indexOf(u.on);if(s2>=0)S.pitch[tm2][s2]=u.off}subSt=null}
  save();render();
});
setInterval(function(){var n=Date.now();if(S.run){if(follower())S.sec=clockNow(S);else S.sec+=(n-last)/1000;var c=document.getElementById('clk');if(c)c.textContent=fmt(S.sec);sinceUpd();if(Math.floor(S.sec)%5==0)save()}last=n},500);
// ---- Match history and season stats ----
var HK='gaatracker.hist.v1',H=loadH(),hSeason=null,hTeam=null,hGrp=null,hGrpU=0,hAvg=1,hOn={},hSortK='apps',hSortD=-1,hDel=null;
function loadH(){try{var h=JSON.parse(localStorage.getItem(HK));return Array.isArray(h)?h.map(ren):[]}catch(e){return[]}}
function saveH(){try{localStorage.setItem(HK,JSON.stringify(H))}catch(e){}}
function stab(x){if(Array.isArray(x))return'['+x.map(stab).join(',')+']';if(x&&typeof x=='object')return'{'+Object.keys(x).filter(function(k){return x[k]!==undefined}).sort().map(function(k){return JSON.stringify(k)+':'+stab(x[k])}).join(',')+'}';return JSON.stringify(x)}
function mDate(m){return Math.floor(m.ev&&m.ev.length?Math.min.apply(null,m.ev.map(function(e){return e.id})):m.mid)}
function archive(){
  if(!S.ev.length||S.noHist)return;
  var m=JSON.parse(JSON.stringify(S));if(!m.tid)m.run=false;delete m.u;m.date=mDate(m);var js=JSON.stringify(m);
  var i=H.findIndex(function(x){return x.mid==m.mid});
  if(i>=0){var o=Object.assign({},H[i]),m2=Object.assign({},m);delete o.u;if(m.tid){o.sec=m2.sec=0;o.team=m2.team=0}if(stab(o)===stab(m2))return}
  m.u=S.u=Date.now();if(i>=0)H[i]=m;else H.push(m);
  H.sort(function(a,b){return b.date-a.date});saveH();markDirty(m.mid);
}
function mergeH(list){(list||[]).forEach(function(m){if(!m||!m.mid||!m.teams||!Array.isArray(m.ev))return;ren(m);var i=H.findIndex(function(x){return x.mid==m.mid});if(i>=0)H[i]=m;else H.push(m)});H.sort(function(a,b){return b.date-a.date});saveH()}
function yr(m){return new Date(m.date).getFullYear()}
function mScore(m,t){var g=0,p=0;m.ev.forEach(function(e){if(e.team==t){if(isG(e.stat))g++;else p+=e.p}});return g+'-'+String(p).padStart(2,'0')}
function nk(s){return String(s||'').trim().toLowerCase()}
function hGroups(){var g=[];(SY.teams||[]).forEach(function(t){var n=H.filter(function(m){return m.tid==t.id}).length;if(n)g.push({id:t.id,name:t.name,n:n})});
  var o=H.filter(function(m){return!m.tid||!myTeam(m.tid)}).length;if(o)g.push({id:'',name:'My own matches',n:o});return g}
function season(){
  var G=hGroups();if(!hGrpU||!G.some(function(g){return g.id===hGrp})){var g0=G.length?G[0].id:null;if(g0!==hGrp){hGrp=g0;hTeam=null;hSeason=null}}
  var GH=H.filter(function(m){return hGrp?m.tid==hGrp:(!m.tid||!myTeam(m.tid))});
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
    var T=m.teams[ti],seen={};
    m.stats.forEach(function(s){if(stats.indexOf(s.n)<0)stats.push(s.n)});
    var key=function(n){var nm=(T.players[n-1]||'').trim();return nm?'n:'+nk(nm):'#'+n},label=function(n){var nm=(T.players[n-1]||'').trim();return nm||'#'+n};
    var row=function(n){var k=key(n);if(!P[k]){P[k]={k:k,name:label(n),num:n,apps:0,g:0,p:0,c:{}};order.push(k)}if(!seen[k]){seen[k]=1;P[k].apps++}return P[k]};
    for(var n=1;n<=15;n++)if((T.players[n-1]||'').trim())row(n);
    (m.subs||[]).forEach(function(s){if(s.team==ti)row(s.on)});
    m.ev.forEach(function(e){if(e.team!=ti||!e.num)return;var r=row(e.num);if(isG(e.stat))r.g++;else r.p+=e.p;r.c[e.stat]=(r.c[e.stat]||0)+1});
  });
  return{rows:order.map(function(k){return P[k]}),stats:stats}
}
function history(){
  if(!H.length)return'<div class="card"><h3>History</h3><div class="mut">Every match you log is kept here automatically. Log a stat on the Live tab and it will show up.</div></div>';
  var z=season(),c=function(a,v,on,l){return'<button data-a="'+a+'" data-v="'+esc(v)+'" class="'+(on?'on':'')+'">'+l+'</button>'};
  var h=(z.groups.length>1?'<div class="card"><h3>Matches from</h3><div class="chp" style="margin-bottom:0">'+z.groups.map(function(g){return c('hg',g.id,g.id===hGrp,esc(g.name)+' <span class="mut">'+g.n+'</span>')}).join('')+'</div></div>':'')+'<div class="card"><h3>'+(z.groups.length>1?esc(z.groups.filter(function(g){return g.id===hGrp})[0].name)+' · season':'Season')+'</h3><div class="chp">'+z.years.map(function(y){return c('hy',y,hSeason==y,y)}).join('')+(z.years.length>1?c('hy','all',hSeason==='all','All'):'')+'</div><div class="mut">Your team</div><div class="chp">'+z.teams.map(function(t){return c('ht',t.name,nk(t.name)==nk(hTeam),esc(t.name)+' <span class="mut">'+t.n+'</span>')}).join('')+'</div></div>';
  var tm=z.ms.filter(function(m){return m.teams.some(function(t){return nk(t.name)==nk(hTeam)})}),sr=seasonRows(tm),rows=sr.rows;
  var cols=sr.stats.filter(function(n){return hOn[n]});
  var tot=function(r){return r.g*3+r.p},val=function(r,k){var v=k=='apps'?r.apps:k=='name'?0:k=='$'?tot(r):(r.c[k]||0);return(hAvg&&k!='apps'&&r.apps)?v/r.apps:v};
  var f=function(v){return hAvg?(Math.round(v*10)/10).toFixed(1):String(v)};
  rows.sort(function(a,b){if(hSortK=='name')return a.name.localeCompare(b.name)*hSortD;return(val(a,hSortK)-val(b,hSortK))*hSortD||a.name.localeCompare(b.name)});
  var th=function(k,l){return'<th class="sh'+(hSortK==k?' on':'')+'" data-a="hs" data-v="'+esc(k)+'">'+esc(l)+(hSortK==k?(hSortD<0?' ▼':' ▲'):'')+'</th>'};
  h+='<div class="card"><h3>'+esc(hTeam)+' players</h3><div class="mut">'+tm.length+' match'+(tm.length==1?'':'es')+(hSeason==='all'?'':' in '+hSeason)+'. A player counts as playing if named in the starting 15, subbed on, or logged a stat.</div><div class="row">'+c('ha',1,hAvg,'Per match')+c('ha',0,!hAvg,'Season totals')+'</div><div class="mut" style="margin-top:8px">Tap a stat to add it as a column.</div><div class="chp">'+sr.stats.map(function(n){return c('hc',n,hOn[n],esc(n))}).join('')+'</div>'+(rows.length?'<div class="sw"><table><tr>'+th('name','Player')+th('apps','Played')+th('$',hAvg?'Pts/match':'Score')+cols.map(function(n){return th(n,n)}).join('')+'</tr>'+rows.map(function(r){return'<tr><td>'+esc(r.name)+'</td><td>'+r.apps+'</td><td>'+(hAvg?f(val(r,'$')):r.g+'-'+String(r.p).padStart(2,'0'))+'</td>'+cols.map(function(n){return'<td>'+f(val(r,n))+'</td>'}).join('')+'</tr>'}).join('')+'</table></div>':'<div class="mut" style="margin-top:8px">No player stats for this team yet.</div>')+'</div>';
  h+='<div class="card"><h3>Matches ('+z.ms.length+')</h3>'+z.ms.map(function(m){var cur=m.mid==S.mid;return'<div class="ev"><span><b class="t0">'+esc(m.teams[0].name)+'</b> '+mScore(m,0)+' v '+mScore(m,1)+' <b class="t1">'+esc(m.teams[1].name)+'</b><br><span class="mut">'+new Date(m.date).toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short',year:'numeric'})+' · '+m.ev.length+' events'+(cur?' · <b>on Live now</b>':'')+(m.tid?' · '+(myTeam(m.tid)?esc(myTeam(m.tid).name):'team'):'')+'</span></span><span style="display:flex;gap:6px;flex:none;flex-wrap:wrap;justify-content:flex-end">'+(cur?'':'<button data-a="ho" data-v="'+m.mid+'">Open</button>')+(!m.tid&&AU&&(SY.teams||[]).length?'<button data-a="tmo" data-v="'+m.mid+'">To team</button>':'')+(!m.tid||isOwner(m.tid)?'<button data-a="hd" data-v="'+m.mid+'">Delete</button>':'')+'</span></div>'}).join('')+'<div class="mut" style="margin-top:6px">Open loads a match back into Live and Stats to view or fix it. On a team match, Open also lets you log stats alongside other coaches tracking it live. The match you are on now is saved to history first.</div></div>';
  return h;
}
function hDelBox(){if(!hDel)return'';var m=H.filter(function(x){return x.mid==hDel})[0];if(!m){hDel=null;return''}var cur=m.mid==S.mid;return'<div class="bd" data-a="hd0"></div><div class="sheet"><h3>Delete this match from history?</h3><div class="mut" style="margin-bottom:8px"><b>'+esc(m.teams[0].name)+' '+mScore(m,0)+' v '+mScore(m,1)+' '+esc(m.teams[1].name)+'</b>, '+new Date(m.date).toLocaleDateString()+'.<br>It will no longer count in season stats. This cannot be undone unless you have a backup file.'+(cur?' The match stays on the Live tab but will not be added to history again.':'')+'</div><div class="sg" style="grid-template-columns:1fr"><button data-a="hd1" style="border-color:var(--b);color:var(--b);font-weight:600">Delete from history</button><button data-a="hd0">Cancel</button></div></div>'}
function hAct(a,v){
  if(a=='hy')hSeason=v==='all'?'all':+v;
  else if(a=='ht'){hTeam=v;hOn={}}
  else if(a=='hg'){hGrp=v;hGrpU=1;hTeam=null;hSeason=null;hOn={}}
  else if(a=='ha')hAvg=+v;
  else if(a=='hc')hOn[v]=!hOn[v];
  else if(a=='hs'){if(hSortK==v)hSortD=-hSortD;else{hSortK=v;hSortD=v=='name'?1:-1}}
  else if(a=='hd')hDel=+v;
  else if(a=='hd0')hDel=null;
  else if(a=='hd1'){if(hDel==S.mid)S.noHist=1;markDel(hDel);H=H.filter(function(x){return x.mid!=hDel});saveH();hDel=null}
  else if(a=='ho'){var m=H.filter(function(x){return x.mid==+v})[0];if(m){if(!S.tid)S.run=false;save();localStorage.setItem(K,JSON.stringify(m));S=load()||def();newMatchUI();tab='an';stSub='m'}}
  else return false;
  return true;
}

// ---- Accounts and sync (Supabase) ----
var SB_URL='https://tgsqhlogashxkufdhbwf.supabase.co',SB_KEY='sb_publishable_Iue6R4PGLAIuma1PvnH8uQ_yspa3sob';
var AK='gaatracker.auth.v1',YK='gaatracker.sync.v1';
var AU=lsGet(AK),SY=lsGet(YK)||newSY(0);
(function(){var d=newSY(SY.intro);for(var k in d)if(SY[k]===undefined)SY[k]=d[k];if(SY.dels){for(var m in SY.dels)SY.pdel[m]=1;delete SY.dels}})();
function newSY(intro){return{dirty:{},pdel:{},tdel:{},cursor:'',tc:{},teams:[],track:'',role:'',last:0,err:'',intro:intro?1:0}}
var lg={step:1,email:'',pw:'',msg:'',busy:false},syncing=false,askUp=false,syncT=0;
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
  var req=mode=='new'?sbFetch('/auth/v1/signup',{method:'POST',body:{email:em,password:pw}}):sbFetch('/auth/v1/token?grant_type=password',{method:'POST',body:{email:em,password:pw}});
  req.then(function(j){if(!j||!j.access_token){lg.msg='Account created, but Supabase wants the email confirmed first. Turn off "Confirm email" in Supabase, then sign in.';return}
    setSession(j);SY=newSY(1);saveSY();lg={step:1,email:'',pw:'',msg:'',busy:false};tab='live';if(H.length)askUp=true;else syncNow()})
  .catch(function(e){var m=e.message||'';lg.msg=/invalid login/i.test(m)?'Wrong email or password.':/already registered|already been registered/i.test(m)?'There is already an account with that email. Use Sign in.':'Could not '+(mode=='new'?'create the account':'sign in')+': '+m})
  .then(function(){lg.busy=false;render()})}
function signOut(){var t=AU&&AU.access_token;if(t)fetch(SB_URL+'/auth/v1/logout',{method:'POST',headers:{apikey:SB_KEY,Authorization:'Bearer '+t}}).catch(function(){});AU=null;lsSet(AK,null);SY=newSY(1);saveSY();render()}
function markDirty(mid){if(AU){SY.dirty[mid]=1;saveSY();if(!syncT)syncT=setTimeout(function(){syncT=0;syncNow()},S.tid?2000:10000)}}
function markDel(mid){if(AU){var m=H.filter(function(x){return x.mid==mid})[0];delete SY.dirty[mid];if(m&&m.tid)SY.tdel[mid]=m.tid;else SY.pdel[mid]=1;saveSY();setTimeout(syncNow,500)}}
function rowsMerge(list,tid,curKey){
  var ch=false;(list||[]).forEach(function(r){
    if(tid)SY.tc[tid]=r.updated_at;else SY.cursor=r.updated_at;
    if(SY.dirty[r.mid]&&!tid)return;
    var i=H.findIndex(function(x){return x.mid==r.mid});
    if(i>=0&&(H[i].tid||null)!==(tid||null))return; // belongs to the other side (moved), leave it
    if(r.deleted){if(i>=0){H.splice(i,1);ch=true}if(r.mid==S.mid){S.noHist=1;try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}}return}
    var d=ren(r.data);if(!d||!d.teams)return;d.tid=tid||null;
    if(tid){
      if(d.mid==S.mid){var before=JSON.stringify(S.ev.length)+S.subs.length+(S.cu||0);S=mergeMatch(S,d);try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}if(i>=0)H[i]=d;else H.push(d);archive();ch=true;return}
      if(i<0){H.push(d);ch=true;return}var mg=mergeMatch(H[i],d);if(JSON.stringify(mg)!==JSON.stringify(H[i])){H[i]=mg;ch=true}
      if(mg.ev.length!=d.ev.length||(mg.subs||[]).length!=(d.subs||[]).length||(mg.del||[]).length!=(d.del||[]).length){mg.u=Date.now();SY.dirty[mg.mid]=1}return}
    if(i<0){H.push(d);ch=true}else if((H[i].u||0)<(d.u||0)){H[i]=d;ch=true}
    if(d.mid==S.mid&&!S.run&&(S.u||0)<(d.u||0)){localStorage.setItem(K,JSON.stringify(d));S=load()||S}
  });
  return ch}
function myTeam(id){return(SY.teams||[]).filter(function(t){return t.id==id})[0]}
function isOwner(id){var t=myTeam(id);return!!(t&&AU&&t.owner==AU.user.id)}
function dropTeamLocal(ids){ // teams this account is no longer in: take their matches off this phone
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
  if(!AU||syncing||!navigator.onLine)return Promise.resolve();syncing=true;rSync();
  var sentD={},sentP={},sentT={};
  return fresh().then(loadTeams).then(loadRole).then(function(){
    sentD=Object.assign({},SY.dirty);sentP=Object.assign({},SY.pdel);sentT=Object.assign({},SY.tdel);
    var mine=[],byTeam={};
    Object.keys(sentD).forEach(function(mid){var m=H.filter(function(x){return x.mid==mid})[0];if(!m)return;
      if(m.tid){if(!myTeam(m.tid))return;(byTeam[m.tid]=byTeam[m.tid]||[]).push({team_id:m.tid,mid:+mid,data:m,deleted:false})}
      else mine.push({user_id:AU.user.id,mid:+mid,data:m,deleted:false})});
    Object.keys(sentP).forEach(function(mid){mine.push({user_id:AU.user.id,mid:+mid,data:{},deleted:true})});
    Object.keys(sentT).forEach(function(mid){var t=sentT[mid];if(myTeam(t))(byTeam[t]=byTeam[t]||[]).push({team_id:t,mid:+mid,data:{},deleted:true})});
    var up=function(path,rows){return rows.length?sbFetch(path,{method:'POST',auth:1,headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:rows}):Promise.resolve()};
    var p=up('/rest/v1/matches?on_conflict=user_id,mid',mine);
    Object.keys(byTeam).forEach(function(t){p=p.then(function(){return up('/rest/v1/team_matches?on_conflict=team_id,mid',byTeam[t])})});
    return p;
  }).then(function(){
    Object.keys(sentD).forEach(function(k){delete SY.dirty[k]});Object.keys(sentP).forEach(function(k){delete SY.pdel[k]});Object.keys(sentT).forEach(function(k){delete SY.tdel[k]});saveSY();
    return sbFetch('/rest/v1/matches?select=mid,data,deleted,updated_at&order=updated_at.asc'+(SY.cursor?'&updated_at=gt.'+encodeURIComponent(SY.cursor):''),{auth:1});
  }).then(function(list){
    var ch=rowsMerge(list,null),p=Promise.resolve();
    (SY.teams||[]).forEach(function(t){p=p.then(function(){var c=SY.tc[t.id];return sbFetch('/rest/v1/team_matches?select=mid,data,deleted,updated_at&team_id=eq.'+t.id+'&order=updated_at.asc'+(c?'&updated_at=gt.'+encodeURIComponent(c):''),{auth:1}).then(function(l){if(rowsMerge(l,t.id))ch=true})})});
    return p.then(function(){if(ch){H.sort(function(a,b){return b.date-a.date});saveH()}SY.last=Date.now();SY.err='';saveSY()});
  }).catch(function(e){SY.err=navigator.onLine?e.message:'';saveSY()}).then(function(){syncing=false;render()});
}
function rSync(){var el=document.getElementById('syst');if(el)el.innerHTML=syncTxt()}
function ago(t){var s=Math.round((Date.now()-t)/1000);return s<60?'just now':s<3600?Math.round(s/60)+' min ago':s<86400?Math.round(s/3600)+' h ago':new Date(t).toLocaleDateString()}
function syncTxt(){if(!AU)return'';var n=Object.keys(SY.dirty).length+Object.keys(SY.pdel).length+Object.keys(SY.tdel).length;
  if(syncing)return'Syncing…';if(!navigator.onLine)return'Offline. '+(n?n+' change'+(n==1?'':'s')+' will sync when you have signal.':'Everything is saved on this phone.');
  if(SY.err)return'<span style="color:var(--b)">Sync problem: '+esc(SY.err)+'</span>';return SY.last?'Synced '+ago(SY.last)+(n?', '+n+' waiting':''):'Not synced yet'}
function acctCard(){
  if(!AU)return'<div class="card"><h3>Account</h3><div class="mut" style="margin-bottom:8px">Sign in to keep your matches safe and see them on any device. Without an account, matches live only on this phone.'+(SY.err?'<br><span style="color:var(--b)">'+esc(SY.err)+'</span>':'')+'</div><div class="row" style="margin-top:0"><button data-a="lgo" class="on">Sign in or create account</button></div></div>';
  return'<div class="card"><h3>Account</h3><div>Signed in as <b>'+esc(AU.user.email)+'</b></div><div class="mut" id="syst" style="margin:4px 0 0">'+syncTxt()+'</div><div class="row"><button data-a="sync">Sync now</button><button data-a="so">Sign out</button></div><div class="mut" style="margin-top:6px">Signing out keeps your matches on this phone.</div></div>'}
function loginView(){
  var nw=lg.step==2,h='<div class="card" style="margin-top:8vh;padding:20px 16px"><div style="text-align:center;margin-bottom:12px"><img src="icons/icon-192.png" alt="" width="64" height="64" style="border-radius:14px"><h2 style="margin:8px 0 4px">Stats tracker</h2><div class="mut">Sign in to keep your matches safe and see them on any device.</div></div>';
  h+='<div class="row" style="margin:0 0 12px"><button data-a="lgm" data-v="1" class="'+(nw?'':'on')+'">Sign in</button><button data-a="lgm" data-v="2" class="'+(nw?'on':'')+'">Create account</button></div>';
  h+='<label for="em">Email</label><input id="em" type="email" inputmode="email" autocomplete="email" placeholder="you@example.com" value="'+esc(lg.email)+'"><label for="pw">Password'+(nw?' (at least 6 characters)':'')+'</label><input id="pw" type="password" autocomplete="'+(nw?'new-password':'current-password')+'" value="'+esc(lg.pw)+'">';
  h+='<button data-a="lgs" class="on" style="width:100%"'+(lg.busy?' disabled':'')+'>'+(lg.busy?'Please wait…':nw?'Create account':'Sign in')+'</button>';
  if(lg.msg)h+='<div class="mut" style="margin-top:10px">'+esc(lg.msg)+'</div>';
  return h+'<div class="row" style="margin-top:16px"><button data-a="lgx">Use without an account</button></div></div>'}
function upBox(){if(!askUp||!AU)return'';return'<div class="bd"></div><div class="sheet"><h3>Add this phone\'s matches to your account?</h3><div class="mut" style="margin-bottom:8px">There '+(H.length==1?'is 1 match':'are '+H.length+' matches')+' saved on this phone. Adding them uploads them to '+esc(AU.user.email)+' so they are safe and show on your other devices. Nothing is deleted from this phone either way.</div><div class="sg" style="grid-template-columns:1fr"><button data-a="up1" class="on">Add them to my account</button><button data-a="up0">Not now, keep them on this phone only</button></div></div>'}
function acctAct(a,v){
  if(a=='lgo'){tab='login';lg.step=1;lg.msg=''}
  else if(a=='lgs')lgGo(lg.step==2?'new':'in');
  else if(a=='lgm'){lg.step=+v;lg.msg=''}
  else if(a=='lgx'){SY.intro=1;saveSY();tab='live'}
  else if(a=='so')signOut();
  else if(a=='sync')syncNow();
  else if(a=='up1'){askUp=false;H.forEach(function(m){SY.dirty[m.mid]=1});saveSY();syncNow()}
  else if(a=='up0'){askUp=false;syncNow()}
  else return false;
  return true}
app.addEventListener('input',function(ev){if(ev.target.id=='em')lg.email=ev.target.value;else if(ev.target.id=='pw')lg.pw=ev.target.value});
app.addEventListener('keydown',function(ev){if(ev.key=='Enter'&&(ev.target.id=='em'||ev.target.id=='pw')){ev.preventDefault();lgGo(lg.step==2?'new':'in')}});
window.addEventListener('online',function(){syncNow()});window.addEventListener('offline',rSync);
setInterval(function(){if(document.visibilityState==='visible')syncNow()},60000);
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible')syncNow()});
if(!AU&&!SY.intro)tab='login';

// ---- Teams ----
var tm={name:'',code:'',msg:'',busy:false,sheet:null,typed:'',copy:true};
function fmtCode(c){c=String(c||'');return c.length==6?c.slice(0,3)+'-'+c.slice(3):c}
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
    if(own)h+='<div style="margin:8px 0 4px">Join code: <b style="font-size:1.2rem;letter-spacing:.08em">'+fmtCode(t.code)+'</b></div><div class="row" style="margin-top:4px"><button data-a="tsh" data-v="'+t.id+'">Share code</button><button data-a="tnc" data-v="'+t.id+'">New code</button></div>';
    h+='<div class="mut" style="margin-top:8px">Members ('+t.members.length+')</div>'+t.members.map(function(m){var me=m.user_id==AU.user.id;return'<div class="ev"><span>'+esc(m.email||'Coach')+(me?' (you)':'')+'<br><span class="mut">'+(m.role=='owner'?'Owner':'Coach')+'</span></span>'+(own&&!me?'<button data-a="trm" data-v="'+t.id+'|'+m.user_id+'">Remove</button>':'')+'</div>'}).join('');
    h+='<div class="row">'+(own?(SY.role?'<button data-a="tdl" data-v="'+t.id+'" style="color:var(--b)">Delete team</button>':''):'<button data-a="tlv" data-v="'+t.id+'">Leave team</button>')+'</div></div>'});
  if(T.length)h+='<div class="mut">New matches are saved to</div><div class="chp">'+c('ttr','',!SY.track,'Just me')+T.map(function(t){return c('ttr',t.id,SY.track==t.id,esc(t.name))}).join('')+'</div>';
  h+='<div class="duo" style="margin-top:6px">'+(SY.role?'<div><label for="tmn">New team name</label><input id="tmn" maxlength="60" placeholder="e.g. Ballyhale U16s" value="'+esc(tm.name)+'"><button data-a="tcr" style="width:100%"'+(tm.busy?' disabled':'')+'>Create team</button></div>':'<div class="mut" style="align-self:center">Creating teams is limited to people the app admin allows. You can join a team with a code.</div>')+'<div><label for="tjc">Join code</label><input id="tjc" maxlength="8" autocapitalize="characters" placeholder="K7Q-4FM" value="'+esc(tm.code)+'"><button data-a="tjn" style="width:100%"'+(tm.busy?' disabled':'')+'>Join team</button></div></div>';
  if(tm.msg)h+='<div class="mut" style="margin-top:8px;color:var(--b)">'+esc(tm.msg)+'</div>';
  return h+'</div>'}
function teamBox(){var s=tm.sheet;if(!s||s.k=='adel')return'';var t=myTeam(s.team);if(!t&&s.k!='move'){tm.sheet=null;return''}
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
  else if(a=='tsh'){var t=myTeam(v),txt='Join '+t.name+' on Stats tracker: open https://cathalholl.github.io/Stats-app/ , create an account in Setup, then enter join code '+fmtCode(t.code);
    if(navigator.share)navigator.share({text:txt}).catch(function(){});else{try{navigator.clipboard.writeText(txt);tm.msg='Invite copied. Paste it into WhatsApp or a text.'}catch(e){tm.msg=txt}}}
  else if(a=='ttr')setTrack(v);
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
app.addEventListener('input',function(ev){var id=ev.target.id;if(id=='tmn')tm.name=ev.target.value;else if(id=='tjc')tm.code=ev.target.value;else if(id=='tty'){tm.typed=ev.target.value;var b=document.querySelector('[data-a="tdy"]'),t=tm.sheet&&myTeam(tm.sheet.team);if(b&&t)b.disabled=tm.typed.trim().toLowerCase()!=t.name.trim().toLowerCase();var b2=document.querySelector('[data-a="ady"]');if(b2)b2.disabled=tm.typed.trim().toLowerCase()!=String(b2.dataset.v).trim().toLowerCase()}});
app.addEventListener('change',function(ev){if(ev.target.id=='tcp')tm.copy=ev.target.checked});

// ---- Teams tab: your teams, live games, create/join ----
function isLive(m){return!!(m.tid&&myTeam(m.tid)&&m.ev&&m.ev.length&&(m.run||Date.now()-(m.u||m.cu||0)<30*60000))}
function liveCard(){
  var L=H.filter(isLive).sort(function(a,b){return(b.u||0)-(a.u||0)});
  var h='<div class="card"><h3><span style="color:#1a7f37">●</span> Live now</h3>';
  if(!L.length)return h+'<div class="mut">No team games going on right now. When a coach on one of your teams starts logging a match, it shows here and you can join in to log stats with them.</div></div>';
  return h+L.map(function(m){var cur=m.mid==S.mid,t=myTeam(m.tid),cl=Math.floor(clockNow(m)/60);
    return'<div class="ev"><span><b class="t0">'+esc(m.teams[0].name)+'</b> '+mScore(m,0)+' v '+mScore(m,1)+' <b class="t1">'+esc(m.teams[1].name)+'</b><br><span class="mut">'+esc(t.name)+' · '+(m.per==2?'2nd':'1st')+' half '+cl+'\''+(m.run?'':' (clock paused)')+(m.hostEmail?' · clock: '+esc(m.hostEmail):'')+'</span></span><button data-a="tgo" data-v="'+m.mid+'" class="on" style="flex:none">'+(cur?'Go to it':'Join')+'</button></div>'}).join('')+'<div class="mut" style="margin-top:6px">Join opens the game on your Live tab. Anything you log is added to the same match for everyone.</div></div>'}
function teamsTab(){
  if(!AU)return'<div class="card"><h3>Teams</h3><div class="mut" style="margin-bottom:8px">Sign in to share matches with other coaches, see your teams and join live games.</div><div class="row" style="margin-top:0"><button data-a="lgo" class="on">Sign in or create account</button></div></div>';
  var T=SY.teams||[],h=liveCard()+teamCard();
  if(T.length)h+='<div class="card"><h3>Start a team match</h3><div class="mut" style="margin-bottom:6px">Starts a new match on your Live tab that every coach on the team can see and join.</div><div class="sg" style="grid-template-columns:1fr">'+T.map(function(t){return'<button data-a="tnm" data-v="'+t.id+'">New match for '+esc(t.name)+'</button>'}).join('')+'</div></div>';
  return h+adminCard()}
function hubAct(a,v){
  if(a=='tgo'){var m=H.filter(function(x){return x.mid==+v})[0];if(m&&m.mid!=S.mid){if(!S.tid)S.run=false;save();localStorage.setItem(K,JSON.stringify(m));S=load()||def();newMatchUI()}tab='live';syncNow()}
  else if(a=='tnm'){setTrack(v);nm=true}
  else return false;
  return true}
setInterval(function(){if(AU&&tab=='tms'&&navigator.onLine&&document.visibilityState==='visible'&&!syncing&&!S.tid)syncNow()},15000);

// ---- Several phones on one team match ----
var DV=(function(){var d=localStorage.getItem('gaatracker.dev');if(!d){d=Math.random().toString(36).slice(2,10);try{localStorage.setItem('gaatracker.dev',d)}catch(e){}}return d})();
function newId(){return Date.now()+Math.random()}
function me(){return AU?AU.user.id:''}
function follower(m){m=m||S;return!!(m.tid&&m.host&&AU&&m.host!=AU.user.id)}
function canDel(e){return!S.tid||e.dv==DV||(AU&&e.by==AU.user.id)||isOwner(S.tid)}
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
  var C=(R.cu||0)>(L.cu||0)?R:L;['host','hostEmail','cs','cu','run','per'].forEach(function(k){B[k]=C[k]});
  B.sec=C===L?L.sec:clockNow(C);
  B.u=Math.max(L.u||0,R.u||0);B.team=L.team;B.noHist=L.noHist;
  return B}
function stampClock(){if(!S.tid||!AU)return;S.host=AU.user.id;S.hostEmail=AU.user.email;S.cs=S.sec;S.cu=Date.now()}
function clockCtl(){
  if(!follower())return'<div class="row"><button data-a="run">'+(S.run?'Pause clock':'Start clock')+'</button></div><div class="row"><button data-a="per" data-v="1" class="'+(S.per==1?'on':'')+'">1st half</button><button data-a="per" data-v="2" class="'+(S.per==2?'on':'')+'">2nd half</button></div>';
  return'<div class="mut" style="text-align:center;margin-top:10px">Clock run by <b>'+esc(S.hostEmail||'another coach')+'</b>. It follows their phone when you have signal.</div><div class="row"><button data-a="tko">Take over clock</button></div>'}
var pre=null;
app.addEventListener('click',function(ev){var b=ev.target.closest('[data-a]');pre={mid:S.mid,run:S.run,per:S.per,sec:S.sec};
  if(b&&follower()&&/^(run|per|w1|w2|h2y)$/.test(b.dataset.a)){ev.stopImmediatePropagation()}},true);
app.addEventListener('click',function(ev){var b=ev.target.closest('[data-a]');if(!b||!pre)return;var a=b.dataset.a;
  if(a=='tko'){stampClock();save();render();return}
  if(S.tid&&pre.mid==S.mid&&!follower()&&(S.run!=pre.run||S.per!=pre.per||Math.abs(S.sec-pre.sec)>1)){stampClock();save()}});
setInterval(function(){if(AU&&S.tid&&navigator.onLine&&document.visibilityState==='visible'&&!syncing)syncNow()},5000);

// ---- Admin: who can create teams ----
var AD={users:[],teams:[],at:0};
function loadRole(){
  return sbFetch('/rest/v1/rpc/my_role',{method:'POST',auth:1,body:{}}).then(function(r){SY.role=r||'';saveSY();
    if(SY.role!='admin')return;
    return Promise.all([sbFetch('/rest/v1/rpc/admin_users',{method:'POST',auth:1,body:{}}),sbFetch('/rest/v1/rpc/admin_teams',{method:'POST',auth:1,body:{}})]).then(function(x){AD={users:x[0]||[],teams:x[1]||[],at:Date.now()}})
  }).catch(function(){})}
function adminCard(){
  if(!AU||SY.role!='admin')return'';
  var h='<div class="card"><h3>Admin</h3><div class="mut" style="margin-bottom:6px">You decide who can create teams. People you allow can create teams and delete only their own. Only you can delete any team.</div>';
  h+='<div class="mut" style="margin-top:8px">People ('+AD.users.length+')</div>'+AD.users.map(function(u){var me2=u.user_id==AU.user.id;return'<div class="ev"><span>'+esc(u.email||'(no email)')+(me2?' (you)':'')+'<br><span class="mut">'+(u.role=='admin'?'Admin':u.role=='creator'?'Can create teams':'Can join teams')+'</span></span>'+(u.role=='admin'?'':u.role=='creator'?'<button data-a="arv" data-v="'+u.user_id+'">Remove right</button>':'<button data-a="agr" data-v="'+u.user_id+'">Allow teams</button>')+'</div>'}).join('');
  h+='<div class="mut" style="margin-top:12px">All teams ('+AD.teams.length+')</div>'+AD.teams.map(function(t){return'<div class="ev"><span><b>'+esc(t.name)+'</b><br><span class="mut">'+esc(t.owner_email||'?')+' · '+t.members+' member'+(t.members==1?'':'s')+'</span></span><button data-a="adl" data-v="'+t.id+'" style="color:var(--b)">Delete</button></div>'}).join('');
  if(AD.msg)h+='<div class="mut" style="margin-top:8px;color:var(--b)">'+esc(AD.msg)+'</div>';
  return h+'<div class="row"><button data-a="arf">Refresh</button></div></div>'}
function adminBox(){var s=tm.sheet;if(!s||s.k!='adel')return'';var t=AD.teams.filter(function(x){return x.id==s.team})[0];if(!t){tm.sheet=null;return''}
  var okName=tm.typed.trim().toLowerCase()==t.name.trim().toLowerCase();
  return'<div class="bd" data-a="tx"></div><div class="sheet"><h3>Delete '+esc(t.name)+'?</h3><div class="mut" style="margin-bottom:8px">Created by '+esc(t.owner_email||'?')+'. This removes the team and all its matches for its '+t.members+' member'+(t.members==1?'':'s')+'. It cannot be undone.</div><label for="tty">Type the team name to confirm</label><input id="tty" value="'+esc(tm.typed)+'" placeholder="'+esc(t.name)+'"><div class="sg" style="grid-template-columns:1fr"><button data-a="ady" data-v="'+esc(t.name)+'" style="border-color:var(--b);color:var(--b);font-weight:600"'+(okName?'':' disabled')+'>Delete team</button><button data-a="tx">Cancel</button></div></div>'}
function adminCall(fn,body){if(!navigator.onLine){AD.msg='You need signal for this.';return render()}AD.msg='';
  return fresh().then(function(){return sbFetch('/rest/v1/rpc/'+fn,{method:'POST',auth:1,body:body})}).then(loadRole).then(function(){return syncNow()}).catch(function(e){AD.msg=e.message}).then(render)}
function adminAct(a,v){
  if(a=='agr')adminCall('set_creator',{p_user:v,p_allow:true});
  else if(a=='arv')adminCall('set_creator',{p_user:v,p_allow:false});
  else if(a=='arf')adminCall('my_role',{});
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
  var name=bkName(),data=JSON.stringify({app:'stats-tracker',version:2,saved:new Date().toISOString(),state:S,history:H},null,1),file;
  try{file=new File([data],name,{type:'application/json'})}catch(e){}
  if(file&&navigator.canShare&&navigator.canShare({files:[file]})){navigator.share({files:[file],title:name}).catch(function(){});return}
  var url=URL.createObjectURL(new Blob([data],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url)},10000);
}
function ldBox(){if(!ldPend)return'';var st=ldPend.state,x=st.ev.length;return'<div class="bd" data-a="l0"></div><div class="sheet"><h3>Load this backup?</h3><div class="mut" style="margin-bottom:8px"><b>'+esc(st.teams[0].name)+' v '+esc(st.teams[1].name)+'</b>, '+x+' event'+(x==1?'':'s')+(ldPend.saved?', saved '+esc(new Date(ldPend.saved).toLocaleString()):'')+'.<br>This replaces the match on the Live tab'+(ldPend.hist.length?', and adds '+ldPend.hist.length+' match'+(ldPend.hist.length==1?'':'es')+' to History (matches already there are updated, none are removed)':'')+'. Save a backup of the current one first if you need it.</div><div class="sg" style="grid-template-columns:1fr"><button data-a="l1" class="on">Replace with this backup</button><button data-a="bk">Save current match first</button><button data-a="l0">Cancel</button></div></div>'}
app.addEventListener('change',function(ev){
  if(ev.target.id!='ldf')return;var f=ev.target.files&&ev.target.files[0];ev.target.value='';if(!f)return;
  var r=new FileReader();r.onload=function(){var j=null;try{j=JSON.parse(r.result)}catch(e){}var st=j&&(j.state||j);
    if(!st||!st.teams||st.teams.length!=2||!Array.isArray(st.ev)||!Array.isArray(st.stats)){toast='That file is not a Stats tracker backup';render();return}
    ldPend={state:st,saved:j.saved||null,hist:Array.isArray(j.history)?j.history:[]};render()};r.readAsText(f);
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
var updW=null,updGo=false;
function updBar(){if(!updW)return'';return'<div class="card" style="display:flex;align-items:center;gap:10px;border-color:var(--a)"><div style="flex:1"><b>Update ready</b><div class="mut">Your match is saved and stays as it is.</div></div><button data-a="upd" class="on" style="flex:none;padding:10px 14px">Update now</button></div>'}
if('serviceWorker' in navigator){
  window.addEventListener('load',function(){
    navigator.serviceWorker.register('sw.js').then(function(reg){
      var seen=function(w){if(w&&navigator.serviceWorker.controller){updW=w;render()}};
      if(reg.waiting)seen(reg.waiting);
      reg.addEventListener('updatefound',function(){var w=reg.installing;if(!w)return;w.addEventListener('statechange',function(){if(w.state==='installed')seen(w)})});
      setInterval(function(){reg.update().catch(function(){})},30*60*1000);
    }).catch(function(){});
    navigator.serviceWorker.addEventListener('controllerchange',function(){if(updGo){updGo=false;location.reload()}});
  });
}

render();wake();
