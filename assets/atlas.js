'use strict';

function node(tag, text = '', className = '') {
  const item = document.createElement(tag);
  item.textContent = text;
  item.className = className;
  return item;
}

function button(text, action, secondary = false) {
  const control = node('button', text, secondary ? 'secondary' : '');
  control.type = 'button';
  control.addEventListener('click', action);
  return control;
}

function labeledInput(label, tag, attrs) {
  const wrapper = node('label', label);
  const input = Object.assign(node(tag), attrs);
  wrapper.append(input);
  return [wrapper, input];
}

const german = (value, digits = 2) => value.toLocaleString('de-DE', {
  maximumFractionDigits: digits
});
const levels = {basis: 'Basis', standard: 'Standard', vertiefung: 'Vertiefung'};

function mountQuiz(container) {
  const parser = new DOMParser();
  const tasks = [...container.parentElement.querySelectorAll('template.pool')].flatMap(template => {
    const xml = parser.parseFromString(template.content.textContent, 'application/xml');
    return [...xml.querySelectorAll('aufgabe')].map(task => ({
      task, topic: xml.documentElement.getAttribute('titel')
    }));
  });
  if (!tasks.length) {
    container.append(node('p', 'Für dieses Themengebiet sind noch keine Aufgaben veröffentlicht.'));
    return;
  }
  const list = node('div');
  const [label, filter] = labeledInput('Anforderungsniveau ', 'select', {});
  for (const [value, name] of [['alle','Alle Stufen'], ...Object.entries(levels)]) {
    const option = node('option', name);
    option.value = value;
    filter.append(option);
  }
  filter.addEventListener('change', () => {
    let visible = 0;
    for (const field of list.querySelectorAll('fieldset')) {
      field.hidden = filter.value !== 'alle' && field.dataset.level !== filter.value;
      if (!field.hidden) visible++;
    }
    empty.hidden = visible > 0;
  });
  const empty = node('p', 'Für diese Stufe sind hier noch keine Aufgaben vorhanden.');
  empty.hidden = true;
  container.append(label, empty, list);
  tasks.forEach(({task, topic}, i) => {
    const level = task.getAttribute('niveau');
    const type = task.getAttribute('typ');
    const field = node('fieldset');
    field.dataset.level = level;
    field.append(node('legend', `Aufgabe ${i + 1} · ${levels[level]}`),
                 node('p', topic, 'muted'), node('p', task.querySelector('frage').textContent));
    const status = node('p', '', 'status');
    status.setAttribute('role', 'status');
    const hint = task.querySelector('hinweis');
    if (hint) {
      const disclosure = node('details');
      disclosure.append(node('summary', 'Hinweis'), node('p', hint.textContent));
      field.append(disclosure);
    }
    let check;
    if (type === 'auswahl') {
      for (const option of task.querySelectorAll('option')) {
        const label = node('label');
        const radio = Object.assign(node('input'), {
          type: 'radio', name: `task-${i}`, value: option.getAttribute('richtig')
        });
        label.append(radio, ' ' + option.textContent);
        field.append(label);
      }
      check = () => {
        const selected = field.querySelector('input:checked');
        return selected ? selected.value === 'ja' : null;
      };
    } else if (type === 'zahl') {
      const result = task.querySelector('ergebnis');
      const unit = result.getAttribute('einheit');
      const [label, input] = labeledInput(unit ? `Zahlenwert in ${unit}` : 'Zahlenwert',
                                          'input', {type:'text', inputMode:'decimal'});
      field.append(label);
      check = () => {
        const raw = input.value.trim().replace(',', '.');
        if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(raw)) return null;
        return Math.abs(Number(raw) - Number(result.getAttribute('wert'))) <=
               Number(result.getAttribute('toleranz')) + 1e-12;
      };
    } else {
      const [label] = labeledInput('Deine Erklärung', 'textarea', {});
      field.append(label, node('p', 'Vergleiche deine Antwort selbst mit der Musterlösung.', 'muted'));
    }
    if (check) {
      field.addEventListener('input', () => { status.textContent = ''; });
      field.append(button('Antwort prüfen', () => {
        const correct = check();
        status.textContent = correct === null ? 'Gib zuerst eine gültige Antwort ein.' :
                             correct ? 'Richtig.' : 'Überprüfe deinen Ansatz.';
      }), status);
    }
    const solution = node('details');
    solution.append(node('summary', 'Musterlösung'), node('p', task.querySelector('loesung').textContent));
    field.append(solution);
    list.append(field);
  });
}

function mountProtocol(container) {
  const [group, groupInput] = labeledInput('Name / Gruppe', 'input', {type:'text'});
  const fields = ['Aufbau oder Skizzenbeschreibung', 'Durchführung', 'Messwerte oder Beobachtungen', 'Auswertung'];
  const entries = fields.map(title => labeledInput(title, 'textarea', {}));
  const status = node('p', '', 'muted');
  status.setAttribute('role', 'status');
  container.append(group, ...entries.map(([label]) => label));
  const controls = node('div', '', 'controls');
  controls.append(button('Protokoll als Text speichern', () => {
    const lines = [document.querySelector('h1').textContent, groupInput.value, ...entries.map(
      ([label, input], index) => fields[index] + '\n' + input.value
    )];
    const url = URL.createObjectURL(new Blob([lines.join('\n\n')], {type: 'text/plain;charset=utf-8'}));
    const link = Object.assign(node('a'), {href:url, download:`Protokoll-${container.dataset.key}.txt`});
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    status.textContent = 'Protokoll als Textdatei angefordert.';
  }));
  container.append(controls, status);
}

const colors = {ink:'#172e35', teal:'#17695f', orange:'#a25a19', blue:'#245c90', pale:'#deeee9'};
const tau = 2 * Math.PI;
function line(ctx, x1, y1, x2, y2, color = colors.teal, dash = []) {
  ctx.beginPath();
  ctx.strokeStyle = color;
  ctx.setLineDash(dash);
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.setLineDash([]);
}
function arrow(ctx, x1, y1, x2, y2, color = colors.teal, head = 7, width = 1, dash = []) {
  ctx.lineWidth = width;
  line(ctx,x1,y1,x2,y2,color,dash);
  ctx.setLineDash([]);
  const angle=Math.atan2(y2-y1,x2-x1), wing=.48;
  line(ctx,x2,y2,x2-head*Math.cos(angle-wing),y2-head*Math.sin(angle-wing),color);
  line(ctx,x2,y2,x2-head*Math.cos(angle+wing),y2-head*Math.sin(angle+wing),color);
  ctx.lineWidth = 1;
}
function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, tau);
  ctx.fillStyle = fill;
  ctx.fill();
}
function label(ctx, text, x, y, color = colors.ink) {
  ctx.fillStyle = color;
  ctx.font = '15px system-ui';
  ctx.fillText(text, x, y);
}

const models = {
  dichte: {
    label:'Dichte des Probekörpers in g/cm³',min:.5,max:4.5,step:.1,initial:2.7,frame:1,
    draw(ctx,w,h,phase,rho) {
      const volume=8, referenceRho=1, referenceMass=referenceRho*volume, sampleMass=rho*volume;
      const side=Math.min(96,w*.14,h*.25), depth=side*.2, xA=w*.28, xB=w*.72, y=h*.23;
      const drawCube=(cx,frontY,front,top,sideColor)=>{
        const x=cx-side/2;
        ctx.beginPath();ctx.moveTo(x,frontY);ctx.lineTo(x+depth,frontY-depth);ctx.lineTo(x+side+depth,frontY-depth);ctx.lineTo(x+side,frontY);ctx.closePath();
        ctx.fillStyle=top;ctx.fill();ctx.strokeStyle=colors.ink;ctx.lineWidth=1.5;ctx.stroke();
        ctx.beginPath();ctx.moveTo(x+side,frontY);ctx.lineTo(x+side+depth,frontY-depth);ctx.lineTo(x+side+depth,frontY+side-depth);ctx.lineTo(x+side,frontY+side);ctx.closePath();
        ctx.fillStyle=sideColor;ctx.fill();ctx.strokeStyle=colors.ink;ctx.stroke();
        ctx.beginPath();ctx.rect(x,frontY,side,side);ctx.fillStyle=front;ctx.fill();ctx.strokeStyle=colors.ink;ctx.stroke();
      };
      const text=(value,x,y,color=colors.ink,font='15px system-ui')=>{ctx.fillStyle=color;ctx.font=font;ctx.fillText(value,x,y);};
      const centered=(value,cx,y,color=colors.ink,font='15px system-ui')=>{ctx.fillStyle=color;ctx.font=font;ctx.fillText(value,cx-ctx.measureText(value).width/2,y);};

      centered('Gleiches Volumen: V = 8 cm³',w/2,22,colors.ink,'bold 16px system-ui');
      const cubeLabelY=Math.max(43,y-depth-13);
      centered('A · Referenz',xA,cubeLabelY,colors.blue,'14px system-ui');
      centered('B · Probe',xB,cubeLabelY,colors.orange,'14px system-ui');
      drawCube(xA,y,'#b9d8e9','#dceaf2','#8db4cc');
      drawCube(xB,y,'#f1d2b1','#f8e6d3','#dda66f');

      const valueY=y+side+depth+17;
      centered('ρ = 1,0 g/cm³',xA,valueY,colors.blue,'13px system-ui');
      centered(`ρ = ${german(rho,1)} g/cm³`,xB,valueY,colors.orange,'13px system-ui');
      centered(`m = ${german(referenceMass,1)} g`,xA,valueY+19,colors.ink,'13px system-ui');
      centered(`m = ${german(sampleMass,1)} g`,xB,valueY+19,colors.ink,'13px system-ui');

      const chartTitleY=Math.max(h*.68,y+side+depth+62);
      centered('Massenvergleich · Balkenlänge ∝ m',w/2,chartTitleY,colors.ink,'12px system-ui');
      const chartW=Math.min(w*.62,600), chartX=(w-chartW)/2, barY=chartTitleY+12, barH=9;
      const maxMass=36, scale=chartW/maxMass;
      text('A',chartX-17,barY+8,colors.blue,'12px system-ui');
      text('B',chartX-17,barY+21+barH,colors.orange,'12px system-ui');
      for(const [yy,mass,color] of [[barY,referenceMass,colors.blue],[barY+21,sampleMass,colors.orange]]){
        ctx.fillStyle='#e7efec';ctx.fillRect(chartX,yy,chartW,barH);
        ctx.fillStyle=color;ctx.fillRect(chartX,yy,chartW*mass/maxMass,barH);
      }
      const axisY=barY+34;
      line(ctx,chartX,axisY,chartX+chartW,axisY,colors.ink);
      ctx.font='10px system-ui';ctx.fillStyle=colors.muted;
      for(const tick of [0,10,20,30,36]){
        const tx=chartX+chartW*tick/maxMass;
        line(ctx,tx,axisY-3,tx,axisY+3,colors.ink);
        const labelText=tick===36?'36 g':String(tick);
        ctx.fillText(labelText,tx-ctx.measureText(labelText).width/2,axisY+13);
      }
      centered('ρ = m / V',w/2,h-7,colors.teal,'bold 14px system-ui');
      return `Beide Körper haben V = 8 cm³. A: ρ = 1,0 g/cm³, m = 8,0 g. B: ρ = ${german(rho,1)} g/cm³, m = ${german(sampleMass,1)} g. Bei gleichem Volumen bedeutet größere Dichte größere Masse.`;
    },
    animate:p=>.5+4*p
  },
  kraft: {
    label:'Stärke von F₂ am Ende der Animation in N',min:0,max:10,step:.1,initial:4,frame:1,
    choices:[{label:'Richtung von F₂',initial:'entgegen',options:[['gleich','in dieselbe Richtung'],['entgegen','entgegen der Richtung von F₁']]}],
    draw(ctx,w,h,p,f2max,direction='entgegen') {
      const f1=6, f2=f2max*p, sign=direction==='gleich'?1:-1, resultant=f1+sign*f2;
      const origin=w*.35, y1=h*.28, y2=h*.65;
      const scale=Math.max(0,Math.min(18,(origin-26)/10,(w-26-origin)/16));

      const drawBody=(y)=>{
        ctx.fillStyle='#d9ebe5';ctx.strokeStyle=colors.teal;ctx.lineWidth=2;
        ctx.fillRect(origin-18,y-14,36,28);ctx.strokeRect(origin-18,y-14,36,28);
        line(ctx,origin-25,y+16,origin+25,y+16,'#9badaa');
        ctx.beginPath();ctx.arc(origin,y,5,0,tau);
        ctx.fillStyle='#fff';ctx.fill();ctx.strokeStyle=colors.ink;ctx.lineWidth=1.5;ctx.stroke();
        circle(ctx,origin,y,2.4,colors.ink);
        label(ctx,'A',origin+7,y-6,colors.ink);
      };

      label(ctx,'Einzelkräfte am Körper',14,y1-27);
      drawBody(y1);
      const x1=origin+f1*scale, x2=origin+sign*f2*scale;
      arrow(ctx,origin,y1,x1,y1,colors.blue,8,1.8);
      if(f2>.04) arrow(ctx,origin,y1,x2,y1,colors.orange,8,1.8,[5,3]);
      const redrawHead=(end,y,color)=>{
        const angle=end>=origin?0:Math.PI, wing=.48, head=8;
        line(ctx,end,y,end-head*Math.cos(angle-wing),y-head*Math.sin(angle-wing),color);
        line(ctx,end,y,end-head*Math.cos(angle+wing),y-head*Math.sin(angle+wing),color);
      };
      redrawHead(x1,y1,colors.blue);
      if(f2>.04) redrawHead(x2,y1,colors.orange);
      label(ctx,'F₁',Math.max(4,Math.min(w-24,x1-14)),y1-15,colors.blue);
      if(f2>.04) label(ctx,'F₂',Math.max(4,Math.min(w-24,sign>0?x2-14:x2+5)),y1+31,colors.orange);

      label(ctx,'Resultierende Kraft am selben Angriffspunkt',14,y2-27);
      drawBody(y2);
      const xg=origin+resultant*scale;
      if(Math.abs(resultant)>.04) {
        arrow(ctx,origin,y2,xg,y2,colors.teal,8,2);
        redrawHead(xg,y2,colors.teal);
        label(ctx,'F₍ges₎',Math.max(4,Math.min(w-48,resultant>0?xg-38:xg+6)),y2-15,colors.teal);
      } else {
        label(ctx,'F₍ges₎ = 0',origin+12,y2-4,colors.teal);
      }

      ctx.font='12px system-ui';ctx.fillStyle=colors.ink;
      ctx.fillText(`Legende: F₁ = 6 N · F₂ = ${german(f2,1)} N · F₍ges₎ = ${german(Math.abs(resultant),1)} N`,12,h-21);
      ctx.fillStyle=colors.muted;
      ctx.fillText('A = Angriffspunkt im Schwerpunkt',12,h-5);
      ctx.font='15px system-ui';

      const relation=sign>0?'gleichgerichtet':'entgegengesetzt';
      const orientation=resultant===0?'keine resultierende Kraft':resultant>0?'nach rechts':'nach links';
      return `Legende: F₁ = 6 N nach rechts · F₂ = ${german(f2,1)} N ${relation} · F₍ges₎ = ${german(Math.abs(resultant),1)} N ${orientation}. Oben sind die Einzelkräfte, darunter die resultierende Kraft dargestellt. Beide Ansichten markieren A im Schwerpunkt.`;
    }
  },
  mond: {
    label:'Bahnwinkel ab Neumond in Grad', min:0, max:360, step:1, initial:90, frame:.25,
    draw(ctx,w,h,t,angle) {
      const p = angle * Math.PI / 180, x = w * .34, y = h * .50;
      const orbit = Math.min(w * .20,h * .30);
      const mx = x-orbit*Math.cos(p), my = y+orbit*Math.sin(p);
      ctx.beginPath(); ctx.arc(x,y,orbit,0,tau); ctx.strokeStyle=colors.teal;ctx.stroke();
      for (const delta of [-29,0,29]) {
        line(ctx,12,y+delta,44,y+delta,colors.orange);
        line(ctx,44,y+delta,38,y+delta-4,colors.orange);
        line(ctx,44,y+delta,38,y+delta+4,colors.orange);
      }
      label(ctx,'Sonnenlicht',12,24,colors.orange);
      circle(ctx,x,y,Math.min(17,w*.042),colors.blue);
      circle(ctx,mx,my,9,colors.ink);
      ctx.beginPath();ctx.moveTo(mx,my);ctx.arc(mx,my,9,Math.PI/2,3*Math.PI/2);
      ctx.fillStyle='#f3c684';ctx.fill();
      const dx=w*.77, r=Math.min(32,w*.10), fraction=(1-Math.cos(p))/2;
      circle(ctx,dx,y,r,colors.ink);
      ctx.fillStyle='#f3c684';
      for(let i=-r;i<=r;i+=.7){
        const edge=Math.sqrt(Math.max(0,r*r-i*i));
        const row=2*edge*fraction;
        ctx.fillRect(dx+(angle<=180 ? edge-row : -edge),y+i,row,.75);
      }
      label(ctx,'Erdansicht',dx-35,y+r+27);
      return `Sichtbarer beleuchteter Anteil ≈ ${german(100*fraction,0)} %`;
    },
    animate: p => 360 * p
  },
  wurf: {
    label:'Waagerechte Startgeschwindigkeit in m/s', min:.5,max:5,step:.1,initial:3,frame:.7,
    draw(ctx,w,h,p,v) {
      const duration=Math.sqrt(2*1.25/9.81), scale=Math.min((w-83)/3, (h-65)/1.25);
      const sx=52, floor=h-30, sy=floor-1.25*scale;
      const x=t=>sx+v*t*duration*scale, y=t=>sy+1.25*t*t*scale;
      line(ctx,14,floor,w-16,floor,colors.ink);
      line(ctx,sx,sy,w-24,sy,colors.blue,[4,4]);
      line(ctx,sx,sy,sx,floor,colors.orange,[4,4]);
      for(let i=0;i<60;i++) line(ctx,x(i/60),y(i/60),x((i+1)/60),y((i+1)/60));
      line(ctx,sx,y(p),x(p),y(p),colors.orange,[4,4]);
      line(ctx,x(p),sy,x(p),y(p),colors.blue,[4,4]);
      circle(ctx,sx,y(p),5,colors.orange);circle(ctx,x(p),y(p),7,colors.teal);
      label(ctx,'x →',w-34,sy-10,colors.blue);label(ctx,'y ↓',15,sy+24,colors.orange);
      label(ctx,'Boden',15,h-9);
      return `h = 1,25 m · t = ${german(p*duration,3)} s · Flugzeit ${german(duration,3)} s · Weite ${german(v*duration)} m`;
    }
  },
  kepler: {
    label:'Exzentrizität',min:0,max:.65,step:.01,initial:.45,frame:.72,
    draw(ctx,w,h,p,e) {
      const a=Math.min(w*.34,h*.38), b=a*Math.sqrt(1-e*e), x=w*.5,y=h*.47;
      const mean=tau*p;
      let anomaly=mean;
      for(let i=0;i<8;i++) anomaly-=(anomaly-e*Math.sin(anomaly)-mean)/(1-e*Math.cos(anomaly));
      const sun=x-a*e, planetX=x-a*Math.cos(anomaly),planetY=y+b*Math.sin(anomaly);
      ctx.beginPath();ctx.ellipse(x,y,a,b,0,0,tau);ctx.strokeStyle=colors.teal;ctx.stroke();
      line(ctx,sun,y,planetX,planetY,colors.orange,[4,4]);
      circle(ctx,sun,y,10,'#dd8a27');circle(ctx,planetX,planetY,7,colors.teal);
      label(ctx,'Sonne',sun-19,y+28,colors.orange);
      return `Umlaufphase ${german(p*100,0)} % · Sonnenabstand ${german(1-e*Math.cos(anomaly))} a`;
    }
  },
  beobachten: {
    label:'Objektivöffnung in cm',min:4,max:12,step:.5,initial:6,frame:.42,
    draw(ctx,w,h,p,d) {
      const cy=h*.48, lensX=w*.56, focusX=w*.82;
      const aperture=18+42*(d-4)/8, upper=cy-aperture/2, lower=cy+aperture/2;
      ctx.fillStyle='#eef5f2';ctx.fillRect(lensX-82,cy-53,focusX-lensX+92,106);
      ctx.strokeStyle='#7fa69e';ctx.lineWidth=1.5;ctx.strokeRect(lensX-82,cy-53,focusX-lensX+92,106);
      circle(ctx,42,cy-8-4*Math.sin(tau*p),8,'#e1a63a');
      for(const y of [upper,lower]) {
        line(ctx,52,cy-8-4*Math.sin(tau*p),lensX-3,y,colors.orange);
        line(ctx,lensX+3,y,focusX,cy,colors.blue);
      }
      line(ctx,52,cy-8-4*Math.sin(tau*p),focusX,cy,colors.teal);
      ctx.beginPath();ctx.ellipse(lensX,cy,5,aperture/2+8,0,0,tau);ctx.fillStyle='#9dc9bc';ctx.fill();ctx.strokeStyle=colors.teal;ctx.stroke();
      circle(ctx,focusX,cy,5,colors.orange);
      arrow(ctx,lensX+14,cy+35,focusX-9,cy+35,colors.blue,6);
      label(ctx,'ferner Stern',16,cy+aperture/2+36);
      label(ctx,'Objektiv',lensX-34,cy+aperture/2+36);
      label(ctx,'Bildebene',focusX-36,cy+aperture/2+36);
      const relative=(d/6)**2;
      return `Größere Öffnung sammelt mehr Licht · relativ zu 6 cm: etwa ${german(relative,1)}× Lichtsammelfläche`;
    },
    animate:p=>4+8*(.5-.5*Math.cos(tau*p))
  },
  messen: {
    label:'Gemessene Länge in cm',min:2,max:8,step:.1,initial:5.3,frame:.56,
    draw(ctx,w,h,p,length) {
      const x0=50, y=174, scale=(w-100)/10, x1=x0+length*scale;
      const objectY=83, objectH=42;
      ctx.fillStyle='#d9ebe5';ctx.strokeStyle=colors.teal;ctx.lineWidth=2;
      ctx.fillRect(x0,objectY,x1-x0,objectH);ctx.strokeRect(x0,objectY,x1-x0,objectH);
      label(ctx,'Gegenstand',x0,objectY-13);
      line(ctx,x0,y,x0+10*scale,y,colors.ink);
      for(let mm=0;mm<=100;mm++) {
        const x=x0+mm*scale/10, major=mm%10===0, mid=mm%5===0;
        line(ctx,x,y,x,y+(major?25:mid?17:10),colors.ink);
        if(major) label(ctx,String(mm/10),x-4,y+43);
      }
      arrow(ctx,x0,y+65,x1,y+65,colors.orange,8);
      line(ctx,x1,objectY+objectH+8,x1,y+26,colors.orange,[4,4]);
      label(ctx,'cm',x0+10*scale+8,y+18);
      label(ctx,'1 cm',x0+scale*4,y+77,'#486068');
      return `${german(length,1)} cm ± 0,05 cm (Ableseunsicherheit bei 1-mm-Teilung, Modellannahme)`;
    },
    animate:p=>2+6*p
  },
  licht: {
    label:'Abstand Lichtquelle–Gegenstand in cm',min:20,max:80,step:1,initial:40,frame:.5,
    draw(ctx,w,h,p,d1) {
      const d2=40, x0=42, center=h*.48, scale=Math.min((w-105)/(d1+d2),2.3);
      const xObject=x0+d1*scale, xScreen=x0+(d1+d2)*scale, objectHalf=25;
      const magnification=(d1+d2)/d1, shadowHalf=objectHalf*magnification;
      circle(ctx,x0,center,9,'#e1a63a');
      line(ctx,x0,center-objectHalf,xObject,center-objectHalf,colors.orange);
      line(ctx,x0,center+objectHalf,xObject,center+objectHalf,colors.orange);
      line(ctx,x0,center,xScreen,center,'#71858a',[4,4]);
      line(ctx,xObject,center-objectHalf,xScreen,center-shadowHalf,colors.teal);
      line(ctx,xObject,center+objectHalf,xScreen,center+shadowHalf,colors.teal);
      ctx.fillStyle='#35555b';ctx.fillRect(xObject-5,center-objectHalf,10,objectHalf*2);
      ctx.strokeStyle=colors.ink;ctx.lineWidth=2;line(ctx,xScreen,center-shadowHalf-10,xScreen,center+shadowHalf+10,colors.ink);
      ctx.fillStyle='#243a3e';ctx.fillRect(xScreen-4,center-shadowHalf,8,shadowHalf*2);
      label(ctx,'Punktquelle',Math.max(8,x0-20),center+42,colors.orange);
      label(ctx,'Gegenstand',xObject-36,center+objectHalf+28);
      label(ctx,'Schirm',xScreen-21,center+shadowHalf+28);
      return `d₂ = 40 cm · Schattenvergrößerung = (d₁ + d₂) / d₁ = ${german(magnification)} · geradlinige Strahlen im Punktquellenmodell`;
    },
    animate:p=>20+60*p
  },
  'spiegel-linsen': {
    label:'Gegenstandsweite g in cm',min:10,max:60,step:1,initial:40,frame:.6,
    draw(ctx,w,h,p,g) {
      const f=20, y=h*.60, xL=w*.52, b=g===f?Infinity:f*g/(g-f), virtual=g<f;
      const scale=Math.min((w*.34)/Math.max(g,Number.isFinite(b)?Math.abs(b):g,30),4.4);
      const xO=xL-g*scale, imageX=Number.isFinite(b)?xL+(virtual?-1:1)*Math.abs(b)*scale:xL+w*.3;
      const maxImageH=Math.min(h*.25,82);
      const objectH=Number.isFinite(b)?Math.min(37,maxImageH*g/Math.abs(b)):37;
      const imageH=Number.isFinite(b)?Math.min(maxImageH,objectH*Math.abs(b/g)):objectH;
      line(ctx,20,y,w-18,y,colors.ink);
      ctx.beginPath();ctx.moveTo(xL,y-78);ctx.quadraticCurveTo(xL+15,y,xL,y+78);ctx.quadraticCurveTo(xL-15,y,xL,y-78);ctx.fillStyle='#d5ebe4';ctx.fill();ctx.strokeStyle=colors.teal;ctx.lineWidth=2;ctx.stroke();
      line(ctx,xL-f*scale,y-7,xL-f*scale,y+7,colors.orange);line(ctx,xL+f*scale,y-7,xL+f*scale,y+7,colors.orange);
      line(ctx,xL-f*scale,y+5,xL-f*scale,y+25,colors.orange);line(ctx,xL+f*scale,y+5,xL+f*scale,y+25,colors.orange);
      label(ctx,'F',xL-f*scale-4,y+42,colors.orange);label(ctx,'F′',xL+f*scale-7,y+42,colors.orange);
      arrow(ctx,xO,y,xO,y-objectH,colors.blue,7);
      const topY=y-objectH;
      if(g===f) {
        line(ctx,xO,topY,xL,topY,colors.orange);arrow(ctx,xL,topY,w-24,topY,colors.orange,7);
        line(ctx,xO,topY,xL,y,colors.teal);line(ctx,xL,y,w-24,y+objectH*(w-24-xL)/(xL-xO),colors.teal);
        label(ctx,'Gegenstand',Math.max(8,xO-36),topY-10,colors.blue);
        label(ctx,'Sammellinse',xL-42,y+96,colors.teal);
        return 'g = f: Parallel einfallende Strahlen; das Bild liegt im Modell sehr weit entfernt.';
      }
      line(ctx,xO,topY,xL,topY,colors.orange);
      if(g>f) {
        line(ctx,xL,topY,imageX,y+imageH,colors.orange);
        line(ctx,xO,topY,imageX,y+imageH,colors.teal);
      } else {
        line(ctx,xL,topY,xL+f*scale,y,colors.orange);
        line(ctx,xL,topY,imageX,y-imageH,colors.orange,[5,4]);
        line(ctx,xO,topY,xL,y,colors.teal);
        line(ctx,xL,y,imageX,y-imageH,colors.teal,[5,4]);
      }
      if(virtual) {
        arrow(ctx,imageX,y,imageX,y-imageH,colors.orange,7);
      } else if(g>f) arrow(ctx,imageX,y,imageX,y+imageH,colors.orange,7);
      label(ctx,'Gegenstand',Math.max(8,xO-36),y-objectH-10,colors.blue);
      label(ctx,virtual?'virtuelles Bild':'reelles Bild',Math.min(w-112,imageX-44),virtual?y-imageH-12:y+imageH+23,colors.orange);
      label(ctx,'Sammellinse',xL-42,y+96,colors.teal);
      return virtual?'g < f · virtuelles, aufrechtes Bild; nicht auf einem Schirm auffangbar':`g > f · reelles, umgekehrtes Bild · Bildweite b ≈ ${german(b,1)} cm`;
    },
    animate:p=>10+50*p
  },
  erde: {
    label:'Lokale Sonnenzeit in h',min:0,max:24,step:.25,initial:12,frame:.5,
    draw(ctx,w,h,p,time) {
      const cx=w*.52,cy=h*.50,r=Math.min(w*.19,h*.32),angle=tau*time/24;
      arrow(ctx,18,cy,w*.25,cy,colors.orange,8);
      label(ctx,'Sonnenlicht',18,cy-14,colors.orange);
      circle(ctx,cx,cy,r,'#203d56');
      ctx.save();ctx.beginPath();ctx.arc(cx,cy,r,0,tau);ctx.clip();ctx.fillStyle='#7cc5a9';ctx.fillRect(cx-r,cy-r, r,2*r);
      ctx.fillStyle='#2c6076';ctx.beginPath();ctx.ellipse(cx-r*.35,cy-r*.12,r*.21,r*.12,-.3,0,tau);ctx.fill();
      ctx.beginPath();ctx.ellipse(cx-r*.42,cy+r*.35,r*.11,r*.18,.4,0,tau);ctx.fill();ctx.restore();
      ctx.beginPath();ctx.arc(cx,cy,r,0,tau);ctx.strokeStyle=colors.teal;ctx.lineWidth=2;ctx.stroke();
      line(ctx,cx,cy-r-13,cx,cy+r+13,colors.ink,[4,4]);
      const ox=cx+r*Math.cos(angle),oy=cy-r*Math.sin(angle);
      circle(ctx,ox,oy,7,colors.orange);arrow(ctx,cx+r+24,cy,cx+r+24,cy-r*.5,colors.teal,7);
      label(ctx,'Nacht',cx+r*.48,cy+7,'#fff');label(ctx,'Tag',cx-r*.75,cy+7,colors.ink);
      label(ctx,'Beobachtungsort',Math.min(w-145,ox+10),oy-10,colors.orange);
      return `${german(time,2)} h lokale Sonnenzeit · Tag und Nacht entstehen durch die Erdrotation; hier vereinfacht zur Tagundnachtgleiche`;
    },
    animate:p=>24*p
  },
  raumfahrt: {
    label:'Startgeschwindigkeit im Verhältnis zur Kreisbahngeschwindigkeit',min:.65,max:1.25,step:.01,initial:1,frame:.5,
    draw(ctx,w,h,p,ratio) {
      const mu=1,r0=1.55,dt=.025,period=tau*Math.sqrt(r0**3/mu),steps=Math.floor(period*p/dt);
      let x=-r0,y=0,vx=0,vy=ratio*Math.sqrt(mu/r0),hit=false;
      const trail=[[x,y]];
      for(let i=0;i<steps;i++) {
        let r=Math.hypot(x,y),ax=-mu*x/r**3,ay=-mu*y/r**3;
        vx+=ax*dt/2;vy+=ay*dt/2;x+=vx*dt;y+=vy*dt;
        r=Math.hypot(x,y);ax=-mu*x/r**3;ay=-mu*y/r**3;vx+=ax*dt/2;vy+=ay*dt/2;
        trail.push([x,y]);if(r<=1){hit=true;break;}
      }
      const maxRadius=3.7,scale=Math.min((w-120)/(2*maxRadius),(h-88)/(2*maxRadius)),cx=w*.50,cy=h*.52;
      circle(ctx,cx,cy,scale,'#2d6c84');
      circle(ctx,cx-scale*.34,cy-scale*.23,scale*.19,'#75ae8e');
      ctx.beginPath();ctx.arc(cx,cy,r0*scale,0,tau);ctx.strokeStyle='#a4c9bd';ctx.setLineDash([5,4]);ctx.stroke();ctx.setLineDash([]);
      ctx.beginPath();trail.forEach(([px,py],i)=>{const sx=cx+px*scale,sy=cy-py*scale;i?ctx.lineTo(sx,sy):ctx.moveTo(sx,sy);});ctx.strokeStyle=colors.orange;ctx.lineWidth=2.2;ctx.stroke();
      const [px,py]=trail[trail.length-1],sx=cx+px*scale,sy=cy-py*scale;
      circle(ctx,sx,sy,7,colors.orange);arrow(ctx,sx,sy,sx+(cx-sx)*.28,sy+(cy-sy)*.28,colors.orange,7);
      label(ctx,'Erde',cx-scale*.22,cy+scale*.78,'#fff');
      return hit?`v₀/vᶜ = ${german(ratio,2)} · Die berechnete Bahn schneidet die Erdoberfläche.`:`v₀/vᶜ = ${german(ratio,2)} · Ein Satellit fällt ständig zur Erde und verfehlt sie durch seine Seitwärtsbewegung.`;
    }
  },
  'mechanische-energie': {
    label:'Energieanteil, der am Ende durch Reibung in Wärme übergeht in %',min:0,max:50,step:1,initial:15,frame:.62,
    draw(ctx,w,h,p,lossMax) {
      const loss=lossMax*p, mechanical=100-loss, potential=mechanical*(1-p), kinetic=mechanical*p;
      const x0=w*.08,y0=h*.52,x1=w*.43,y1=h*.23;
      line(ctx,x0,y0,x1,y1,colors.ink);line(ctx,x1,y1,w*.54,y1,colors.ink);
      const cartX=x0+(x1-x0)*p,cartY=y0+(y1-y0)*p;
      ctx.fillStyle='#d7ebe5';ctx.strokeStyle=colors.teal;ctx.lineWidth=2;ctx.fillRect(cartX-15,cartY-18,30,18);ctx.strokeRect(cartX-15,cartY-18,30,18);
      circle(ctx,cartX-8,cartY+3,4,colors.ink);circle(ctx,cartX+8,cartY+3,4,colors.ink);
      const bars=[['Lageenergie',potential,colors.blue],['Bewegungsenergie',kinetic,colors.teal],['Wärme durch Reibung',loss,colors.orange]];
      const bx=w*.57,bw=w*.35,row=h*.18,barH=20,top=h*.22;
      bars.forEach(([name,value,color],i)=>{
        const y=top+i*row;
        label(ctx,name,bx,y,color);
        ctx.fillStyle='#e7efec';ctx.fillRect(bx,y+8,bw,barH);
        ctx.fillStyle=color;ctx.fillRect(bx,y+8,bw*value/100,barH);
        label(ctx,`${german(value,0)} %`,bx+bw+7,y+24);
      });
      return `Im Modell bleibt die Gesamtenergie 100 %: Lageenergie ${german(potential,0)} % + Bewegungsenergie ${german(kinetic,0)} % + Wärme ${german(loss,0)} %`;
    }
  }
};

function fit(canvas, draw) {
  const resize = () => {
    const {width,height} = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const scale = window.devicePixelRatio || 1;
    canvas.width = Math.round(width*scale);
    canvas.height = Math.round(height*scale);
    const ctx=canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(scale,0,0,scale,0,0);
    draw(ctx,width,height);
  };
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(resize).observe(canvas);
  else window.addEventListener('resize',resize);
  resize();
}

function mountSimulation(container, model) {
  let phase=0, frame=null, previous=null, painter;
  const canvas=node('canvas');
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label','Dynamische Darstellung des Modells');
  const status = node('p', '', 'muted');
  status.setAttribute('role','status');
  status.setAttribute('aria-live','polite');
  function update() { if (painter) painter(); }
  function stop() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame=null;
    previous=null;
    play.textContent=phase>=1?'Erneut abspielen':phase?'Weiter':'Abspielen';
  }
  const [parameterLabel,parameter]=labeledInput(model.label,'input',{
    type:'range',min:model.min,max:model.max,step:model.step,value:model.initial
  });
  const [phaseLabel,position]=labeledInput('Animationsfortschritt in %','input',{
    type:'range',min:0,max:100,step:1,value:0
  });
  const choiceControls=(model.choices||[]).map(choice=>{
    const [choiceLabel,select]=labeledInput(choice.label,'select',{});
    for(const [value,text] of choice.options){
      const option=node('option',text);option.value=value;select.append(option);
    }
    select.value=choice.initial;
    select.addEventListener('change',update);
    return {label:choiceLabel,select};
  });
  const reading=node('output',' · '+ german(model.initial));
  parameterLabel.insertBefore(reading,parameter);
  function setPhase(value) {
    phase=value;
    position.value=String(Math.round(100*phase));
    if(model.animate) parameter.value=String(model.animate(phase));
    reading.textContent=' · '+german(Number(parameter.value));
    update();
  }
  function tick(now) {
    const elapsed=previous===null?0:Math.min(now-previous,100);
    previous=now;
    setPhase(Math.min(1,phase+elapsed/5200));
    if (phase===1) stop();
    else frame=requestAnimationFrame(tick);
  }
  const play=button('Abspielen',()=>{
    if(frame!==null){stop();return;}
    if(phase===1)setPhase(0);
    play.textContent='Pause';
    frame=requestAnimationFrame(tick);
  });
  const reset=button('Zurücksetzen',()=>{
    setPhase(0);
    parameter.value=String(model.initial);
    reading.textContent=' · '+german(model.initial);
    stop();
    update();
  },true);
  parameter.addEventListener('input',()=>{
    stop();
    reading.textContent=' · '+german(Number(parameter.value));
    update();
  });
  position.addEventListener('input',()=>{
    setPhase(Number(position.value)/100);
    stop();
  });
  const controls=node('div','','controls');
  controls.append(parameterLabel,phaseLabel,...choiceControls.map(control=>control.label));
  const actions=node('div','','controls');
  actions.append(play,reset);
  container.append(controls,canvas,actions,status);
  fit(canvas,(ctx,w,h)=>{
    painter=()=>{
      ctx.clearRect(0,0,w,h);
      status.textContent=model.draw(ctx,w,h,phase,Number(parameter.value),...choiceControls.map(control=>control.select.value));
    };
    painter();
  });
}

function mountDiagramToggle(toggle) {
  const diagram=document.getElementById(toggle.getAttribute('aria-controls'));
  if(!diagram)return;
  const boxes=[...diagram.querySelectorAll('details')];
  if(!boxes.length)return;
  function update(){toggle.textContent=boxes.every(box=>box.open)?'Alle Erklärungen schließen':'Alle Erklärungen öffnen';}
  toggle.addEventListener('click',()=>{const open=boxes.some(box=>!box.open);boxes.forEach(box=>{box.open=open;});update();});
  boxes.forEach(box=>box.addEventListener('toggle',update));
  toggle.hidden=false;update();
}

for (const sketch of document.querySelectorAll('canvas.sketch')) {
  const model=models[sketch.dataset.model];
  fit(sketch,(ctx,w,h)=>model.draw(ctx,w,h,model.frame,model.initial));
}
for (const container of document.querySelectorAll('.sim')) mountSimulation(container,models[container.dataset.model]);
for (const container of document.querySelectorAll('.quiz')) mountQuiz(container);
for (const container of document.querySelectorAll('.protocol')) mountProtocol(container);
for (const toggle of document.querySelectorAll('[data-diagram-toggle]')) mountDiagramToggle(toggle);
