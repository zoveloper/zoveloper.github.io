(()=>{
const $=id=>document.getElementById(id);
const format=new Intl.NumberFormat('en-CA',{style:'currency',currency:'CAD'});
const money=c=>c===null?'—':format.format(c/100);
const month=p=>new Date(p+'-15T12:00:00').toLocaleDateString('en-CA',{month:'short',year:'numeric'});
const num=n=>n===null?'—':n.toLocaleString('en-CA');
const choose=(id,items,label)=>items.forEach(v=>$(id).add(new Option(label(v),v)));
const periods=[...new Set(invoices.map(r=>r.period))].sort().reverse();
choose('period',periods.filter(p=>p.startsWith('2026-')),month);
choose('area',[...new Set(invoices.map(r=>r.region))].sort(),v=>v);
const types=['All','Duplicate','Mismatch','Missing','Usage'];
let flag='All',rows=[];
const instructions={
 Duplicate:'Accounts payable: hold the later invoice. Check whether it replaces the first bill before approving either one.',
 Missing:'Billing coordinator: request a statement for this meter. Do not assume that missing consumption was zero.',
 Mismatch:'Billing analyst: compare the contract rate and fixed fee with the supplier’s line items. Ask for a corrected statement if necessary.',
 Usage:'Facilities: verify the reading, billing cycle and operating hours before investigating equipment. This is not a payment hold.'
};
const tag=(name,text,cls='')=>{const e=document.createElement(name);e.textContent=text;e.className=cls;return e};
function info(r){
 const first=invoices.find(b=>b.meter===r.meter&&b.period===r.period&&b.flag!=='Duplicate');
 const diff=r.cents-r.expected;
 return ({
 Duplicate:'The first bill was '+first.invoice+' for '+money(first.cents)+'. This additional invoice arrived on '+r.received+'.',
 Missing:'The meter register requires one invoice for '+month(r.period)+'. No bill matched this meter and month.',
 Mismatch:num(r.kwh)+' kWh × '+r.rate+'¢ + '+money(r.fee)+' fee = '+money(r.expected)+'. The bill is '+money(Math.abs(diff))+(diff>0?' above':' below')+' that amount.',
 Usage:num(r.kwh)+' kWh vs. '+num(r.prior_kwh)+' kWh in the same month last year (+'+r.change_pct+'%).'
 })[r.flag];
}
function show(r){
 $('evidence').replaceChildren(tag('h4',r.site+' · '+r.meter+' · '+(r.invoice||'No invoice')),tag('p',info(r)),tag('p',instructions[r.flag]));
}
function update(){
 const all=invoices.filter(r=>r.period===$('period').value&&(!$('area').value||r.region===$('area').value));
 const issues=all.filter(r=>r.flag!=='Clear');
 const sum=(arr,k)=>arr.reduce((a,b)=>a+(b[k]||0),0);
 const meters=new Set(all.map(r=>r.meter)).size;
 const missing=issues.filter(r=>r.flag==='Missing').length;
 const duplicate=issues.filter(r=>r.flag==='Duplicate');
 const received=all.length-missing;
 const cards=[['Bills submitted',received+' bills'],['Meters covered',(meters-missing)+' of '+meters],['Submitted total',money(sum(all,'cents'))],['Potential overpayment',money(sum(all,'exposure'))]];
 $('totals').replaceChildren(...cards.map(([k,v])=>{const a=tag('div',k);a.append(tag('strong',v));return a}));
 const dup=sum(duplicate,'exposure');
 $('breakdown').textContent=money(dup)+' in possible duplicate bills + '+money(sum(issues,'exposure')-dup)+' above expected charges. Pending verification; no savings booked.';
 for(const btn of $('queues').children){
  const f=btn.dataset.filter;
  btn.textContent=(f==='All'?'All flags':f)+' · '+issues.filter(r=>f==='All'||r.flag===f).length;
  btn.setAttribute('aria-pressed',f===flag);
 }
 rows=issues.filter(r=>flag==='All'||r.flag===flag);
 const body=$('issues');body.replaceChildren();
 for(const [i,r] of rows.entries()){
   const tr=tag('tr',''),td=tag('td',''),btn=tag('button',r.site);
   btn.setAttribute('aria-controls','evidence');
   btn.onclick=()=>{
     body.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b===btn));
     show(r);
   };
   td.append(btn);
   tr.append(td,tag('td',r.flag),tag('td',money(r.cents)),tag('td',money(r.exposure)));
   body.append(tr);
   if(i===0)btn.click();
 }
 if(!rows.length)$('evidence').textContent='No matching exceptions. Choose another category or region.';
 $('extract').disabled=!rows.length;
}
for(const f of types){
 const b=tag('button','');b.dataset.filter=f;
 b.onclick=()=>{flag=f;update()};$('queues').append(b);
}
for(const id of ['period','area'])$(id).onchange=()=>{flag='All';update()};
$('extract').onclick=()=>{
 const quote=x=>'"'+String(x??'').replaceAll('"','""')+'"';
 const data=[['Period','Meter','Site','Invoice','Flag','Submitted CAD','Potential overpayment CAD','Evidence','Next step'],
 ...rows.map(r=>[r.period,r.meter,r.site,r.invoice,r.flag,r.cents===null?'':(r.cents/100).toFixed(2),(r.exposure/100).toFixed(2),info(r),instructions[r.flag]])];
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data.map(line=>line.map(quote).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
 a.download='exceptions-'+$('period').value+'-'+($('area').value||'all')+'-'+flag+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2500);
};
update();
})();
