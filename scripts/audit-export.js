'use strict';
// Offline reference audit; never modifies the historical CSV or Clay.
function parseCSV(input) {
  const s=input.replace(/^\uFEFF/,''); let rows=[],row=[],field='',quoted=false,closed=false;
  function cell(){row.push(field);field='';closed=false}
  function line(){cell();rows.push(row);row=[]}
  for(let i=0;i<s.length;i++){
    const c=s[i];
    if(quoted){if(c==='"'){if(s[i+1]==='"'){field+='"';i++}else{quoted=false;closed=true}}else field+=c}
    else if(c===',')cell();
    else if(c==='\r'||c==='\n'){if(c==='\r'&&s[i+1]==='\n')i++;line()}
    else if(c==='"'&&!field&&!closed)quoted=true;
    else if(closed||c==='"')throw Error('Malformed CSV quoting');
    else field+=c;
  }
  if(quoted)throw Error('Unclosed quote');if(row.length||field||closed)line();
  const header=rows.shift();if(!header||new Set(header).size!==header.length)throw Error('Invalid header');
  return rows.map((r,i)=>{if(r.length!==header.length)throw Error('CSV width mismatch at record '+(i+1));return Object.fromEntries(header.map((h,j)=>[h,r[j]]))});
}
const parts=['ICP Fit Score','Signal Score','Confidence Score','Timing Score'];
const required=['company_name','domain','Total Score','Priority Tier',...parts,'Latest Job Post Date','Confidence Level','Review Status','gtm_intelligence_json'];
const fields=['company_name','domain','icp_fit','icp_fit_reason','recent_signal','signal_evidence','why_now','likely_gtm_problem','primary_persona','confidence','uncertainty_notes'];
function domain(s){return String(s??'').trim().toLowerCase().replace(/^www\./,'').replace(/\.$/,'')}
function validDomain(s){return /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}$/.test(s)&&!/(?:^|\.)(example|invalid|test|localhost)$/.test(s)&&!/(?:^|\.)example\.(com|net|org)$/.test(s)}
function priority(n){return n>=80?'P1':n>=60?'P2':n>=40?'P3':'Review'}
function recency(date,asOf){const t=Date.parse(date);if(!Number.isFinite(t)||t>asOf)return null;const d=(asOf-t)/86400000;return d<=30?10:d<=90?7:d<=180?3:0}
function audit(rows,asOf){
  if(!Number.isFinite(asOf))throw Error('Invalid as-of timestamp');
  const counts=new Map();
  for(const r of rows){const k=domain(r.domain);counts.set(k,(counts.get(k)||0)+1)}
  return rows.map((r,i)=>{
    if(required.some(k=>!Object.hasOwn(r,k)))throw Error('Missing required export column(s)');
    const integrity=[],review=[],key=domain(r.domain);
    if(!validDomain(key)||/synthetic/i.test(r.source??''))integrity.push('synthetic or invalid domain');
    if(counts.get(key)>1)integrity.push('duplicate domain');
    let ai;try{ai=JSON.parse(r.gtm_intelligence_json)}catch{integrity.push('invalid research JSON')}
    if(!ai||Array.isArray(ai)||fields.some(k=>typeof ai[k]!=='string'))integrity.push('research contract mismatch');
    else{
      if(domain(ai.domain)!==key||ai.company_name.trim().toLowerCase()!==r.company_name.trim().toLowerCase())integrity.push('AI/account identity mismatch');
      if(!/https?:\/\/[^\s]+/i.test(ai.signal_evidence))review.push('direct source URL missing from AI signal evidence');
      if(!['high','medium'].includes(ai.confidence.trim().toLowerCase()))review.push('low or unknown confidence');
      if(ai.confidence.trim().toLowerCase()!==r['Confidence Level'].trim().toLowerCase())integrity.push('AI/export confidence mismatch');
      if(!['strong','moderate'].includes(ai.icp_fit.trim().toLowerCase()))review.push('ICP fit requires review');
      if(ai.uncertainty_notes.trim()&&!/^(none|no uncertainty|n\/a|not applicable)\.?$/i.test(ai.uncertainty_notes.trim()))review.push('uncertainty notes require human assessment');
    }
    const allowed=[[0,10,25,40],[0,5,12,22,30],[0,5,12,20],[0,3,7,10]];
    const values=parts.map(k=>/^\d+$/.test(r[k])?Number(r[k]):NaN);
    if(values.some((x,j)=>!allowed[j].includes(x)))integrity.push('invalid score component');
    const total=values.reduce((a,b)=>a+b,0);
    if(!/^\d+$/.test(r['Total Score'])||total!==Number(r['Total Score']))integrity.push('total score mismatch');
    if(Number.isFinite(total)&&priority(total)!==r['Priority Tier'])integrity.push('numeric tier mismatch');
    const timing=recency(r['Latest Job Post Date'],asOf);
    if(timing===null)review.push('matched signal date missing or invalid at audit time');
    else if(timing!==values[3])review.push('recorded timing score differs at audit time');
    if(r['Review Status']!=='Auto-Approved')review.push('not auto-approved in source export');
    if(priority(total)==='Review')review.push('score below action threshold');
    return {record:i+1,company:r.company_name,domain:key,recorded_tier:r['Priority Tier'],integrity,review,reference_disposition:integrity.length||review.length?'Manual Review':'Eligible for human release'};
  });
}
function selfTest(){
 const time=Date.parse('2026-09-01T00:00:00Z');
 const ai={company_name:'Acme',domain:'acme.io',icp_fit:'Strong',icp_fit_reason:'Fit',recent_signal:'Hiring',signal_evidence:'https://acme.io/jobs',why_now:'Hypothesis',likely_gtm_problem:'Hypothesis',primary_persona:'RevOps',confidence:'High',uncertainty_notes:'None'};
 const r={company_name:'Acme',domain:'acme.io','Total Score':'100','Priority Tier':'P1','ICP Fit Score':'40','Signal Score':'30','Confidence Score':'20','Timing Score':'10','Latest Job Post Date':'2026-08-20T00:00:00Z','Confidence Level':'High','Review Status':'Auto-Approved',gtm_intelligence_json:JSON.stringify(ai)};
 const result=c=>audit([{...r,...c}],time)[0], ok='Eligible for human release', rev='Manual Review';
 const tests=[
 [parseCSV('a,b\r\n"x,y","line1\nline2"\r\n')[0].b==='line1\nline2','multiline CSV'],
 [result({}).reference_disposition===ok,'valid record'],
 [result({'Latest Job Post Date':''}).reference_disposition===rev,'missing date'],
 [result({'Latest Job Post Date':'2026-10-01'}).reference_disposition===rev,'future date'],
 [result({'Latest Job Post Date':'2026-01-01'}).reference_disposition===rev,'stale score'],
 [result({'Total Score':'99'}).integrity.includes('total score mismatch'),'bad sum'],
 [result({'Priority Tier':'P2'}).integrity.includes('numeric tier mismatch'),'bad tier'],
 [result({domain:'fake.example'}).reference_disposition===rev,'synthetic'],
 [result({gtm_intelligence_json:'not json'}).reference_disposition===rev,'bad JSON'],
 [result({gtm_intelligence_json:JSON.stringify({...ai,domain:'other.io'})}).reference_disposition===rev,'identity mismatch'],
 [result({gtm_intelligence_json:JSON.stringify({...ai,signal_evidence:'No link'})}).reference_disposition===rev,'missing URL'],
 [result({gtm_intelligence_json:JSON.stringify({...ai,uncertainty_notes:'Conflicting evidence'})}).reference_disposition===rev,'uncertainty'],
 [audit([r,r],time).every(x=>x.reference_disposition===rev),'duplicate'],
 [result({'Review Status':'Manual Review'}).reference_disposition===rev,'source review']];
 for(const [pass,name] of tests)if(!pass)throw Error(name);
 return tests.length;
}
if(typeof module!=='undefined')module.exports={parseCSV,audit,selfTest};
if(typeof require!=='undefined'&&require.main===module){
 if(process.argv.includes('--self-test'))console.log('Passed '+selfTest()+' reference audit tests');
 else{
  const args=process.argv.slice(2);
  if(args.length!==3||args[1]!=='--as-of')throw Error('Usage: node scripts/audit-export.js <csv> --as-of <ISO timestamp>');
  const report=audit(parseCSV(require('node:fs').readFileSync(args[0],'utf8')),Date.parse(args[2]));
  console.log(JSON.stringify({as_of:args[2],records:report},null,2));
  if(report.some(r=>r.integrity.length))process.exitCode=1;
 }
}
