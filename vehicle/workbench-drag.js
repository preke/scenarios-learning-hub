(() => {
  'use strict';
  // Native drag events may be unavailable on an embedded browser or touch screen.
  // The pointer path shares the editor's drop operations and uses viewport coordinates.
  function bindPointerDrag(root,{source,hit,highlight,drop,clear}) {
    let gesture, suppressClick;
    const doc=root.ownerDocument;
    function locate(e) {
      const target=doc.elementFromPoint?.(e.clientX,e.clientY) || e.target;
      return hit(e.clientX,e.clientY,target);
    }
    function finish() {
      if(!gesture)return;
      const {el,id,draggable,active}=gesture;
      gesture=null;
      if(el.hasPointerCapture?.(id))el.releasePointerCapture(id);
      if(draggable===null)el.removeAttribute('draggable');
      else el.setAttribute('draggable',draggable);
      if(active)clear?.();
      doc.removeEventListener('pointermove',move,true);
      doc.removeEventListener('pointerup',up,true);
      doc.removeEventListener('pointercancel',cancel,true);
      window.removeEventListener('blur',finish);
    }
    function start(e) {
      if(gesture || e.isPrimary===false || e.button!==0)return;
      suppressClick=null;
      const el=source(e.target);
      if(!el || !root.contains(el))return;
      gesture={el,id:e.pointerId,x:e.clientX,y:e.clientY,draggable:el.getAttribute('draggable'),active:false};
      // Avoid the browser taking over and sending pointercancel as a native drag starts.
      el.setAttribute('draggable','false');
      doc.addEventListener('pointermove',move,true);
      doc.addEventListener('pointerup',up,true);
      doc.addEventListener('pointercancel',cancel,true);
      window.addEventListener('blur',finish);
    }
    function moved(e) {
      return Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>=6;
    }
    function move(e) {
      if(!gesture || e.pointerId!==gesture.id || (!gesture.active && !moved(e)))return;
      if(!gesture.active){
        gesture.active=true;
        if(gesture.el.isConnected) {
          try {gesture.el.setPointerCapture?.(gesture.id);} catch {}
        }
      }
      e.preventDefault();
      highlight?.(gesture.el,locate(e));
    }
    function up(e) {
      if(!gesture || e.pointerId!==gesture.id)return;
      const el=gesture.el,active=gesture.active || moved(e);
      const slot=active?locate(e):null;
      if(active){
        e.preventDefault();
        suppressClick={until:Date.now()+650};
      }
      finish();
      if(active && slot!=null)drop(el,slot);
    }
    function cancel(e) {
      if(e.pointerId===gesture?.id)finish();
    }
    function click(e) {
      if(suppressClick && e.detail!==0 && Date.now()<=suppressClick.until) {
        suppressClick=null;e.preventDefault();e.stopImmediatePropagation();
      }
    }
    function nativeStart(e) {
      if(gesture){e.preventDefault();e.stopImmediatePropagation();}
    }
    root.addEventListener('pointerdown',start);
    root.addEventListener('click',click,true);
    root.addEventListener('dragstart',nativeStart,true);
    return ()=>{
      finish();
      root.removeEventListener('pointerdown',start);
      root.removeEventListener('click',click,true);
      root.removeEventListener('dragstart',nativeStart,true);
    };
  }
  window.MotorPointerDrag={bind:bindPointerDrag};
})();
