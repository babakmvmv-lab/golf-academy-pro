/* Shared image upload for the site/shop admin panels: pick a file → resize → WebP data URL.
   Keeps the URL option; file uploads are stored as WebP. */
(function(){
 'use strict';
 function pick(maxDim,cb){
  if(typeof cb!=='function')return;
  const inp=document.createElement('input');
  inp.type='file';inp.accept='image/*';
  inp.style.display='none';
  inp.addEventListener('change',()=>{
   const file=inp.files&&inp.files[0];
   inp.remove();
   if(!file)return;
   if(!/^image\//.test(file.type)){alert('فقط فایل تصویر مجاز است.');return;}
   if(file.size>8*1024*1024){alert('حجم فایل بیشتر از ۸ مگابایت است؛ فایل کوچک‌تری انتخاب کنید.');return;}
   /* IMG_FIT_V1 — از ماژول مشترک استفاده می‌کنیم: هر قالبی پذیرفته می‌شود و
      اگر مرورگر WebP نسازد، JPEG می‌سازد. دیگر هرگز «مرورگر را به‌روز کنید» نمی‌دهد. */
   const fit=window.PC_IMG_FIT&&window.PC_IMG_FIT.fit;
   if(fit){
    fit(file,{max:Math.max(64,Math.min(4096,+maxDim||1400)),quality:0.88,maxBytes:1500000}).then(res=>{
     if(!res||!res.url){alert('تبدیل تصویر انجام نشد؛ فایل دیگری انتخاب کنید.');return;}
     if(res.note&&!/WebP$/.test(res.note))setTimeout(()=>alert(res.note),0);
     cb(res.url);
    },()=>alert('فایل تصویر خوانده نشد.'));
    return;
   }
   const url=URL.createObjectURL(file);
   const img=new Image();
   img.onload=()=>{
    try{
     const max=Math.max(64,Math.min(4096,+maxDim||1400));
     let w=img.naturalWidth||max,h=img.naturalHeight||max;
     const scale=Math.min(1,max/Math.max(w,h));
     w=Math.max(1,Math.round(w*scale));h=Math.max(1,Math.round(h*scale));
     const cv=document.createElement('canvas');cv.width=w;cv.height=h;
     const ctx=cv.getContext('2d');
     ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
     ctx.drawImage(img,0,0,w,h);
     URL.revokeObjectURL(url);
     let out=cv.toDataURL('image/webp',0.88);
     /* مرورگرهایی که WebP نمی‌سازند بی‌صدا PNG می‌دهند — به JPEG برگرد */
     if(out.indexOf('data:image/webp;')!==0)out=cv.toDataURL('image/jpeg',0.88);
     if(!out||out.indexOf('data:image/')!==0){alert('تبدیل تصویر انجام نشد.');return;}
     if(out.length>1500000){alert('تصویر تبدیل‌شده همچنان بزرگ است؛ عکس کوچک‌تری انتخاب کنید.');return;}
     cb(out);
    }catch(e){URL.revokeObjectURL(url);alert('تبدیل تصویر انجام نشد.');}
   };
   img.onerror=()=>{URL.revokeObjectURL(url);alert('فایل تصویر خوانده نشد.');};
   img.src=url;
  });
  document.body.appendChild(inp);
  inp.click();
 }
 /* فشرده‌سازی بیشتر یک data-URL تا زیر سقف مشخص (برای ارسال به سرور با محدودیت حجم) */
 function shrink(dataUrl,maxBytes){
  return new Promise(function(resolve){
  try{
   var im=new Image();
   im.onload=function(){
    try{
     var dim=Math.max(im.naturalWidth,im.naturalHeight)||1024;
     var dims=[dim,Math.round(dim*0.78),Math.round(dim*0.6),Math.round(dim*0.45),Math.round(dim*0.34)];
     for(var i=0;i<dims.length;i++){
      var d=Math.max(320,dims[i]);
      var sc=Math.min(1,d/Math.max(im.naturalWidth,im.naturalHeight));
      var w=Math.max(1,Math.round(im.naturalWidth*sc)),h=Math.max(1,Math.round(im.naturalHeight*sc));
      var cv=document.createElement('canvas');cv.width=w;cv.height=h;
      var cx=cv.getContext('2d');cx.imageSmoothingEnabled=true;cx.imageSmoothingQuality='high';cx.drawImage(im,0,0,w,h);
      var qs=[0.8,0.72,0.62];
      for(var j=0;j<qs.length;j++){
       var out=cv.toDataURL('image/webp',qs[j]);
       /* مرورگر بدون پشتیبانی WebP → JPEG (به‌جای شکست کامل) */
       if(out.indexOf('data:image/webp;')!==0)out=cv.toDataURL('image/jpeg',qs[j]);
       if(!out||out.indexOf('data:image/')!==0){resolve(null);return;}
       if(out.length<=maxBytes){resolve(out);return;}
      }
     }
     resolve(null); /* حتی با کوچک‌ترین حالت زیر سقف نیامد */
    }catch(e){resolve(null);}
   };
   im.onerror=function(){resolve(null);};
   im.src=dataUrl;
  }catch(e){resolve(null);}
  });
 }
 window.PC_IMG={pick:pick,shrink:shrink};
})();
