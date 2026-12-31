(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const chapters = ['Origins and AP Space Policy','ISRO missions and technology','Satellite communication',
    'NavIC, GAGAN and navigation','Remote sensing and applications','Space and national security',
    'EDUSAT and satellite education','DRDO and defence technology'];
  const tags = {adapted:'Adapted PYQ',reconstructed:'Reconstructed PYQ',concept:'Concepts',analysis:'Analysis',ca:'Current Affairs'};
  const letters = 'ABCD';
  const stateKey='unit3-practice-20261228-v1';
  const el = (tag,txt,cls) => {
    const node=document.createElement(tag);
    if(txt!==undefined)node.textContent=txt;
    if(cls)node.className=cls;
    return node;
  };
  function initialise(rows) {
    if(rows.length!==1025)throw Error('Incomplete bank');
    let saved={};
    try{saved=JSON.parse(localStorage.getItem(stateKey))||{}}catch{}
    const answers = Array.isArray(saved.answers)?saved.answers:[];
    const positions = saved.positions||{};
    chapters.forEach((name,i)=>$('chapter').add(new Option('3.'+(i+1)+' · '+name,String(i+1))));
    for(const id of ['chapter','kind','lang']){
      const select=$(id);
      if([...select.options].some(o=>o.value===saved[id]))select.value=saved[id];
    }
    let view=[],pos=0;
    const mode=()=>$('chapter').value+'-'+$('kind').value;
    const answered=i=>Number.isInteger(answers[i]) && answers[i]>=0 && answers[i]<4;
    function save(){
      positions[mode()]=pos;
      try{localStorage.setItem(stateKey,JSON.stringify({chapter:$('chapter').value,kind:$('kind').value,lang:$('lang').value,answers,positions}));}
      catch{$('storage').textContent='Storage unavailable. Progress lasts until this page closes.';}
    }
    function filter(){
      const chapter=Number($('chapter').value), kind=$('kind').value;
      for(const option of $('kind').options){
        option.disabled=option.value==='reconstructed'&&[6,7].includes(chapter);
      }
      if($('kind').selectedOptions[0].disabled){$('kind').value='pyq';return filter();}
      view=[];
      rows.forEach((q,i)=>{
        if(chapter && chapter!==q.ch)return;
        if(kind==='all'||q.cat===kind||kind==='pyq'&&['adapted','reconstructed'].includes(q.cat)||
          kind==='practice'&&['concept','analysis'].includes(q.cat))view.push(i);
      });
      pos=Number.isInteger(positions[mode()])&&positions[mode()]>=0&&positions[mode()]<view.length?positions[mode()]:0;
      render();
    }
    const text=(s,lang)=>lang==='te'?s.split('@').at(-1):s.split('@')[0];
    function question(q,lang){
      const block=el('div',undefined,'dual');
      block.lang=lang;
      block.append(el('p',lang==='te'?q.t:q.e,'prompt'));
      if(q.st.length){
        const list=el('ol');
        list.type='I';
        q.st.forEach(statement=>list.append(el('li',text(statement,lang))));
        block.append(list);
      }
      if(q.tab.length){
        const table=el('table'),head=el('tr');
        const name=lang==='te'?'జాబితా':'List';
        head.append(el('th',name+' I'),el('th',name+' II'));
        table.append(head);
        q.tab.forEach(([a,b],i)=>{
          const row=el('tr');
          row.append(el('td',a?['I','II','III','IV','V'][i]+'. '+text(a,lang):''),el('td','ABCDE'[i]+'. '+text(b,lang)));
          table.append(row);
        });
        block.append(table);
      }
      return block;
    }
    function updateScore(){
      const done=view.filter(answered);
      const right=done.filter(i=>answers[i]===rows[i].key).length;
      const wrong=done.length-right;
      $('bar').max=view.length;
      $('bar').value=done.length;
      $('summary').textContent=done.length+' answered · '+right+' correct · '+wrong+' wrong';
      $('score').textContent='Score '+Number((right-wrong/3).toFixed(2));
      $('todo').disabled=done.length===view.length;
    }
    function reference(title,hash){
      const link=el('a',title);
      link.href=hash;
      $('references').append(link);
    }
    function reveal(){
      const i=view[pos],q=rows[i],chosen=answers[i];
      [...$('choices').children].forEach((node,j)=>{
        node.disabled=true;
        if(j===q.key)node.classList.add('right');
        else if(j===chosen)node.classList.add('wrong');
      });
      const right=chosen===q.key;
      const message=el('div',undefined,right?'right':'wrong');
      message.append(el('strong',right?'Correct · '+letters[chosen]:'You chose '+letters[chosen]+' · Correct answer '+letters[q.key]));
      const why=el('p',q.why);
      why.lang='te';
      message.append(why);
      $('result').replaceChildren(message);
      $('retry').disabled=false;
      reference('Explanation · p. '+q.ap,'#unit3-key-'+q.ap);
      updateScore();
    }
    function render(){
      const i=view[pos],q=rows[i],n=view.length;
      const lang=$('lang').value;
      $('jump').max=n;
      $('jump').value=pos+1;
      $('total').textContent='/ '+n;
      $('prev').disabled=pos===0;
      $('next').disabled=pos===n-1;
      $('retry').disabled=!answered(i);
      $('number').textContent='3.'+q.ch+' · '+(q.cat==='ca'?'CA':'CORE')+' · Q'+q.id+' · Group '+q.track;
      $('tag').textContent=tags[q.cat];
      $('source').textContent=q.source;
      const langs=lang==='both'?['te','en']:[lang];
      $('stem').replaceChildren(...langs.map(l=>question(q,l)));
      $('result').replaceChildren();
      $('references').replaceChildren();
      reference('Question paper · p. '+q.qp,'#unit3-paper-'+q.qp);
      $('choices').replaceChildren();
      q.opts.forEach((option,j)=>{
        const button=el('button');
        button.type='button';
        button.append(el('b',letters[j]));
        const label=el('span');
        const seen=new Set();
        for(const l of langs){
          const s=text(option,l);
          if(seen.has(s))continue;
          seen.add(s);
          const line=el('span',s);
          line.lang=l;
          label.append(line);
        }
        button.append(label);
        button.onclick=()=>{
          if(answered(i))return;
          answers[i]=j;save();reveal();
          $('result').scrollIntoView({block:'nearest'});
          const bottom=$('result').getBoundingClientRect().bottom;
          const cutoff=document.querySelector('.steps').getBoundingClientRect().top;
          if(bottom>cutoff)window.scrollBy(0,bottom-cutoff+12);
        };
        $('choices').append(button);
      });
      if(answered(i))reveal();else updateScore();
      save();
    }
    function move(to){
      if(!Number.isInteger(to)||to<0||to>=view.length){$('jump').value=pos+1;return;}
      pos=to;
      render();
      $('card').focus({preventScroll:true});
      $('card').scrollIntoView({block:'start'});
    }
    $('prev').onclick=()=>move(pos-1);
    $('next').onclick=()=>move(pos+1);
    $('retry').onclick=()=>{answers[view[pos]]=null;move(pos);};
    $('todo').onclick=()=>{
      for(let step=1;step<=view.length;step++){
        const next=(pos+step)%view.length;
        if(!answered(view[next])){move(next);return;}
      }
    };
    $('jump').onfocus=()=>$('jump').select();
    $('jump').onchange=()=>move(Number($('jump').value)-1);
    $('jump').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('jump').blur();}};
    $('chapter').onchange=filter;
    $('kind').onchange=filter;
    $('lang').onchange=render;
    filter();
    $('app').hidden=false;
    $('loading').hidden=true;
  }
  fetch('/static/books/g1-unit3/practice/bank.json?v=20261228').then(r=>{
    if(!r.ok)throw Error('Unavailable');
    return r.json();
  }).then(initialise).catch(()=>{
    $('loading').textContent='Practice could not load. Refresh this page or use the question paper and answer key above.';
  });
})();