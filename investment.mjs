// Effective annual return, converted to monthly compound interest.
// Contributions are deposited at each month end; the starting balance is zero.
export const investmentRates=[0,.03,.05,.07];
export const investmentColors=['#64748b','#168274','#2563bb','#b55121'];
const yen=n=>`${Math.round(n).toLocaleString('ja-JP')}円`;

export function projectInvestment({monthlyContribution,age,endAge}){
 if(!Number.isSafeInteger(monthlyContribution)||monthlyContribution<0||!Number.isSafeInteger(age)||!Number.isSafeInteger(endAge)||age<18||endAge<=age||endAge>70)throw new Error('掛金と加入期間を確認してください。');
 const months=(endAge-age)*12;
 return investmentRates.map((rate,index)=>{
  const monthlyRate=Math.expm1(Math.log1p(rate)/12),points=[{age,value:0}];
  let balance=0;
  for(let month=1;month<=months;month++){
   balance=balance*(1+monthlyRate)+monthlyContribution;
   if(month%12===0)points.push({age:age+month/12,value:balance});
  }
  return {rate,color:investmentColors[index],points,total:balance,capital:monthlyContribution*months};
 });
}

function chartSvg(series,age,endAge,width){
 const w=Math.max(280,Math.min(1160,Math.round(width))),h=w<500?310:370;
 const plot={left:62,right:w-22,top:38,bottom:h-48};
 const maximum=series.at(-1).total;
 // Five intervals with a readable 1 / 2 / 2.5 / 5 / 10 step, expressed in yen.
 const raw=(maximum||10000)/5,power=10**Math.floor(Math.log10(raw));
 const step=[1,2,2.5,5,10].find(v=>v*power>=raw)*power,top=step*5;
 const px=n=>plot.left+(n-age)/(endAge-age)*(plot.right-plot.left);
 const py=n=>plot.bottom-n/top*(plot.bottom-plot.top);
 const yLabels=Array.from({length:6},(_,i)=>{
  const value=i*step,y=py(value),label=(value/10000).toLocaleString('ja-JP',{maximumFractionDigits:3});
  return `<line x1="${plot.left}" y1="${y}" x2="${plot.right}" y2="${y}" stroke="#dce5ec"/><text x="${plot.left-10}" y="${y+4}" text-anchor="end">${label}</text>`;
 }).join('');
 const count=Math.min(endAge-age,w<500?3:6);
 const ages=[...new Set(Array.from({length:count+1},(_,i)=>age+Math.round((endAge-age)*i/count)))];
 const xLabels=ages.map(a=>`<line x1="${px(a)}" y1="${plot.bottom}" x2="${px(a)}" y2="${plot.bottom+5}" stroke="#64748b"/><text x="${px(a)}" y="${plot.bottom+24}" text-anchor="middle">${a}</text>`).join('');
 const lines=series.map(s=>`<polyline class="investment-line" data-rate="${s.rate}" points="${s.points.map(p=>`${px(p.age).toFixed(2)},${py(p.value).toFixed(2)}`).join(' ')}" fill="none" stroke="${s.color}" stroke-width="3" ${s.rate===0?'stroke-dasharray="6 4"':''} stroke-linejoin="round"/><circle cx="${px(endAge)}" cy="${py(s.total)}" r="4" fill="${s.color}"/>`).join('');
 return `<svg class="investment-chart" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="investment-chart-title investment-chart-desc"><title id="investment-chart-title">${age}歳から${endAge}歳までの積立資産額の推移</title><desc id="investment-chart-desc">横軸は年齢、縦軸は資産額（万円）。${series.map(s=>`年率${Math.round(s.rate*100)}％の終了時資産額は${yen(s.total)}`).join('。')}。凡例と金額はグラフの上にも表示しています。</desc><g font-size="12" fill="#536777"><text x="${plot.left}" y="18">資産額（万円）</text>${yLabels}${xLabels}<text x="${(plot.left+plot.right)/2}" y="${h-5}" text-anchor="middle">年齢（歳）</text></g><line x1="${plot.left}" y1="${plot.top}" x2="${plot.left}" y2="${plot.bottom}" stroke="#94a3b8"/><line x1="${plot.left}" y1="${plot.bottom}" x2="${plot.right}" y2="${plot.bottom}" stroke="#94a3b8"/>${lines}</svg>`;
}

export function investmentMarkup(input,{width=720}={}){
 const series=projectInvestment(input),{monthlyContribution,age,endAge}=input;
 return `<p class="investment-conditions">毎月の積立額 <strong>${yen(monthlyContribution)}</strong>（会社＋本人） ／ ${age}歳 → ${endAge}歳・${endAge-age}年間</p><p class="help investment-final-label">${endAge}歳時点の資産額（各線と同じ色）</p><div class="investment-totals">${series.map(s=>`<div class="investment-total" data-rate="${s.rate}" style="--series-color:${s.color}"><span><i aria-hidden="true"></i>年率 ${Math.round(s.rate*100)}％${s.rate===0?'（積立元本）':''}</span><strong>${yen(s.total)}</strong><small>運用益 ${yen(s.total-s.capital)}</small></div>`).join('')}</div>${chartSvg(series,age,endAge,width)}<p class="investment-note">毎月末に同額を積み立て、年率0％・3％・5％・7％を月利［(1＋年率)の1/12乗－1］に換算して複利計算します。開始時の資産額は0円、掛金・利回りは期間中一定です。会社が別途負担する制度費用、商品手数料・信託報酬、受取時の税金、物価変動は反映していません。</p><p class="investment-note"><strong>将来の仮定に基づく試算で、過去の運用実績ではありません。表示した利回りや資産額を保証するものではなく、実際の運用では元本割れする可能性があります。</strong></p>`;
}
