// 업무 대시보드 — 마을 데이터(allAgents·USAGE)를 카드로 보여 준다. village.js 보다 뒤에 불러온다.
// 마을 코드는 건드리지 않고 읽기만 한다. 카드를 누르면 기존 대화창(openPanel)이 열린다.
(function(){
  const $=id=>document.getElementById(id);
  let mode='village';try{mode=localStorage.getItem('viewMode')||'village'}catch(e){}
  let filter='all', q='';

  const root=document.createElement('div');root.id='dash';
  root.innerHTML=`
  <div class="dtop">
    <h1><i></i>에이전트 현황</h1>
    <div class="dstat" id="dChips"></div>
    <div class="dsp"></div>
    <div class="duse" id="dUse"></div>
    <input class="dsearch" id="dQ" placeholder="세션 이름 검색">
    <button class="dbtn pri" data-act="askSpawnTop">＋ 새 에이전트</button>
    <button class="dbtn" data-act="toggleOrg" title="조직도·상관/부하 보기">세션 목록</button>
    <button class="dbtn" id="dToVillage" title="마을(픽셀) 화면으로 전환">마을 보기</button>
    <button class="dbtn" data-act="openSettings">설정</button>
    <button class="dbtn" data-act="toggleHud" title="그 밖의 메뉴">⋯</button>
  </div>
  <div class="dbody" id="dBody"></div>`;
  document.body.appendChild(root);

  const back=document.createElement('button');
  back.id='dBack';back.className='dbtn pri';back.textContent='📊 대시보드';
  back.style.cssText='position:fixed;left:12px;bottom:12px;z-index:62;display:none';
  document.body.appendChild(back);

  function setMode(m){
    mode=m;try{localStorage.setItem('viewMode',m)}catch(e){}
    document.body.classList.toggle('dash',m==='dash');
    back.style.display=m==='dash'?'none':'block';
    if(m==='dash')render(true);
  }
  $('dToVillage').onclick=()=>setMode('village');
  back.onclick=()=>setMode('dash');
  $('dQ').oninput=e=>{q=e.target.value.trim().toLowerCase();render(true)};

  const avatar=(a,st,sl)=>{
    const sp=sprite(a.id);
    if(!sp)return `<div class="dav"><div class="mono">${esc((a.title||'?').trim().slice(0,1).toUpperCase())}</div></div>`;
    const key=sl?'sleep':st==='work'?'work':st==='wait'?'raise':st==='stall'?'oops':'idle';
    const im=(sp[key]&&sp[key].naturalWidth)?sp[key]:sp.idle;
    return `<div class="dav"><div class="ring"></div><img src="${esc(im.src)}" alt="">${
      st==='work'?'<div class="spark"><i></i><i></i><i></i></div>':st==='wait'?'<div class="bang">!</div>':''}</div>`;
  };
  const LBL={work:'진행 중',wait:'확인 필요',stall:'멈춤',idle:'대기'};

  function card(a){
    const st=stateOf(a), sl=asleep(a,st);
    const parent=a.parent&&byId(a.parent);
    const kids=agents.filter(k=>k.parent===a.id).length;
    let line='', cls='';
    if(st==='wait'){line=a.needsAction||(a.maybeApproval?'승인 창을 기다리는 중 ('+(a.pendingTool||'')+')':'확인이 필요해요');cls='need'}
    else if(st==='work'&&a.doing){line=a.doing;cls='doing'}
    else line=a.summary||a.speech||'';
    const model=(a.engine&&a.engine!=='claude')?(a.engine==='codex'?'Codex':a.engine==='gemini'?'Gemini':a.engine):(MODEL_NAMES[modelKey(a.model)]||a.model||'');
    const tk=a.tokens&&a.tokens.today?`오늘 ${kn(a.tokens.today)} 토큰`:'';
    const meta=[model&&`<span>${esc(model)}</span>`,a.turns!=null&&`<span>${a.turns}턴</span>`,a.lastActivityAt&&`<span>${esc(ago(a.lastActivityAt))}</span>`,
      tk&&`<span class="up">${esc(tk)}</span>`,a.queued&&`<span>대기 지시 ${a.queued}</span>`,
      parent&&`<span>↳ ${esc(short(parent.title,14))}</span>`,kids&&`<span>부하 ${kids}</span>`].filter(Boolean).join('');
    return `<div class="dcard ${st}${sl?' asleep':''}" data-id="${esc(a.id)}">${avatar(a,st,sl)}
      <div class="dmain"><div class="dhead"><span class="dname" title="${esc(a.title)}">${esc(a.title)}</span><span class="dst ${st}">${LBL[st]}</span></div>
      <div class="dline ${cls}">${esc(short(line,150))||'<span style="opacity:.4">—</span>'}</div>
      <div class="dmeta">${meta}</div></div></div>`;
  }

  let sig='';
  function render(force){
    if(mode!=='dash'||typeof agents==='undefined')return;
    const list=agents.filter(a=>!a.guest&&(!q||(a.title||'').toLowerCase().includes(q)));
    const by={wait:[],work:[],idle:[]};
    for(const a of list){const s=stateOf(a);(s==='wait'?by.wait:s==='work'?by.work:by.idle).push(a)}
    const rec=(x,y)=>(y.lastActivityAt||0)-(x.lastActivityAt||0);
    Object.values(by).forEach(v=>v.sort(rec));
    const all=agents.filter(a=>!a.guest);
    const cnt={all:all.length,wait:all.filter(a=>stateOf(a)==='wait').length,work:all.filter(a=>stateOf(a)==='work').length};
    cnt.idle=cnt.all-cnt.wait-cnt.work;
    const chips=[['all','전체','#6b7385'],['wait','확인 필요','var(--alert)'],['work','진행 중','var(--work)'],['idle','대기','var(--idle)']]
      .map(([k,t,c])=>`<span class="dchip${filter===k?' on':''}" data-f="${k}"><span class="dd" style="background:${c}"></span>${t} <b>${cnt[k]}</b></span>`).join('');
    // 사용량 (기존 USAGE 재사용)
    let use='';const u=(typeof USAGE!=='undefined')?USAGE:null;
    if(u){
      const wk=u.plan&&u.plan.windows&&u.plan.windows.find(w=>/all models/i.test(w.label));
      const pct=wk?Math.max(0,Math.min(100,wk.percentUsed||0)):null;
      if(pct!=null)use+=`주간 <span class="bar"><i style="width:${pct}%;${pct>85?'background:var(--alert)':pct>60?'background:#e0a23a':''}"></i></span><b>${pct}%</b>`;
      if(u.tokens)use+=` · 오늘 <b>${kn(u.tokens.today)}</b> 토큰`;
    }
    let body='';
    const sec=(t,arr,key)=>(filter==='all'||filter===key)&&arr.length?`<div class="dsec"><b>${t}</b>${arr.length}</div><div class="dgrid">${arr.map(card).join('')}</div>`:'';
    body=sec('확인이 필요해요',by.wait,'wait')+sec('진행 중',by.work,'work')+sec('대기·휴식',by.idle,'idle');
    if(!body)body='<div class="dempty">표시할 세션이 없어요</div>';
    const s=chips+'|'+use+'|'+body;
    if(!force&&s===sig)return;
    sig=s;
    $('dChips').innerHTML=chips;$('dUse').innerHTML=use;
    const bd=$('dBody'),top=bd.scrollTop;bd.innerHTML=body;bd.scrollTop=top;
  }

  root.addEventListener('click',e=>{
    const c=e.target.closest('[data-f]');if(c){filter=c.dataset.f;render(true);return}
    const k=e.target.closest('.dcard');if(k)openPanel(k.dataset.id);
  });
  root.addEventListener('contextmenu',e=>{
    const k=e.target.closest('.dcard');if(k){e.preventDefault();showMenu(e.clientX,e.clientY,k.dataset.id)}
  });

  setMode(mode);
  setInterval(()=>render(false),1200);
})();
