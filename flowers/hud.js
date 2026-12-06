(() => {
    'use strict';
    const copy = {
      en: {
        p1:'Player 1 · A',p2:'Player 2 · A',together:'Bee and butterfly landed together!',replay:'Wake flowers again · B',replayHelp:'Wake the three flowers again. Your secret orchid stays in the garden.',mute:'Mute sound',unmute:'Turn sound on',by:'Ciccio & Ada’s',title:'Flower Garden',worlds:'Worlds',pause:'Pause',pausedTitle:'Garden paused',resume:'Keep flying',start:'Fly in',bee:'Bee',butterfly:'Butterfly',swap:'Swap roles',trail:'Petal trail · X',peek:'See the shapes · X',again:'New petal trail · X',team:'Garden controls',canvas:'Fly among the flowers',welcome:'Wake the garden',quest:'Waterfall flowers',trailTitle:'Secret orchid trail',finished:'The giant bloom',found:'Hidden orchid',ready:'Three sleepy flowers are waiting by the waterfall.',flowers:'Fly to a sleepy flower and land to wake it.',handoff:'Pollen shared! Carry the golden glow to a sleepy flower.',bloom:'The petals are opening!',giant:'The giant flower is open. Both friends can land on it.',remember:'Remember these shapes, then visit the matching flowers.',follow:'Find each shape in order. Press X to peek again.',retry:'Try the first shape again. Press X for a peek.',secret:'You found the hidden orchid! Land on it together.',paused:'Press Menu or choose Keep flying to return.',explore:'Explore the flowers together or try the petal trail.',helper:'Garden helper',controller:'Controller',keyboard:'Keyboard',touch:'Touch',you:'You',join:'Press A on each controller to join. Use the left stick to fly and Y to swap.',move:'Use the left stick, arrow keys, or tap a flower to fly. Press A on a second controller to join.',pads:'Left sticks to fly. Y swaps roles. Menu pauses.',blooms:'Flowers awake',circle:'circle',diamond:'diamond',star:'star',covered:'hidden',shape:'Trail',complete:'found'
      },
      es: {
        p1:'Jugador 1 · A',p2:'Jugador 2 · A',together:'¡La abeja y la mariposa aterrizaron juntas!',replay:'Despertar las flores · B',replayHelp:'Despierta de nuevo las tres flores. La orquídea que ya encontraste se queda en el jardín.',mute:'Silenciar',unmute:'Activar sonido',by:'De Ciccio y Ada',title:'Jardín de flores',worlds:'Mundos',pause:'Pausa',pausedTitle:'Jardín en pausa',resume:'Seguir volando',start:'Volar al jardín',bee:'Abeja',butterfly:'Mariposa',swap:'Cambiar papeles',trail:'Senda de pétalos · X',peek:'Ver las formas · X',again:'Otra senda · X',team:'Controles del jardín',canvas:'Vuela entre las flores',welcome:'Despierta el jardín',quest:'Flores de la cascada',trailTitle:'La orquídea secreta',finished:'La flor gigante',found:'Orquídea escondida',ready:'Tres flores duermen junto a la cascada.',flowers:'Vuela hasta una flor dormida y pósate para despertarla.',handoff:'¡Polen compartido! Lleva el brillo dorado a una flor dormida.',bloom:'¡Se abren los pétalos!',giant:'¡Se abrió la flor gigante! Pueden posarse juntos.',remember:'Recuerda las formas y visita las flores en ese orden.',follow:'Busca cada forma en orden. Pulsa X para volver a verlas.',retry:'Prueba la primera forma otra vez. Pulsa X para verla.',secret:'¡Encontraron la orquídea secreta! Pueden posarse juntos.',paused:'Pulsa Menú o Seguir volando para volver.',explore:'Exploren el jardín o prueben la senda de pétalos.',helper:'Ayudante',controller:'Mando',keyboard:'Teclado',touch:'Táctil',you:'Tú',join:'Pulsa A en cada mando para unirte. Usa la palanca izquierda para volar e Y para cambiar.',move:'Mueve la palanca, usa las flechas o toca una flor. Pulsa A en otro mando para unirte.',pads:'Usa la palanca izquierda. Y cambia los papeles. Menú pone el juego en pausa.',blooms:'Flores despiertas',circle:'círculo',diamond:'rombo',star:'estrella',covered:'oculta',shape:'Senda',complete:'encontrada'
      },
      nl: {
        p1:'Speler 1 · A',p2:'Speler 2 · A',together:'De bij en de vlinder zijn samen geland!',replay:'Wek de bloemen weer · B',replayHelp:'Maak de drie bloemen opnieuw wakker. Een gevonden orchidee blijft in de tuin.',mute:'Geluid uitzetten',unmute:'Geluid aanzetten',by:'Van Ciccio en Ada',title:'Bloementuin',worlds:'Werelden',pause:'Pauze',pausedTitle:'Tuin gepauzeerd',resume:'Vlieg verder',start:'Vlieg de tuin in',bee:'Bij',butterfly:'Vlinder',swap:'Wissel van rol',trail:'Blaadjespad · X',peek:'Bekijk de vormen · X',again:'Nieuw pad · X',team:'Spelbesturing',canvas:'Vlieg tussen de bloemen',welcome:'Maak de tuin wakker',quest:'Watervalbloemen',trailTitle:'Het geheime bloemenpad',finished:'De reuzenbloem',found:'Verborgen orchidee',ready:'Drie bloemen slapen bij de waterval.',flowers:'Vlieg naar een slapende bloem en land erop.',handoff:'Stuifmeel gedeeld! Breng de gouden gloed naar een slapende bloem.',bloom:'De bloemblaadjes gaan open!',giant:'De reuzenbloem is open. Jullie kunnen er samen op landen.',remember:'Onthoud de vormen en vlieg in die volgorde naar de bloemen.',follow:'Zoek de vormen op volgorde. Druk op X om nog eens te kijken.',retry:'Probeer de eerste vorm nog eens. Kijk met X.',secret:'Jullie hebben de geheime orchidee gevonden! Land er samen op.',paused:'Druk op Menu of kies Vlieg verder.',explore:'Vlieg samen rond of begin aan het blaadjespad.',helper:'Tuinhulpje',controller:'Controller',keyboard:'Toetsenbord',touch:'Aanraken',you:'Jij',join:'Druk op A op elke controller om mee te doen. Vlieg met de linker stick en wissel met Y.',move:'Vlieg met de stick, de pijltjes of tik op een bloem. Druk op A op een tweede controller om mee te doen.',pads:'Vlieg met de linker sticks. Wissel met Y. Pauzeer met Menu.',blooms:'Bloemen wakker',circle:'cirkel',diamond:'ruit',star:'ster',covered:'verborgen',shape:'Pad',complete:'gevonden'
      },
      pl: {
        p1:'Gracz 1 · A',p2:'Gracz 2 · A',together:'Pszczoła i motyl wylądowali razem!',replay:'Zbudź kwiaty ponownie · B',replayHelp:'Obudź ponownie trzy kwiaty. Odkryta orchidea pozostanie w ogrodzie.',mute:'Wycisz dźwięk',unmute:'Włącz dźwięk',by:'Ciccio i Ada',title:'Kwiatowy ogród',worlds:'Światy',pause:'Pauza',pausedTitle:'Przerwa w ogrodzie',resume:'Leć dalej',start:'Leć do ogrodu',bee:'Pszczoła',butterfly:'Motyl',swap:'Zamieńcie się',trail:'Szlak płatków · X',peek:'Pokaż kształty · X',again:'Nowy szlak · X',team:'Sterowanie',canvas:'Lataj między kwiatami',welcome:'Obudź ogród',quest:'Kwiaty przy wodospadzie',trailTitle:'Szlak sekretnej orchidei',finished:'Olbrzymi kwiat',found:'Ukryta orchidea',ready:'Przy wodospadzie śpią trzy kwiaty.',flowers:'Podleć do śpiącego kwiatu i usiądź na nim, żeby go obudzić.',handoff:'Pyłek przekazany! Zanieś złoty blask do śpiącego kwiatu.',bloom:'Płatki się otwierają!',giant:'Olbrzymi kwiat się otworzył. Możecie na nim usiąść razem.',remember:'Zapamiętaj kształty i odwiedź kwiaty w tej kolejności.',follow:'Znajdź kształty po kolei. Naciśnij X, żeby znów je zobaczyć.',retry:'Spróbuj od pierwszego kształtu. Naciśnij X, żeby podejrzeć.',secret:'Oto ukryta orchidea! Usiądźcie na niej razem.',paused:'Naciśnij Menu lub wybierz Leć dalej.',explore:'Zwiedzajcie ogród albo poszukajcie szlaku płatków.',helper:'Pomocnik',controller:'Pad',keyboard:'Klawiatura',touch:'Dotyk',you:'Ty',join:'Naciśnijcie A na obu padach, żeby dołączyć. Lewy drążek steruje lotem, a Y zamienia role.',move:'Steruj drążkiem, strzałkami lub dotknij kwiatu. Naciśnij A na drugim padzie, żeby dołączyć.',pads:'Latajcie lewymi drążkami. Y zamienia role. Menu włącza pauzę.',blooms:'Obudzone kwiaty',circle:'koło',diamond:'romb',star:'gwiazda',covered:'ukryty',shape:'Szlak',complete:'znaleziony'
      }
    };
    const locales = navigator.languages?.length ? navigator.languages : [navigator.language];
    const settings = {en:['Listen again','Language'], es:['Escuchar otra vez','Idioma'], nl:['Luister nog eens','Taal'], pl:['Posłuchaj jeszcze raz','Język']};
    for(const [key,[listen,language]] of Object.entries(settings))Object.assign(copy[key],{listen,language});
    const places={en:['Lily pond','Orchid grove'],es:['Estanque de nenúfares','Jardín de orquídeas'],nl:['Lelievijver','Orchideeëntuin'],pl:['Staw z liliami','Ogród storczyków']};
    const automatic = locales.map(value => String(value).toLowerCase().split('-')[0]).find(key => Object.hasOwn(copy,key)) || 'es';
    let lang=automatic;
    try{const saved=localStorage.getItem('ciccio.flower.garden.v1.lang');if(copy[saved])lang=saved;}catch{}
    let t, lastState;
    function applyLanguage() {
    document.documentElement.lang=lang;
    t=copy[lang];
    document.querySelectorAll('[data-t]').forEach(node => { node.textContent = t[node.dataset.t]; });

    get('garden').setAttribute('aria-label', t.canvas);
    get('worlds').setAttribute('aria-label', t.worlds);
    get('pause').setAttribute('aria-label', t.pause);
    get('replay').title=t.replayHelp;
    document.querySelector('.side').setAttribute('aria-label', t.team);
    get('listen').title=t.listen+' · LB / H';
    get('language').value=lang;get('language').setAttribute('aria-label',t.language);
    }
    const get = id => document.getElementById(id);
    const setText = (node,value) => { if (node.textContent !== value) node.textContent = value; };
    applyLanguage();
    get('language').addEventListener('change',()=>{
      lang=get('language').value;
      try{localStorage.setItem('ciccio.flower.garden.v1.lang',lang);}catch{}
      applyLanguage();previousTrail='';
      window.dispatchEvent(new CustomEvent('garden:action',{detail:'language'}));
      draw(lastState||initial);
    });
    function icon(name){
      const ns = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(ns,'svg'), use = document.createElementNS(ns,'use');
      svg.setAttribute('class','icon');svg.setAttribute('aria-hidden','true');use.setAttribute('href','#i-'+name);
      svg.append(use);return svg;
    }
    const progress = get('progress'), trailSeq = get('trail-sequence');
    for(let i=0;i<3;i++){const item=document.createElement('span');item.className='petal-token';item.append(icon('flower'));progress.append(item);}
    let previousTrail = '';
    function renderTrail(state){
      const sequence = Array.isArray(state.trail) ? state.trail : [];
      trailSeq.hidden = !state.challenge || !sequence.length;
      const signature = JSON.stringify([sequence,state.trailStep,state.hideTrail,trailSeq.hidden]);
      if(signature===previousTrail)return;
      previousTrail=signature;trailSeq.replaceChildren();
      sequence.forEach((shape,i)=>{
        const done = i < (state.trailStep || 0);
        const hidden = state.hideTrail && !done;
        const chip=document.createElement('span');chip.className='trail-piece'+(done?' complete':'')+(hidden?' masked':'');
        chip.setAttribute('role','img');
        chip.setAttribute('aria-label',hidden?t.covered:(t[shape]||shape)+(done?' · '+t.complete:''));
        if(hidden)chip.textContent='?';else chip.append(icon(done?'tick':shape));
        trailSeq.append(chip);
      });
      trailSeq.setAttribute('aria-label',t.shape);
    }
    const initial = {started:false,roles:['helper','helper'],message:'ready',bloomed:0};
    const levels={
      en:['Level 1 · Waterfall','Level 2 · Ada’s flower beds','Flower beds','X selects a tool. A uses it. On a keyboard use X and Space. RB or 2 changes levels.'],
      es:['Nivel 1 · Cascada','Nivel 2 · El jardín de Ada','El jardín de Ada','Elige con X y usa A. En el teclado usa X y espacio. Cambia de nivel con RB o 2.'],
      nl:['Niveau 1 · Waterval','Niveau 2 · Ada’s bloembedden','Ada’s bloembedden','Kies met X en gebruik A. Op het toetsenbord gebruik je X en spatie. Wissel van niveau met RB of 2.'],
      pl:['Poziom 1 · Wodospad','Poziom 2 · Grządki Ady','Grządki Ady','Wybierz narzędzie iksem i użyj go przyciskiem A. Na klawiaturze użyj X i spacji. RB lub 2 zmienia poziom.']
    };
    function draw(state){
      lastState=state;
      const started=!!state.started, showChallenge=!!state.challenge;
      const title=!started?'welcome':showChallenge?'trailTitle':state.message==='secret'?'found':state.giant?'finished':'quest';
      setText(get('quest-title'),started && state.region && !showChallenge ? places[lang][state.region-1] : t[title]);
      setText(get('status'),t[state.message] || window.GardenGuide?.text(state.message) || t[started?'flowers':'ready']);
      const soundLabel = state.muted ? t.unmute : t.mute;
      get('sound').setAttribute('aria-label',soundLabel);get('sound').setAttribute('title',soundLabel);get('sound').setAttribute('aria-pressed',String(!state.muted));
      get('sound-icon').setAttribute('href',state.muted?'#i-mute':'#i-sound');
      get('listen').hidden=!!state.paused; get('listen').disabled=!!state.muted;
      get('start').hidden=started;get('pause').hidden=!started;get('overlay').hidden=!state.paused;
      get('tools').hidden=!started || !!state.paused;get('replay').hidden=!state.giant || showChallenge;
      setText(get('trail-label'),t[showChallenge?'peek':state.secret?'again':'trail']);
      progress.hidden=!started || showChallenge;
      const total=state.region?2:3;
      const count=state.region ? state.wild.slice((state.region-1)*2,state.region*2).filter(Boolean).length : state.bloomed||0;
      progress.setAttribute('role','img');progress.setAttribute('aria-label',t.blooms+' '+count+'/'+total);
      Array.from(progress.children).forEach((item,i)=>{item.hidden=i>=total;item.classList.toggle('done',i<count);});
      const tending=state.level===2;
      get('level').hidden=!!state.paused;
      setText(get('level-label'),levels[lang][tending?0:1]+' · RB');
      if(tending){
        setText(get('quest-title'),levels[lang][2]);
        get('tools').hidden=true;progress.hidden=false;
        progress.setAttribute('aria-label',t.blooms+' '+state.careCount+'/3');
        Array.from(progress.children).forEach((el,i)=>{el.hidden=false;el.classList.toggle('done',i<state.careCount);});
      }
      renderTrail(tending?{challenge:false}:state);
      [0,1].forEach(i=>{
        const role=state.roles?.[i] || 'helper';
        const number=state.padNumbers?.[i];
        const label=!started && role==='helper' ? t[i===(state.firstSeat||0)?'p1':'p2'] : (t[role]||t.helper)+(role==='controller'&&number?' '+number:'');
        setText(get('role'+i),label);
      });
      setText(get('hint-text'),tending?levels[lang][3]:t[state.joins>=2?'pads':started?'move':'join']);
      if(!get('overlay').hidden && get('overlay').dataset.active!=='yes'){
        get('overlay').dataset.active='yes';get('resume').focus({preventScroll:true});
      } else if(get('overlay').hidden && get('overlay').dataset.active==='yes'){
        get('overlay').dataset.active='';get('garden').focus({preventScroll:true});
      }
    }
    ['start','swap','trail','pause','resume','sound','replay','listen','level'].forEach(id=>get(id).addEventListener('click',()=>{
      window.dispatchEvent(new CustomEvent('garden:action',{detail:id}));
      if(id!=='pause')get('garden').focus({preventScroll:true});
    }));
    window.addEventListener('garden:hud',e=>draw(e.detail || initial));
    draw(initial);
  })();
