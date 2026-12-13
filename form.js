const form=$('form'),city=form.elements.city,next=$('[type=submit]'),msg=$('.msg'),box=$('#kids'),back=$('#back');
let step=0,cities=[],busy=false,id=crypto.randomUUID();
const selected=()=>cities.find(c=>c.name===city.value);
function availability(){
 const c=selected();
 $('#availability').textContent=!c?'':!c.open?'Приём в этом городе завершён.':c.left===null?'Приём открыт':'Приём открыт. Свободных мест для детей: '+c.left;
 next.disabled=!c?.open;
 msg.textContent='';
}
async function loadCities(){
 next.disabled=true;msg.textContent='';
 try{
 cities=(await request('cities')).cities;
 city.replaceChildren(new Option('Выберите город',''),...cities.map(c=>new Option(c.name+(c.open?'':' · приём закрыт'),c.name)));
 city.disabled=false;city.onchange=availability;availability();
 }catch(e){msg.textContent=e.message;next.textContent='Повторить';next.disabled=false}
}
function numberKids(){
 [...box.children].forEach((el,i)=>el.querySelector('b').textContent=i?'Ребёнок '+(i+1):'Основной ребёнок');
 $('#total').textContent='Всего детей в заявке: '+box.childElementCount;
}
function add(){
 const kid=$('template').content.firstElementChild.cloneNode(true), first=!box.childElementCount;
 kid.querySelector('button').hidden=first;
 kid.querySelector('button').onclick=()=>{kid.remove();numberKids()};
 kid.querySelector('textarea').required=first;
 if(!first)kid.querySelector('span').textContent='Особенности здоровья (если есть)';
 box.append(kid);numberKids();
 if(!first)kid.querySelector('input').focus();
}
function show(n){
 step=n;msg.textContent='';
 form.querySelectorAll('section').forEach((el,i)=>el.hidden=i!==n);
 document.querySelectorAll('nav span').forEach((el,i)=>el.classList.toggle('on',i<=n));
 next.textContent=n===2?'Отправить заявку':'Продолжить →';back.hidden=!n;
 $('#recap').textContent=city.value+' · Детей: '+box.childElementCount;
 if(!n)availability();
 $('.card').scrollIntoView({block:'start'});
}
form.oninput=e=>{e.target.setCustomValidity('');msg.textContent=''};
$('#add').onclick=()=>{if(box.childElementCount>=Math.min(30,selected().left??30)){msg.textContent='Достигнут лимит. Если детей больше, свяжитесь с организатором.';return}add()};
back.onclick=()=>show(step-1);
form.onsubmit=async e=>{
 e.preventDefault();if(busy)return;
 if(city.disabled){next.textContent='Продолжить →';return loadCities()}
 if(!step&&!selected()?.open)return;
 const names=new Set();
 for(const input of form.querySelectorAll('section:not([hidden]) :is(input,textarea,select)')){
 input.setCustomValidity('');
 if(input.required&&!input.value.trim())input.setCustomValidity('Заполните поле.');
 if(input.name==='phone'&&!/^[78]?\d{10}$/.test(input.value.replace(/\D/g,'')))input.setCustomValidity('Проверьте номер телефона.');
 if(input.name==='name'){
 const k=input.value.toLowerCase().replace(/ё/g,'е').replace(/[^а-яa-z0-9]/g,'');
 if(k.length<2||names.has(k))input.setCustomValidity('Укажите полное имя. Проверьте, не добавлен ли ребёнок дважды.');
 names.add(k);
 }
 if(!input.checkValidity()){if(input.closest('details'))input.closest('details').open=true;input.reportValidity();return}
 }
 if(step===1&&selected().left!==null&&box.childElementCount>selected().left){msg.textContent='На всю семью не хватает мест. Свяжитесь с организатором.';return}
 if(step<2)return show(step+1);
 const fields=el=>Object.fromEntries([...el.querySelectorAll('input,textarea')].map(i=>[i.name,i.value]));
 const payload={...fields(form.querySelectorAll('section')[2]),consent:form.elements.consent.checked,id,city:city.value,kids:[...box.children].map(fields)};
 busy=true;form.inert=true;next.disabled=true;next.textContent='Отправляем…';msg.textContent='';
 try{
 const answer=await request('submit',payload);
 if(answer.id!==id)throw Error('Нет подтверждения записи. Повторите отправку.');
 form.reset();box.replaceChildren();form.hidden=$('nav').hidden=true;
 $('#success').hidden=false;$('#receipt').textContent='Номер заявки: '+id.slice(0,8).toUpperCase();
 }catch(e){msg.textContent=e.message}
 finally{busy=false;form.inert=false;next.disabled=false;next.textContent='Отправить заявку'}
};
add();loadCities();
