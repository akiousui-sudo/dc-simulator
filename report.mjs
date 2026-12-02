import {renderReportPdf} from './pdf-export.mjs?v=20261202-ios-pdf';
import {activeContributions,simulate,plans,contributionTypes,modelVersion} from './engine.mjs?v=20260919-type-labels';
import {benefitImpacts} from './benefits.mjs';
import {rateNotice} from './rate-info.mjs?v=20260918-rates';

const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const amount=n=>Number.isFinite(n)?Math.round(n).toLocaleString('ja-JP'):'—';
const yen=n=>`${amount(n)}円`;
const daily=n=>`${n.toLocaleString('ja-JP',{maximumFractionDigits:2})}円`;
const row=(label,b,a,kind='')=>`<tr class="${kind}"><th scope="row">${label}</th><td>${yen(b)}</td><td>${yen(a)}</td></tr>`;

export function buildReport(input,{date=new Date()}={}){
 const x=activeContributions(input),r=simulate(x);
 if(r.errors.length)throw new Error(r.errors.join(' '));
 const selective=['b','ab'].includes(x.type),matching=x.type==='am',hasPersonal=x.type!=='a';
 const after=matching?'マッチング拠出あり':selective?'選択制拠出あり':'会社拠出のみ';
 const name=contributionTypes[x.type];
 const stamp=date.toLocaleDateString('ja-JP');
 const before=r.before,a=r.after,personal=x.personal+x.matching;
 const insurance=x.health==='kyouka'?`協会けんぽ ${x.prefecture}`:`組合健保等（健保${x.healthEmployeeRate}％・介護${x.careEmployeeRate}％・支援金${x.supportEmployeeRate}％／本人負担率）`;
 const employment={general:'一般',special:'農林水産・清酒製造・建設',none:'対象外'}[x.employment];
 const headline=r.savings>=0?'税金・社会保険料の負担軽減':'税金・社会保険料の負担増';
 const sourceLinks=[['厚生労働省・DC制度','https://www.mhlw.go.jp/stf/nenkin_shikumi_015.html'],['国税庁・所得税','https://www.nta.go.jp/publication/pamph/koho/kurashi/html/02_1.htm'],['協会けんぽ・料率','https://www.kyoukaikenpo.or.jp/about/business/insurance_rate/rate_prefectures/r08/'],['日本年金機構・報酬比例部分','https://www.nenkin.go.jp/service/yougo/hagyo/hoshuhirei.html'],['厚生労働省・令和6年簡易生命表','https://www.mhlw.go.jp/toukei/saikin/hw/life/life24/dl/life24-02.pdf'],['厚生労働省・給付上限','https://www.mhlw.go.jp/content/001728499.pdf']];
 const header=(n,title)=>`<header><div><p class="overline">企業型DC・個人シミュレーションアプリ</p><h1>${title}</h1></div><div class="doc-meta">試用版・概算<br>作成日 ${escape(stamp)}<br>${n} / 2</div></header>`;
 const footer=n=>`<footer><span>${escape(plans[x.plan].name)} ／ ${escape(name)}　・　計算モデル ${modelVersion}</span><span>${n} / 2</span></footer>`;
 const payroll=[
  row('課税月給',x.salary,x.salary-x.personal),
  row('賞与（月平均）',(x.bonus1+x.bonus2)/12,(x.bonus1+x.bonus2)/12),
  row('非課税通勤手当',x.commute,x.commute),
  row('支給額合計',before.salary/12+x.commute,a.salary/12+x.commute,'subtotal'),
  ...[['健康保険料','health'],['介護保険料','care'],['子ども・子育て支援金','support'],['厚生年金保険料','pension'],['雇用保険料','employment']].map(([label,key])=>row(label,before.social.annual[key]/12,a.social.annual[key]/12)),
  row('所得税等（年末調整等反映後）',before.incomeTax/12,a.incomeTax/12),
  row('住民税所得割（翌年度・控除前）',before.residentTax/12,a.residentTax/12),
  ...(matching?[row('本人マッチング掛金',0,x.matching)]:[]),
  row('控除額合計',(before.social.total+before.incomeTax+before.residentTax)/12,(a.social.total+a.incomeTax+a.residentTax)/12+x.matching,'subtotal'),
  row('手取り額（月平均）',before.net/12,a.net/12,'takehome')
 ].join('');
 const impacts=benefitImpacts(x,before,a);
 const benefitRows=impacts.map(v=>`<tr><th scope="row">${v.title}</th>${v.unavailable?`<td colspan="3" class="unavailable">${escape(v.unavailable)}</td>`:`<td class="daily-cell">${v.daily.map(d=>`${v.daily.length>1?`<small>${escape(d.label.replace('・1日換算',''))}</small>`:''}<strong>${daily(d.loss)}／日</strong>`).join('<br>')}</td><td>${escape(v.period)}</td><td>${yen(v.loss)}</td>`}</tr>`).join('');
 return `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>企業型DC・個人シミュレーションアプリ_${date.getFullYear()}${String(date.getMonth()+1).padStart(2,'0')}${String(date.getDate()).padStart(2,'0')}</title><style>${reportCss}</style></head><body>
<nav class="print-toolbar" aria-label="PDF出力"><div class="print-guide"><strong>A4・縦・2ページ</strong><p>上部の「PDFを保存・共有」から、作成したPDFを端末に保存したり、メールで送ったりできます。「PDFを保存」はダウンロード用、「PDFを開く」はPDFの表示用です。パソコンでは「PCで印刷」も使えます。</p><details><summary>iPhone・iPad：PDF保存・メール送信・印刷の手順</summary><ol><li>「PDFの準備ができました」と表示されたら、上部の「PDFを保存・共有」を押します。</li><li>保存する場合は共有メニューから「“ファイル”に保存」を、印刷する場合は「プリント」を選びます。見えない項目は、メニューを上にスワイプして探してください。</li><li>メールで送る場合は「メール」等を選び、PDFの添付を確認して宛先を指定します。</li></ol><p>表示される項目はiOS・ブラウザー・設定済みアプリによって異なります。共有ボタンが表示されない場合は「PDFを保存」または「PDFを開く」をお試しください。印刷は、開いたPDFの共有メニューから行うこともできます。</p><p>iOS 27のホーム画面アプリでブラウザーの印刷機能が反応しない問題に対応し、PDFを端末内で直接作成します。入力内容をPDF変換サーバーへ送信することはありません。</p><p><a href="https://support.apple.com/ja-jp/guide/iphone/ipha9ed5131c/ios" target="_blank" rel="noopener noreferrer">Apple：PDFの保存</a> ／ <a href="https://support.apple.com/ja-jp/guide/iphone/iph8bc74cdbb/ios" target="_blank" rel="noopener noreferrer">Apple：PDFの共有</a></p></details><p>このレポートは開いた時点の入力内容です。戻るには上部の「シミュレーションに戻る」を押してください。OSの共有・印刷画面は、先に「キャンセル」等で閉じてください。</p></div></nav>
<main>
<section class="sheet" aria-label="1ページ目 メリット">
${header(1,'給与と積立の変化')}
${rateNotice({health:x.health,date,compact:true})}
<div class="conditions"><strong>${escape(plans[x.plan].name)} ／ ${escape(name)}</strong><span>${x.age}歳 → ${x.endAge}歳・${r.months}か月</span><p>課税月給 ${yen(x.salary)} ／ 通勤 ${yen(x.commute)} ／ 賞与 年${yen(x.bonus1+x.bonus2)}<br>${escape(insurance)} ／ 雇用保険：${escape(employment)}<br>その他の所得控除：所得税 ${yen(x.incomeDeduction)}・住民税 ${yen(x.residentDeduction)}／年　DB等 ${yen(x.db)}／月</p></div>
<div class="hero"><div class="hero-metric"><span>${headline}／年</span><strong>${yen(Math.abs(r.savings))}</strong><small>月平均 ${yen(Math.abs(r.savings)/12)}</small></div><div class="hero-metric hero-total"><span>拠出満了までの軽減総額</span><strong>${yen(Math.abs(r.totalSavings))}</strong><small>${x.age}歳から${x.endAge}歳・${r.months/12}年間の単純累計</small></div><div class="hero-details"><p>年間内訳</p><p>所得税等 <b>${yen(r.tax)}</b></p><p>住民税所得割 <b>${yen(r.resident)}</b></p><p>社会保険料 <b>${yen(r.social)}</b></p></div></div>
<h2>給与明細イメージ <small>年額÷12の月平均・円</small></h2>
<p class="caption">本人拠出の有無を比較。${x.type==='a'?'Aタイプは本人拠出がないため、両列は同額です。':'会社拠出は両列に同額あり、給与の支給額には含めません。'}</p>
<table class="payroll"><thead><tr><th>項目</th><th>本人拠出なし</th><th>${after}</th></tr></thead><tbody>${payroll}</tbody></table>
<p class="caption">所得税は年末調整等の後、住民税は翌年度分の軽減を反映した比較です。軽減総額は現在の給与・税率・保険料率と年間軽減額が拠出満了まで変わらない前提です。実際の毎月の給与明細ではありません。賞与・賞与の保険料も12か月に均しており、端数処理で内訳と合計が一致しない場合があります。</p>
<div class="fund-box"><div><h2>DCへの積立</h2><p class="fund-total">${yen(r.monthlyContribution)}<small>／月</small></p><p class="caption">会社 ${yen(x.company)}<br>＋ 本人 ${yen(personal)}</p></div><div><h2>手取りの減少額</h2><p class="fund-total">${yen(matching?x.matching:r.netReduction/12)}<small>／月</small></p><p class="caption">${matching?`本人マッチング掛金による減少<br>（税軽減反映後の月平均：${yen(r.netReduction/12)}）`:'税・社会保険料の軽減反映後の月平均'}<br>本人掛金 ${yen(personal)} − 負担軽減 ${yen(r.savings/12)}</p></div><div class="fund-capital"><h2>積立元本の合計</h2><p class="fund-total">${yen(r.capital)}</p><p class="caption">${x.endAge}歳まで・${r.months}か月<br>会社＋本人／運用益を含まない</p></div></div>
<p class="note">${matching?'マッチング掛金は給与額を減らさず全額が所得控除です。掛金全額が還付されるものではありません。毎月の源泉徴収に反映される場合もあり、年末の還付額とは異なります。':selective?'本人の選択制拠出は給与からDCへ振り分けます。会社が別途負担する掛金は給与から差し引きません。':'会社が給与とは別に掛金を負担します。本人の手取り・税・社会保険料は今回の会社拠出では変わりません。'}${x.plan==='forche'?' forcheの別途会社負担費用473円／月は積立に含めません。':''} 運用益・受取時の税は未計算です。</p>
${footer(1)}</section>
<section class="sheet risks" aria-label="2ページ目 デメリットと留意点">
${header(2,'年金・給付への影響と留意点')}
${rateNotice({health:x.health,date,compact:true})}
<div class="risk-intro">${selective?'選択制DCで給与が下がると、将来の年金や一部の手当金・給付金が減る可能性があります。':'この拠出タイプでは給与や標準報酬月額を減らさないため、今回の拠出による年金・各種給付の減額はありません。'}</div>
<h2>将来の老齢厚生年金</h2>
<div class="pension-box"><div><span>年額の減少目安</span><strong>${yen(r.pensionAnnualLoss)}<small>／年</small></strong></div><div><span>月額の減少目安</span><strong>${yen(r.pensionMonthlyLoss)}<small>／月</small></strong></div></div>
<div class="pension-lifetime"><span>65歳から平均余命までの累計減少額（参考）</span><p>男性の場合 <b>${yen(r.pensionLifetimeLossMale)}</b></p><p>女性の場合 <b>${yen(r.pensionLifetimeLossFemale)}</b></p></div>
<p class="caption">${x.age}歳から${x.endAge}歳まで（${x.endAge-x.age}年間・${r.months}か月）、同じ条件で拠出する前提。累計減少額は厚生労働省「令和6年簡易生命表」の65歳時平均余命（男性19.47年・女性24.38年）を使い、年額の減少目安が同額で続くとした単純累計です。受給開始年齢・改定率・在職老齢年金・死亡年齢は未反映です。</p>
<h2>他の手当金・給付金への影響</h2>
<table class="benefit-table"><thead><tr><th>制度</th><th>1日換算の減額目安</th><th>参考の対象期間</th><th>期間全体の減額</th></tr></thead><tbody>${benefitRows}</tbody></table>
<p class="caption">受給要件を満たす場合の比較例です。日額は小数第2位まで表示し、日額×日数と期間合計は端数処理で一致しない場合があります。異なる給付を合算したり、1ページ目の年間軽減額と一括で相殺したりしないでください。</p>
<h2>給付金の計算条件</h2>
<ul class="compact-notes">${impacts.map(v=>`<li><b>${v.title}：</b>${escape(v.note)}</li>`).join('')}</ul>
<div class="two-notes"><div><h2>知っておきたい制約</h2><ul><li>DC資産は原則60歳まで引き出せません。</li><li>${matching?'本人掛金を手取りから負担します。マッチング拠出中はiDeCoと併用できません。所得・税額が少ないと税軽減は小さくなります。':selective?'給与減額は労災の休業（補償）等給付、育児時短就業給付や高年齢雇用継続給付にも影響する場合があります（金額未試算）。':'本人負担はありませんが、受給条件・加入資格は勤務先規約によります。'}</li><li>選択可能な掛金・加入資格は勤務先規約等を確認してください。受取時の課税は未試算です。</li></ul></div><div><h2>概算の前提</h2><ul><li>2026年12月改正後の枠・規約変更反映を前提。2026年度の確認済み保険料率と年齢を固定し、所得税2026年分・住民税2027年度分を平年換算。</li><li>住民税は所得割・税額控除前。非課税判定、均等割・森林環境税、自治体の超過課税は未反映。</li><li>社会保険は標準報酬改定後。軽減開始の時期は再現せず、住民税軽減は原則翌年6月以降です。</li></ul></div></div>
<p class="note">出産・傷病は直前12か月の標準報酬一定、雇用給付は直前6か月の賃金一定・賞与なしの前提。加入12か月未満、休業中の給与・就業日数、健保の付加給付などは未反映。雇用給付上限は2026年8月改定額を固定。年金は報酬差×5.481/1,000×月数、将来の標準報酬上限改定を反映。再評価・物価調整等は未反映です。</p>
<p class="sources"><b>参照：</b>${sourceLinks.map(([label,url])=>`<a href="${url}">${label}</a>`).join(' ／ ')}。プランは提供資料2026年9月版。詳細・各給付の出典は <a href="https://fp-bits.com/dc-simulator/#assumptions">公開アプリの計算前提・出典</a> を参照。</p>
${footer(2)}</section></main></body></html>`;
}

export function openReport(input){
 const html=buildReport(input);
 document.getElementById('report-preview')?.close();
 if(!document.getElementById('report-preview-style')){
  const style=document.createElement('style');style.id='report-preview-style';style.textContent=previewCss;document.head.append(style);
 }
 const focusBefore=document.activeElement,scrollBefore={left:window.scrollX,top:window.scrollY},overflowBefore=document.body.style.overflow;
 const dialog=document.createElement('dialog');dialog.id='report-preview';dialog.className='report-preview';dialog.setAttribute('aria-label','印刷レポートのプレビュー');
 const bar=document.createElement('div');bar.className='report-preview-bar';
 const close=document.createElement('button');close.type='button';close.id='close-report-preview';close.textContent='← シミュレーションに戻る';close.autofocus=true;
 const button=(id,text)=>{const b=document.createElement('button');b.type='button';b.id=id;b.textContent=text;b.disabled=true;return b;};
 const share=button('share-report-pdf','PDFを保存・共有');
 const download=button('download-report-pdf','PDFを保存');
 const open=document.createElement('a');open.id='open-report-pdf';open.textContent='PDFを開く';open.target='_blank';open.rel='noopener noreferrer';open.hidden=true;
 const print=button('print-report','PCで印刷');
 const appleMobile=/iPhone|iPad|iPod/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
 print.hidden=appleMobile;
 const retry=button('retry-report-pdf','PDF作成を再試行');retry.hidden=true;
 const status=document.createElement('p');status.id='report-pdf-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');status.textContent='レポートを読み込んでいます…';
 bar.append(close,share,download,open,print,retry,status);
 const frame=document.createElement('iframe');frame.id='report-preview-frame';frame.title='A4レポートプレビュー';frame.srcdoc=html;
 dialog.append(bar,frame);document.body.append(dialog);
 let pdfFile=null,pdfUrl=null,closed=false,generating=false;
 const message=text=>{if(!closed)status.textContent=text;};
 const disposeUrl=()=>{if(pdfUrl){URL.revokeObjectURL(pdfUrl);pdfUrl=null;}};
 const fileSharingSupported=()=>{try{return typeof navigator.share==='function'&&typeof navigator.canShare==='function'&&navigator.canShare({files:[pdfFile]});}catch{return false;}};
 async function prepare(){
  if(generating||closed)return;
  generating=true;pdfFile=null;disposeUrl();share.disabled=true;download.disabled=true;open.hidden=true;retry.hidden=true;
  try{
   const file=await renderReportPdf(frame.contentDocument,{onProgress:message,isActive:()=>!closed});
   if(closed)return;
   pdfFile=file;pdfUrl=URL.createObjectURL(file);open.href=pdfUrl;open.hidden=false;
   share.hidden=!fileSharingSupported();share.disabled=false;download.disabled=false;
   message(share.hidden?'PDFの準備ができました。「PDFを保存」または「PDFを開く」を選んでください。':'PDFの準備ができました。「PDFを保存・共有」で保存・メール送信・印刷を選べます。');
  }catch(error){if(!closed){message(error.message+' 「PDF作成を再試行」を押してください。');retry.hidden=false;retry.disabled=false;}}
  finally{generating=false;}
 }
 share.addEventListener('click',async()=>{
  if(!pdfFile||closed)return;
  share.disabled=true;
  try{
   // The ready File is passed directly from this click, preserving user activation.
   await navigator.share({files:[pdfFile],title:'企業型DC・個人シミュレーションアプリのレポート'});
   message('共有画面を閉じました。必要に応じて、もう一度保存・共有できます。');
  }catch(error){message(error.name==='AbortError'?'共有をキャンセルしました。必要に応じて、もう一度お試しください。':'共有画面を開けませんでした。「PDFを保存」または「PDFを開く」をお試しください。');}
  finally{if(!closed)share.disabled=false;}
 });
 download.addEventListener('click',()=>{
  if(!pdfFile||!pdfUrl)return;
  const a=document.createElement('a');a.href=pdfUrl;a.download=pdfFile.name;document.body.append(a);a.click();a.remove();
  message('PDFの保存を開きました。画面の案内に従って保存してください。iPhoneでは「PDFを保存・共有」から「“ファイル”に保存」も選べます。');
 });
 print.addEventListener('click',()=>{frame.contentWindow.focus();frame.contentWindow.print();});
 retry.addEventListener('click',prepare);
 close.addEventListener('click',()=>dialog.close());
 // Escape also closes when keyboard focus is inside the report frame.
 frame.addEventListener('load',()=>{
  if(closed)return;
  print.disabled=false;
  frame.contentDocument?.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();dialog.close();}});
  prepare();
 },{once:true});
 dialog.addEventListener('close',()=>{
  closed=true;
  // An opened/downloaded PDF may still be loading when the preview closes.
  if(pdfUrl){const url=pdfUrl;setTimeout(()=>URL.revokeObjectURL(url),60000);pdfUrl=null;}
  dialog.remove();document.body.style.overflow=overflowBefore;
  if(focusBefore?.isConnected)focusBefore.focus({preventScroll:true});
  window.scrollTo(scrollBefore);
 },{once:true});
 try{dialog.showModal();document.body.style.overflow='hidden';}
 catch(error){dialog.remove();throw error;}
}

const previewCss=`
.report-preview{position:fixed;inset:0;margin:0;padding:0;border:0;max-width:none;max-height:none;width:100%;height:100%;height:100dvh;background:#e9edf1;color:#21384b;overflow:hidden;overscroll-behavior:contain;box-sizing:border-box}
.report-preview[open]{display:flex;flex-direction:column}.report-preview::backdrop{background:#172e4370}
.report-preview-bar{flex:none;display:flex;align-items:center;flex-wrap:wrap;gap:8px 16px;padding:12px 16px;padding-top:max(12px,env(safe-area-inset-top));padding-left:max(16px,env(safe-area-inset-left));padding-right:max(16px,env(safe-area-inset-right));background:#fff;border-bottom:1px solid #c9d6df;font:14px/1.6 -apple-system,BlinkMacSystemFont,'Segoe UI','Yu Gothic',sans-serif}
.report-preview-bar button{min-height:44px;border:1px solid #126f78;border-radius:7px;padding:9px 14px;background:#126f78;color:#fff;font:inherit;font-weight:600;cursor:pointer}.report-preview-bar button:focus-visible{outline:3px solid #2563bb;outline-offset:3px}.report-preview-bar span{font-size:12px;color:#536777}
.report-preview-bar button:disabled{opacity:.55;cursor:wait}.report-preview-bar a{display:inline-block;min-height:44px;box-sizing:border-box;padding:9px 14px;border:1px solid #126f78;border-radius:7px;color:#126f78;text-decoration:none;font:inherit}.report-preview-bar p{width:100%;margin:0;color:#536777;font-size:12px;line-height:1.7}.report-preview-bar #close-report-preview{background:#fff;color:#126f78}
.report-preview iframe{display:block;border:0;width:100%;flex:1;min-height:0;background:#e9edf1;padding-bottom:env(safe-area-inset-bottom)}
.report-preview-bar [hidden]{display:none}
@media print{body:has(.report-preview[open])>.report-preview{display:none}}
`;

const reportCss=`
.print-guide{min-width:0;line-height:1.8}.print-guide p{margin:6px 0 0}.print-guide details{margin-top:8px}.print-guide summary{cursor:pointer;color:#126f78;font-weight:600;line-height:1.8}.print-guide ol{padding-left:22px;margin:8px 0}.print-guide li{margin:8px 0}.print-guide a{color:#225eaa}
.rate-notice-print{border-left:3px solid #476879;background:#f2f6f9;padding:1.5mm 3mm;font-size:8pt;line-height:1.5}.rate-notice-print p{margin:0}.rate-notice-print strong{color:#173e60}.rate-caveat{font-size:7pt;color:#506372}.rate-status{color:#89511f;font-weight:700}.rate-expired{border-color:#89511f}
@page{size:A4 portrait;margin:10mm}
*{box-sizing:border-box}body{margin:0;background:#e9edf1;color:#21384b;font-family:"Yu Gothic","Meiryo",sans-serif;font-size:9pt;line-height:1.5}main{margin:auto;width:190mm}.sheet{background:white;width:190mm;min-height:276mm;padding:0;position:relative;margin:8mm auto;display:flex;flex-direction:column;gap:1.1mm}header{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #173e60;padding-bottom:2mm}.overline{margin:0 0 1mm;font-size:8pt;letter-spacing:.07em;color:#476879}h1{font-size:20pt;margin:0;line-height:1.3}h2{font-size:11pt;margin:1mm 0 0;color:#173e60}h2 small{font-size:8pt;font-weight:400;margin-left:2mm}.doc-meta{text-align:right;font-size:8pt;line-height:1.6}.conditions{background:#f2f6f9;padding:2mm 4mm;border:1px solid #dbe3ea;font-size:8pt}.conditions>span{float:right}.conditions p{margin:1mm 0 0;line-height:1.6}.hero{background:#173e60;color:white;display:grid;grid-template-columns:1fr 1fr;padding:3mm 5mm;gap:6mm}.hero span{font-size:10pt}.hero strong{font-size:25pt;display:block;line-height:1.4}.hero small{font-size:8pt}.hero-details{border-left:1px solid #7490a7;padding-left:5mm;align-self:center}.hero-details p{margin:1mm 0;display:flex;justify-content:space-between;font-size:9pt}.caption{font-size:7.5pt;color:#506372;line-height:1.6;margin:0}table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:8.5pt;font-variant-numeric:tabular-nums}th,td{padding:1.1mm 2.5mm;border-bottom:1px solid #d9e1e8;text-align:right;vertical-align:middle;overflow-wrap:anywhere}th:first-child{text-align:left}thead th{background:#edf3f8;font-size:8pt;color:#385265}tbody th{font-weight:400}.payroll th:first-child{width:48%}.payroll td{white-space:nowrap}.subtotal{background:#f4f6f8;font-weight:600}.takehome{background:#e7f1f8;font-weight:700;font-size:11pt}.takehome th{font-weight:700}.fund-box{border:1px solid #b7cbdc;padding:2mm 4mm;display:grid;grid-template-columns:1fr 1fr;gap:5mm}.fund-total{font-size:20pt;font-weight:700;color:#173e60;margin:1mm 0}.fund-total small{font-size:9pt;font-weight:400}.note{font-size:7.5pt;line-height:1.65;margin:0;color:#506372}.risks{gap:.5mm}.risk-intro{border-left:3px solid #aa682e;background:#fcf5ed;padding:2mm 4mm;font-size:10pt}.pension-box{display:grid;grid-template-columns:1fr 1fr;border:1px solid #ddc3a8;padding:2mm 4mm;gap:5mm}.pension-box span{display:block;font-size:8.5pt}.pension-box strong{display:block;font-size:20pt;color:#89511f}.pension-box small{font-size:9pt;font-weight:400}.benefit-table th:first-child{width:25%}.benefit-table th:nth-child(2){width:29%}.benefit-table th:nth-child(3){width:24%}.benefit-table td{padding:1.1mm 2mm;font-size:8pt}.benefit-table .daily-cell strong{font-size:10pt;color:#89511f;white-space:nowrap}.daily-cell small{font-size:7pt;display:block}.benefit-table .unavailable{text-align:left}.compact-notes{margin:0;padding-left:4mm;font-size:7.3pt;line-height:1.55}.compact-notes li{margin:.4mm 0}.two-notes{display:grid;grid-template-columns:1fr 1fr;gap:5mm;border-top:1px solid #d9e1e8;padding-top:2mm}.two-notes h2{font-size:10pt}.two-notes ul{padding-left:4mm;margin:1mm 0;font-size:7.5pt;line-height:1.6}.two-notes li{margin:.4mm 0}.sources{font-size:7pt;color:#506372;margin:0;line-height:1.5}.sources a{color:inherit;text-decoration:underline}footer{margin-top:auto;display:flex;justify-content:space-between;border-top:1px solid #c9d6df;padding-top:2mm;font-size:7pt;color:#506372;gap:3mm}.print-toolbar{max-width:190mm;margin:6mm auto;padding:4mm;background:white;display:flex;gap:4mm;align-items:center;font-size:12px}.print-toolbar button{padding:12px;white-space:nowrap;background:#173e60;color:white;border:0;border-radius:6px;font:inherit;cursor:pointer}button:focus-visible{outline:3px solid #2563bb;outline-offset:3px}@media screen{.sheet{box-shadow:0 3px 20px #172e4320;padding:8mm;width:206mm;min-height:292mm}main{width:206mm}.print-toolbar{max-width:206mm}}@media(max-width:780px){.print-toolbar{margin:12px;padding:12px;display:block}.print-toolbar button{margin-bottom:8px}main{max-width:100%;overflow-x:auto}.sheet{margin:12px 0}}@media print{body{background:white;-webkit-print-color-adjust:exact;print-color-adjust:exact}.print-toolbar{display:none}main{width:auto}.sheet{margin:0;break-after:page;page-break-after:always;min-height:276mm}.sheet:last-child{break-after:auto;page-break-after:auto}tr{break-inside:avoid}}
/* Equal emphasis for monthly amounts and the contribution principal. */
.fund-box{grid-template-columns:repeat(3,minmax(0,1fr));gap:3mm;padding:2mm 3mm}.fund-box h2{font-size:10pt}.fund-total{font-size:20pt;white-space:nowrap}.fund-capital{border-left:1px solid #9fcbd0;padding-left:3mm}.fund-capital .fund-total{color:#126f78;font-weight:800}
/* Color and total-value hierarchy for the A4 report. */
.rate-notice-print{border-left-color:#148b91;background:linear-gradient(90deg,#eaf8fa,#f2f6fb)}
header{border-bottom-color:#148b91}.overline{color:#167985}h1{color:#173e60}.conditions{background:linear-gradient(90deg,#edf7fb,#f4f7fb);border-color:#cfe0e8}
.hero{background:linear-gradient(135deg,#173e60,#126f78);grid-template-columns:1fr 1fr .88fr;padding:3mm 4mm;gap:4mm}.hero span{font-size:9pt}.hero strong{font-size:23pt;white-space:nowrap}.hero small{font-size:7.5pt}.hero-total{background:#ffffff12;border-radius:2mm;padding:1mm 2mm}.hero-total strong{color:#fff2aa}.hero-details{border-left-color:#8ac8cd;padding-left:4mm}.hero-details p{margin:.6mm 0;font-size:8pt}.hero-details p:first-child{color:#cde8ea;font-weight:700}
.takehome{background:#e4f3f5}.fund-box{border-color:#9fcbd0;background:linear-gradient(90deg,#f5fbff,#f2fbf8)}.risks{gap:.25mm}.risk-intro{border-left-color:#d17a32;background:#fff3e8}.pension-box{background:#fffaf4}
.pension-lifetime{display:grid;grid-template-columns:1.4fr .8fr .8fr;align-items:center;gap:3mm;border:1px solid #edd4b9;background:#fffdf9;padding:.6mm 3mm;font-size:8pt}.pension-lifetime>span{color:#6c4c30}.pension-lifetime p{margin:0;display:flex;justify-content:space-between;gap:2mm}.pension-lifetime b{color:#89511f;white-space:nowrap;font-size:9pt}.benefit-table thead th{background:#e8f5f5}
`;
