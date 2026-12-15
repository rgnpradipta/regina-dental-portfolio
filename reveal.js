export function makeReveal(tray,labels){
 tray.classList.add('rp-compare');
 const line=document.createElement('span'),range=document.createElement('input');
 line.className='rp-line';line.setAttribute('aria-hidden','true');
 range.type='range';range.min=0;range.max=100;range.value=50;
 range.setAttribute('aria-label',labels.join(' / '));
 range.oninput=()=>{
  tray.style.setProperty('--split',range.value+'%');
  range.setAttribute('aria-valuetext',labels[0]+' '+range.value+'%, '+labels[1]+' '+(100-range.value)+'%');
 };
 tray.append(line,range);range.oninput();
 return range;
}