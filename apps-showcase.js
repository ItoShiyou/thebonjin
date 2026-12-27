document.querySelectorAll('[data-demo]').forEach(d=>{
 const sample=d.querySelector('.demo-sample'),out=d.querySelector('.demo-result'),choices=[...d.querySelectorAll('[data-result]')];
 choices.forEach(b=>b.addEventListener('click',()=>{choices.forEach(c=>c.setAttribute('aria-pressed',String(c===b)));sample.textContent=b.dataset.visual;out.textContent=b.dataset.result;}));
 d.querySelector('[data-reset]')?.addEventListener('click',()=>{choices.forEach(c=>c.setAttribute('aria-pressed','false'));sample.textContent=sample.dataset.initial;out.textContent='選んで試してみましょう。';});
});
const input=document.querySelector('#app-search');if(input){const groups=[...document.querySelectorAll('.group')],status=document.querySelector('#search-status');function filter(){const terms=input.value.toLowerCase().trim().split(/\s+/).filter(Boolean);let count=0;groups.forEach(g=>{let n=0;g.querySelectorAll('.tile').forEach(t=>{const visible=terms.every(s=>t.dataset.search.toLowerCase().includes(s));t.hidden=!visible;if(visible){n++;count++;}});g.hidden=n===0;});status.textContent=count+'本';document.querySelector('#no-results').hidden=count!==0;}input.addEventListener('input',filter);filter();}
