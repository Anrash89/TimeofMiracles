let key='',data,rows=[],generation=0;
const filter=$('#filter'),statusBox=$('#status'),panel=$('#panel'),settings=$('#settings');
const current=()=>data.cities.find(c=>c.name===filter.value);
function table(el,head,body){
 el.replaceChildren();
 for(const [i,row] of [head,...body].entries()){
 const tr=el.insertRow();
 for(const v of row){
 const cell=document.createElement(i?'td':'th');cell.textContent=v??'';tr.append(cell);
 }
 }
}
function render(){
 const c=current();
 rows=data.rows.filter(r=>!c||r[1]===c.name).reverse();
 $('#totals').textContent='Всего заявок: '+data.rows.length+'   •   Детей: '+data.cities.reduce((n,x)=>n+x.children,0)+'   •   Открыто направлений: '+data.cities.filter(x=>x.open).length;
 settings.hidden=!c;
 if(c){
 $('#active').checked=c.active;$('#limit').value=c.limit;$('#cap').value=c.cap;
 }
 $('#counts').textContent=c?(c.open?'Приём открыт':c.active?'Лимит достигнут':'Приём закрыт')+' · Заявок: '+c.count+' · Детей: '+c.children:'Для настройки лимитов выберите город.';
 $('#title').textContent=rows.length?'Семьи · '+rows.length:'Заявок пока нет';
 $('#export').disabled=!rows.length;
 $('table').hidden=!rows.length;
 table($('table'),data.head,rows.map(r=>r.slice(0,-1)));
 table($('#summary'),['Город','Приём','Заявки / лимит','Дети / лимит'],data.cities.map(x=>[x.name,x.open?'Открыт':x.active?'Лимит достигнут':'Закрыт',x.count+' / '+(x.limit||'∞'),x.children+' / '+(x.cap||'∞')]));
}
async function refresh(change){
 const g=generation;
 panel.inert=true;statusBox.textContent='Обновляем данные…';
 try{
 if(change)await request('save',{key,...change});
 if(g!==generation)return;
 const view=await request('list',{key});
 if(g!==generation)return;
 data=view;
 const prev=filter.value;
 filter.replaceChildren(new Option('Все города',''),...data.cities.map(c=>new Option(c.name,c.name)));
 filter.value=prev;panel.hidden=false;render();
 statusBox.textContent=change?'Настройки сохранены.':'';
 }catch(e){if(g===generation)statusBox.textContent=e.message}
 finally{panel.inert=false}
}
filter.onchange=()=>{statusBox.textContent='';render()};
$('#refresh').onclick=()=>refresh();
settings.onsubmit=e=>{e.preventDefault();refresh({city:filter.value,active:$('#active').checked,limit:+$('#limit').value,cap:+$('#cap').value})};
function logout(){
 generation++;key='';data=null;rows=[];panel.hidden=true;
 $('table').replaceChildren();$('#summary').replaceChildren();statusBox.textContent='Сеанс завершён. Откройте личную закладку ещё раз.';
}
$('#exit').onclick=()=>{logout();location.replace('../')};window.addEventListener('pagehide',logout);
let timer;
function idle(){clearTimeout(timer);timer=setTimeout(logout,15*60000)}
for(const event of ['pointerdown','keydown','scroll'])document.addEventListener(event,idle,true);
$('#export').onclick=()=>{
 try{
 const book=XLSX.utils.book_new();
 function sheet(name,lines){
 const s=XLSX.utils.aoa_to_sheet(lines);
 s['!cols']=lines[0].map((h,i)=>({wch:Math.min(62,Math.max(14,...lines.map(r=>String(r[i]??'').length+3)))}));
 s['!autofilter']={ref:s['!ref']};XLSX.utils.book_append_sheet(book,s,name);
 }
 sheet('Семьи',[data.head,...rows.map(r=>r.slice(0,-1))]);
 const children=[['Номер заявки','Город','Роль','Ребёнок','Возраст','Диагноз / особенности','Развитие','Питание','Родитель','Телефон','Район','Улица и дом','Квартира','Откуда семья']];
 for(const r of rows)JSON.parse(r[18]).forEach((k,i)=>children.push([r[17],r[1],i?'Дополнительный':'Основной',k.name,k.age,k.health,k.dev,k.food,...r.slice(9,15)]));
 sheet('Дети',children);
 XLSX.writeFile(book,'Время чудес 2026 - '+(filter.value||'Все города')+'.xlsx');
 }catch{statusBox.textContent='Ошибка выгрузки. Проверьте столбец S в таблице.'}
};

function openAdmin(){
 const token=location.hash.slice(1);
 if(!/^[a-f0-9-]{72}$/i.test(token)){location.replace('../');return}
 key=token;
 history.replaceState(null,'',location.pathname);
 idle();
 refresh();
}
openAdmin();
