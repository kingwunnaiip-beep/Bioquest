
(function(root){
 const normal=s=>String(s??'').normalize('NFKD').toLowerCase().replace(/[!?;:]/g,'').replace(/\.(?=\s|$)/g,'').replace(/\s+/g,' ').trim();
 const unitAlias=u=>String(u||'').toLowerCase().replace(/μ/g,'µ').replace(/micrometres?|micrometers?/g,'µm').replace(/millimetres?|millimeters?/g,'mm').replace(/centimetres?|centimeters?/g,'cm').replace(/grams?/g,'g').replace(/seconds?/g,'s').replace(/minutes?/g,'min').replace(/\s+/g,'');
 function numeric(s){const raw=String(s??'').trim().replace(/,/g,'');const m=raw.match(/^([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*(%|[a-zA-Zµμ°]+(?:\/[a-zA-Zµμ°]+)?)?$/);if(!m)return null;const value=Number(m[1]);return Number.isFinite(value)?{value,unit:unitAlias(m[2]||'')}:null;}
 function fillEqual(expected,actual,q){const e=numeric(expected),a=numeric(actual);if(e&&a){const allowed=Array.isArray(q.numericUnits)?q.numericUnits.map(unitAlias):null;if(allowed&&!allowed.includes(a.unit))return false;if(!allowed&&!e.unit&&a.unit)return false;if(e.unit&&a.unit&&e.unit!==a.unit)return false;const tol=Number.isFinite(Number(q.numericTolerance))?Math.abs(Number(q.numericTolerance)):Math.max(1e-9,Math.abs(e.value)*1e-6);return Math.abs(e.value-a.value)<=tol;}return normal(expected)===normal(actual);}
 function grade(q,a){
  if(q.type==='mcq')return a===q.answer;
  if(q.type==='fill')return q.answer.some(v=>fillEqual(v,a,q));
  if(q.type==='multi')return Array.isArray(a)&&a.length===q.answer.length&&q.answer.every(v=>a.includes(v));
  if(q.type==='matrix')return q.rows.every((r,i)=>a?.[i]===r[1]);
  if((q.type==='match'||q.type==='label'))return q.pairs.every((p,i)=>a?.[i]===p[1]);
   if(q.type==='drag')return q.statements.every((statement,i)=>a?.[i]===statement[1]);
  if(q.type==='order')return q.answer.every((v,i)=>a?.[i]===v);
  if(q.type==='key')return a===q.answer;
  return false;
 }
 function result(progress,q,correct,hint=false,now=Date.now()){
  const old=progress[q.id]||{attempts:0,stage:0,everCorrect:false,lastCredit:0};
  const fresh=!old.everCorrect, due=!!old.due&&old.due<=now, repairing=old.lastCorrect===false;
  const newDay=now-(old.lastCredit||0)>=86400000;
  let xp=0;
  if(correct){if(fresh)xp=old.attempts?15:(hint?15:25);else if(due&&newDay)xp=10;}
  const advances=correct&&(fresh||(due&&newDay));
  const stage=correct?(advances?Math.min(3,(old.stage||0)+1):(old.stage||0)):0;
  let nextDue;
  if(!correct)nextDue=now+600000;
  else if(advances)nextDue=now+[0,1,3,7][stage]*86400000;
  else if(repairing||due)nextDue=now+86400000;
  else nextDue=old.due||now+86400000;
  const next={...old,attempts:(old.attempts||0)+1,last:now,lastCorrect:correct,everCorrect:old.everCorrect||correct,stage,due:nextDue,lastCredit:xp?now:(old.lastCredit||0)};
  return {entry:next,xp};
 }
 function ready(q,a,revealed=false){
  if(q.type==='mcq')return Number.isInteger(a);
  if(q.type==='fill'||q.type==='key')return !!String(a||'').trim();
  if(q.type==='multi')return Array.isArray(a)&&a.length>0;
  if(q.type==='matrix')return q.rows.every((_,i)=>typeof a?.[i]==='boolean');
  if((q.type==='match'||q.type==='label'))return q.pairs.every((_,i)=>!!a?.[i]);
   if(q.type==='drag')return q.statements.every((_,i)=>!!a?.[i]);
  if(q.type==='order')return a?.length===q.items.length;
  if(q.type==='written')return revealed||String(a||'').trim().length>=15;
  return false;
 }
 const api={normal,numeric,fillEqual,grade,result,ready};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 root.BioEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);

