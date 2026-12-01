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
    label:'Kantenlänge in cm', min:1, max:6, step:.1, initial:3, frame:.55,
    draw(ctx,w,h,t,a) {
      const side = Math.min(h * .62, w * .56) * a / 6;
      const x = w * .5 - side * .5, y = h * .45 - side * .5, d = side * .22;
      ctx.fillStyle = colors.pale;
      ctx.fillRect(x,y,side,side);
      ctx.strokeStyle = colors.teal;
      ctx.strokeRect(x,y,side,side);
      line(ctx,x,y,x+d,y-d); line(ctx,x+d,y-d,x+side+d,y-d);
      line(ctx,x+side+d,y-d,x+side+d,y+side-d);
      line(ctx,x+side+d,y+side-d,x+side,y+side);
      line(ctx,x+side,y,x+side+d,y-d);
      label(ctx,`V = ${german(a ** 3)} cm³`, 18, h - 43);
      label(ctx,`m = ${german(2.7 * a ** 3)} g`, 18, h - 19, colors.orange);
      return `ρ = 2,7 g/cm³ · V = ${german(a ** 3)} cm³ · m = ${german(2.7 * a ** 3)} g`;
    },
    animate: p => 1 + (1 - Math.cos(tau * p)) * 2.5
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
  const [phaseLabel,position]=labeledInput('Zeitposition','input',{
    type:'range',min:0,max:1000,value:0
  });
  const reading=node('output',' · '+ german(model.initial));
  parameterLabel.insertBefore(reading,parameter);
  function setPhase(value) {
    phase=value;
    position.value=String(Math.round(1000*phase));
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
    setPhase(Number(position.value)/1000);
    stop();
  });
  const controls=node('div','','controls');
  controls.append(parameterLabel,phaseLabel);
  const actions=node('div','','controls');
  actions.append(play,reset);
  container.append(controls,canvas,actions,status);
  fit(canvas,(ctx,w,h)=>{
    painter=()=>{
      ctx.clearRect(0,0,w,h);
      status.textContent=model.draw(ctx,w,h,phase,Number(parameter.value));
    };
    painter();
  });
}

for (const sketch of document.querySelectorAll('canvas.sketch')) {
  const model=models[sketch.dataset.model];
  fit(sketch,(ctx,w,h)=>model.draw(ctx,w,h,model.frame,model.initial));
}
for (const container of document.querySelectorAll('.sim')) mountSimulation(container,models[container.dataset.model]);
for (const container of document.querySelectorAll('.quiz')) mountQuiz(container);
for (const container of document.querySelectorAll('.protocol')) mountProtocol(container);
