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
 const all=data.rows.filter(r=>!c||r[1]===c.name);
 const term=$('#search').value.toLowerCase().trim();
 rows=all.reverse();
 const visible=rows.filter(r=>!term||[r[3],r[9],r[10],r[12],r[8]].join(' ').toLowerCase().includes(term));
 $('#totals').textContent='Всего заявок: '+data.rows.length+'   •   Детей: '+data.cities.reduce((n,x)=>n+x.children,0)+'   •   Открыто направлений: '+data.cities.filter(x=>x.open).length;
 settings.hidden=!c;
 if(c){
 $('#active').checked=c.active;$('#limit').value=c.limit;$('#cap').value=c.cap;
 }
 $('#counts').textContent=c?(c.open?'Приём открыт':c.active?'Лимит достигнут':'Приём закрыт')+' · Заявок: '+c.count+' · Детей: '+c.children:'Для настройки лимитов выберите город.';
 $('#title').textContent=rows.length?'Семьи · '+rows.length:'Заявок пока нет';
 $('#export').disabled=!rows.length;
 $('table').hidden=!rows.length;
 table($('table'),['Действие',...data.head],visible.map(r=>['',...r.slice(0,-1)]));
 $('#title').textContent='Заявки семей · '+visible.length;
 visible.forEach((r,i)=>{
   const b=document.createElement('button');b.className='link danger';b.textContent='Удалить';
   b.onclick=()=>{if(confirm('Убрать заявку семьи «'+r[9]+'» из списка? Детей: '+r[2]+'. Строка сохранится в архиве.'))refresh('remove',{id:r[17]})};
   $('table').rows[i+1].cells[0].append(b);
 });
 table($('#summary'),['Город','Приём','Заявки / лимит','Дети / лимит'],data.cities.map(x=>[x.name,x.open?'Открыт':x.active?'Лимит достигнут':'Закрыт',x.count+' / '+(x.limit||'∞'),x.children+' / '+(x.cap||'∞')]));
}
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


const device='miracles-2026:'+location.pathname.replace(/index.html$/,'');
let pending=false;
async function refresh(action,params={}){
 if(pending)return;
 if(typeof API==='undefined'||!API){statusBox.textContent='Не подключена таблица. Загрузите config.js из установщика.';return}
 if(!key){statusBox.textContent='На этом устройстве откройте «Установка.html» и нажмите «Открыть админку» один раз.';return}
 pending=true;panel.inert=true;statusBox.textContent='Обновляем список…';
 try{
  if(action)await request(action,{key,...params});
  const view=await request('list',{key});
  data=view;
  const prev=filter.value;
  filter.replaceChildren(new Option('Все города',''),...data.cities.map(c=>new Option(c.name,c.name)));
  filter.value=data.cities.some(c=>c.name===prev)?prev:'';
  filter.disabled=false;
  render();
  statusBox.textContent=action==='remove'?'Заявка перенесена в архив.':action?'Настройки сохранены.':'';
  try{localStorage.setItem(device,key)}catch{statusBox.textContent='Браузер запретил запоминание устройства.'}
 }catch(e){statusBox.textContent=e.message}
 finally{panel.inert=false;pending=false}
}
filter.onchange=()=>{$('#search').value='';render()};
$('#search').oninput=()=>{if(data)render()};
$('#refresh').onclick=()=>refresh();
$('#exit').onclick=()=>{localStorage.removeItem(device);location.reload()};
settings.onsubmit=e=>{e.preventDefault();refresh('save',{city:filter.value,active:$('#active').checked,limit:+$('#limit').value,cap:+$('#cap').value})};
try{key=localStorage.getItem(device)||''}catch{}
window.addEventListener('dragover',e=>e.preventDefault());
window.addEventListener('drop',async e=>{
 e.preventDefault();
 const f=e.dataTransfer.files[0];if(!f||f.size>3000000)return;
 const m=(await f.text()).match(/const deviceToken='([a-f0-9]{64})'/);
 if(m){key=m[1];refresh()}else statusBox.textContent='Перетащите файл установки.';
});
if(window.opener){
 const source=window.opener;
 window.addEventListener('message',e=>{
   if(e.source!==source||e.origin!=='null'||e.data?.type!=='miracles-device'||!/^[a-f0-9]{64}$/.test(e.data.token))return;
   key=e.data.token;window.opener=null;refresh();
 });
 source.postMessage('miracles-ready','*');
 setTimeout(()=>{if(!pending&&!data)refresh()},2000);
}else refresh();
