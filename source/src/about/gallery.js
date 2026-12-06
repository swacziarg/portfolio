(() => {
 const dialog=document.querySelector('.about-lightbox');
 if(!dialog||typeof dialog.showModal!=='function')return;
 const enlarged=dialog.querySelector('img');
 const caption=dialog.querySelector('figcaption');
 let opener;
 for(const photo of document.querySelectorAll('.about-photo-link')){
  photo.setAttribute('aria-haspopup','dialog');
  photo.addEventListener('click',event=>{
   if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
   event.preventDefault();
   const image=photo.querySelector('img');
   opener=photo;
   caption.textContent=photo.closest('figure').querySelector('figcaption').textContent;
   enlarged.alt=image.alt;
   enlarged.src=photo.href;
   dialog.showModal();
  });
 }
 dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
 dialog.addEventListener('close',()=>{
  enlarged.removeAttribute('src');
  opener?.focus({preventScroll:true});
 });
})();
