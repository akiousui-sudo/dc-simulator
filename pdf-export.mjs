// PDF generation stays on the device; only static, same-origin vendor files load.
let libraries;
function loadScript(file,ready){
 if(ready())return Promise.resolve();
 return new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  const timeout=setTimeout(()=>{script.remove();reject(new Error('PDF作成の読み込みがタイムアウトしました。通信状況を確認して再試行してください。'));},25000);
  script.src=new URL('./vendor/'+file,import.meta.url).href;
  script.onload=()=>{clearTimeout(timeout);if(ready())resolve();else reject(new Error('PDF作成機能を読み込めませんでした。'));};
  script.onerror=()=>{clearTimeout(timeout);script.remove();reject(new Error('PDF作成機能を読み込めませんでした。通信状況を確認して再試行してください。'));};
  document.head.append(script);
 });
}
async function loadLibraries(){
 if(!libraries)libraries=Promise.all([
  loadScript('html2canvas.min.js',()=>typeof window.html2canvas==='function'),
  loadScript('jspdf.umd.min.js',()=>typeof window.jspdf?.jsPDF==='function')
 ]).catch(error=>{libraries=null;throw error;});
 await libraries;
}

export async function renderReportPdf(reportDocument,{onProgress=()=>{},isActive=()=>true}={}){
 onProgress('PDF作成機能を読み込んでいます…');
 await loadLibraries();await reportDocument.fonts.ready;
 const check=()=>{if(!isActive())throw new Error('PDF作成を中止しました。');};
 check();
 const sheets=[...reportDocument.querySelectorAll('.sheet')];
 if(sheets.length!==2)throw new Error('レポートのページを確認できませんでした。');
 const pdf=new window.jspdf.jsPDF({orientation:'portrait',unit:'mm',format:'a4',compress:true});
 pdf.setProperties({title:reportDocument.title,subject:'企業型DCの掛金・給与と年金・給付への影響',creator:'企業型DC・個人シミュレーションアプリ'});
 for(let index=0;index<sheets.length;index++){
  check();onProgress(`PDFを作成しています…（${index+1} / 2ページ）`);
  const canvas=await window.html2canvas(sheets[index],{
   scale:2,backgroundColor:'#ffffff',logging:false,windowWidth:1024,windowHeight:1200,scrollX:0,scrollY:0,
   onclone:async clone=>{
    const style=clone.createElement('style');
    style.textContent='html,body{margin:0!important;background:#fff!important}main{width:190mm!important;margin:0!important}.print-toolbar{display:none!important}.sheet{width:190mm!important;height:auto!important;min-height:276mm!important;padding:0!important;margin:0!important;box-shadow:none!important}';
    clone.head.append(style);await clone.fonts.ready;
   }
  });
  try{
   check();
   if(index)pdf.addPage('a4','portrait');
   // One bounded-size canvas at a time avoids holding two large iPhone canvases.
   // Font metrics vary by OS: keep the full page, including its footer, in A4.
   const width=Math.min(190,276*canvas.width/canvas.height),height=width*canvas.height/canvas.width;
   pdf.addImage(canvas.toDataURL('image/jpeg',.94),'JPEG',(210-width)/2,10,width,height,undefined,'FAST');
  }finally{canvas.width=0;canvas.height=0;}
 }
 check();
 const blob=pdf.output('blob');
 if(blob.size<1000)throw new Error('PDFを正しく作成できませんでした。');
 return new File([blob],`${reportDocument.title}.pdf`,{type:'application/pdf'});
}
