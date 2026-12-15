// Use the same artwork for existing photos and new JPEG exports.
let logo;
export function stampRP(ctx,w,h){
 if(!logo){
  logo=document.createElement('canvas');logo.width=600;logo.height=326;
  const pen=logo.getContext('2d');
  pen.save();pen.translate(151,4);pen.scale(2.4,2.4);
  pen.strokeStyle='white';pen.lineWidth=9.5;pen.lineCap='round';pen.lineJoin='round';
  pen.stroke(new Path2D('M12 56V18 M12 35 C12 21 24 12 35 18 M45 82V25 C45 7 57 5 68 11 C76 15 79 15 87 11 C100 4 111 13 110 29 C109 43 101 60 95 53 C91 49 89 40 84 40 C79 40 76 54 71 55 C63 58 45 39 45 25'));pen.restore();
  pen.fillStyle='white';pen.font='500 76px Arial, sans-serif';pen.textAlign='center';
  pen.fillText('Regina Pradipta',300,294,590);
 }
 const width=Math.min(w*.205,h*.37),pad=Math.min(w,h)*.042;
 ctx.save();ctx.globalAlpha=.5;ctx.shadowColor='rgba(0,0,0,.55)';ctx.shadowBlur=width*.016;
 ctx.drawImage(logo,w-pad-width,h-pad-width*326/600,width,width*326/600);ctx.restore();
}
