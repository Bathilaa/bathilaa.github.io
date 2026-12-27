/* The last year on GitHub, one square a day. If the file can't be read, the plain link stays. */
fetch('data/github.json').then(r=>r.ok?r.json():Promise.reject(r.status)).then(({total,days})=>{
  const DAY=864e5,today=Math.floor(Date.now()/DAY)*DAY,start=today-(new Date(today).getUTCDay()+364)*DAY,shade=[.12,.4,.6,.8,1];
  let cells='';
  for(let t=start,i=0;t<=today;t+=DAY,i++)cells+=`<rect x="${(i/7|0)*13}" y="${i%7*13}" width="10" height="10" rx="2.5" opacity="${shade[days[new Date(t).toISOString().slice(0,10)]||0]}"/>`;
  const box=document.getElementById('activity');
  box.innerHTML=`<svg viewBox="0 0 686 88" aria-hidden="true">${cells}</svg><p>${+total} contribution${total===1?'':'s'} in the last year</p>`;
  box.hidden=false;
}).catch(e=>console.warn('GitHub activity is not available.',e));
