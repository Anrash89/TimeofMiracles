const $=s=>document.querySelector(s);
async function request(action,params={}){
 if(!API)throw Error('Приём пока не настроен. Обратитесь к организатору.');
 let result;
 try{
 const r=await fetch(API,{method:'POST',credentials:'omit',cache:'no-store',body:JSON.stringify({action,...params}),signal:AbortSignal.timeout(60000)});
 result=await r.json();
 }catch{throw Error('Нет ответа сервера. Проверьте соединение и повторите попытку.')}
 if(!result.ok)throw Error(result.error||'Ошибка сервера.');
 return result;
}
