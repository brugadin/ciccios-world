/* Recordings travel inside the page. Only the selected language is decoded. */
(() => {
  const recordings = {"en": "{{en.mp3}}", "es": "{{es.mp3}}", "nl": "{{nl.mp3}}", "pl": "{{pl.mp3}}"};
  const timings = {"en": {"ready": [0.0, 4.544], "pad": [4.764, 3.1941], "touch": [8.1781, 2.4747], "keyboard": [10.8727, 1.6388], "flowers": [12.7316, 3.584], "bloom": [16.5356, 2.2982], "giant": [19.0538, 3.6693], "together": [22.9432, 3.2427], "east": [26.4058, 2.7343], "pond": [29.3601, 2.2876], "groveNext": [31.8677, 3.1147], "grove": [35.2024, 2.751], "done": [38.1734, 4.16], "remember": [42.5534, 1.2465], "follow": [44.0199, 3.3707], "retry": [47.6105, 1.1674], "circle": [48.998, 0.6935], "diamond": [49.9114, 0.7677], "star": [50.8991, 0.6842], "secret": [51.8032, 3.7333], "both": [55.7566, 3.0293], "waterfall": [59.0059, 1.1495], "nursery": [60.3755, 7.04], "litter": [67.6355, 2.1513], "seed": [70.0067, 1.6898], "water": [71.9166, 1.9083], "sun": [74.0449, 2.944], "grow": [77.2089, 2.3035], "gust": [79.7324, 3.392], "bouquet": [83.3444, 4.2667]}, "es": {"ready": [0.0, 5.3174], "pad": [5.5374, 5.9675], "touch": [11.7249, 2.3568], "keyboard": [14.3017, 2.0085], "flowers": [16.5302, 4.0952], "bloom": [20.8454, 4.168], "giant": [25.2334, 4.911], "together": [30.3644, 4.7592], "east": [35.3437, 4.4234], "pond": [39.9871, 5.2477], "groveNext": [45.4548, 4.7949], "grove": [50.4697, 4.9226], "done": [55.6123, 6.8499], "remember": [62.6822, 1.6951], "follow": [64.5973, 3.8661], "retry": [68.6834, 2.5078], "circle": [71.4112, 1.637], "diamond": [73.2682, 1.281], "star": [74.7691, 0.7546], "secret": [75.7438, 4.2144], "both": [80.1782, 4.3073], "waterfall": [84.7055, 2.322], "nursery": [87.2475, 8.3824], "litter": [95.8499, 4.6672], "seed": [100.7371, 3.0999], "water": [104.057, 3.7268], "sun": [108.0038, 3.4017], "grow": [111.6255, 4.0054], "gust": [115.8509, 5.6889], "bouquet": [121.7598, 5.863]}, "nl": {"ready": [0.0, 5.7299], "pad": [5.9499, 4.9538], "touch": [11.1238, 2.3932], "keyboard": [13.737, 1.854], "flowers": [15.8109, 4.8865], "bloom": [20.9175, 4.4429], "giant": [25.5804, 4.6364], "together": [30.4368, 5.0154], "east": [35.6722, 3.733], "pond": [39.6251, 5.4279], "groveNext": [45.2731, 5.1271], "grove": [50.6201, 5.6192], "done": [56.4593, 6.3136], "remember": [62.9929, 1.8953], "follow": [65.1082, 3.2132], "retry": [68.5414, 3.241], "circle": [72.0024, 0.7737], "diamond": [72.9961, 0.6535], "star": [73.8696, 0.7421], "secret": [74.8317, 4.8485], "both": [79.9002, 4.4204], "waterfall": [84.5406, 1.8075], "nursery": [86.5681, 9.5903], "litter": [96.3784, 4.468], "seed": [101.0663, 2.0742], "water": [103.3606, 3.7641], "sun": [107.3447, 3.4411], "grow": [111.0058, 3.9346], "gust": [115.1603, 6.6738], "bouquet": [122.0541, 6.6951]}, "pl": {"ready": [0.0, 4.3035], "pad": [4.5235, 4.4688], "touch": [9.2122, 2.8533], "keyboard": [12.2856, 1.9273], "flowers": [14.4328, 4.4922], "bloom": [19.1451, 3.6074], "giant": [22.9725, 3.8566], "together": [27.049, 5.0873], "east": [32.3564, 3.376], "pond": [35.9524, 3.9358], "groveNext": [40.1082, 3.9546], "grove": [44.2828, 4.4733], "done": [48.9761, 6.339], "remember": [55.5351, 1.6689], "follow": [57.4241, 3.1173], "retry": [60.7614, 2.2287], "circle": [63.21, 0.4702], "diamond": [63.9002, 0.5108], "star": [64.6311, 0.6874], "secret": [65.5385, 2.9393], "both": [68.6978, 3.9795], "waterfall": [72.8973, 2.0391], "nursery": [75.1564, 8.0841], "litter": [83.4605, 3.1273], "seed": [86.8078, 1.9741], "water": [89.0019, 2.5015], "sun": [91.7234, 3.528], "grow": [95.4714, 2.9722], "gust": [98.6635, 5.6214], "bouquet": [104.5049, 4.1599]}};
  const lines = {"en": {"ready": "Come fly in the flower garden. Tap the play arrow. On a controller, press A.", "pad": "Fly with the left stick. Want to join a friend? Press A.", "touch": "Tap a flower. Your wings will take you there.", "keyboard": "Use the arrow keys to fly.", "flowers": "See that glowing bud? Land there. Watch the petals unfold.", "bloom": "There it is! Can you find another glowing bud?", "giant": "Look by the waterfall. That giant flower has room for both of you!", "together": "A perfect landing. Fly right and look for the lily pond.", "east": "Fly right, past the waterfall, to the lily pond.", "pond": "Water lilies! Land on the two that glow.", "groveNext": "Both lilies are open. Fly right to find the orchids.", "grove": "Under the arch! Can you land on both glowing buds?", "done": "You woke the whole garden. Tap the leaf, or press X, for a secret trail.", "remember": "Listen for the shapes.", "follow": "Now fly to those shapes in the same order, by the waterfall.", "retry": "Let's hear them again.", "circle": "Circle.", "diamond": "Diamond.", "star": "Star.", "secret": "There's the secret orchid! Look closely. Can you spot a ladybug?", "both": "Two pairs of wings! You can each pick a place to explore.", "waterfall": "Back at the waterfall.", "nursery": "See the picture above the soil? Pick the matching tool, then tap the bed. On a controller, choose with X and help with A.", "litter": "Pick up the rubbish so the roots have room.", "seed": "Tuck a seed into the clean soil.", "water": "Thirsty roots. Give them a drink.", "sun": "Slide that big leaf aside. Let the sunshine in.", "grow": "It's growing. How are your other plants doing?", "gust": "The wind blew rubbish onto every bed. Pick it up at each one.", "bouquet": "You grew these! A hibiscus, an orchid, and a bird of paradise. What a garden."}, "es": {"ready": "¡Bienvenidos al jardín! Toca la flecha para jugar, o pulsa A en tu mando.", "pad": "Mueve la palanca izquierda para volar. Tu compañero puede pulsar A para jugar.", "touch": "Toca una flor para volar hasta ella.", "keyboard": "Usa las flechas para volar.", "flowers": "¿Ves el capullo que brilla? Párate encima y espera a que se abra.", "bloom": "¡Despertaste una flor! Busca otro capullo que brille.", "giant": "¡Se abrió la flor gigante junto a la cascada! Párense juntos sobre ella.", "together": "¡Aterrizaron juntos! Vuelen a la derecha para encontrar el estanque.", "east": "Vuela a la derecha, más allá de la cascada, hasta el estanque.", "pond": "¡Llegaste al estanque! Párate sobre cada uno de los dos nenúfares brillantes.", "groveNext": "¡Se abrieron los dos nenúfares! Vuela a la derecha, hasta las orquídeas.", "grove": "¡Un jardín de orquídeas! Párate en los dos capullos brillantes bajo el arco.", "done": "¡Mira cuántas flores despertaste! Pulsa equis o toca la hoja para seguir una senda secreta.", "remember": "Escucha las formas.", "follow": "Ahora visita esas formas en orden, junto a la cascada.", "retry": "Otra vez. Escucha.", "circle": "Círculo.", "diamond": "Rombo.", "star": "Estrella.", "secret": "¡Encontraste la orquídea secreta! ¿Ves la mariquita?", "both": "¡Los dos están volando! Cada uno puede explorar el jardín.", "waterfall": "Ya estás de vuelta en la cascada.", "nursery": "Elige la herramienta del dibujo. Toca la herramienta y luego la tierra. Con el mando, elige con equis y ayuda con A.", "litter": "Recoge la basura. Las raíces necesitan tierra limpia.", "seed": "Planta una semilla en la tierra limpia.", "water": "La tierra está seca. Riega las raíces.", "sun": "Aparta la hoja grande para que la planta reciba luz.", "grow": "¡Está creciendo! Mira cómo van las otras plantas.", "gust": "¡Qué viento! Volvió la basura. Recógela para que la flor siga creciendo.", "bouquet": "¡Cultivaste un jardín entero! ¡Mira el hibisco, la orquídea y el ave del paraíso!"}, "nl": {"ready": "Welkom in de bloementuin! Tik op de pijl, of druk op A op je controller.", "pad": "Vlieg met de linker stick. Je vriendje kan op A drukken om mee te doen.", "touch": "Tik op een bloem om ernaartoe te vliegen.", "keyboard": "Vlieg met de pijltjestoetsen.", "flowers": "Zie je de knop die licht geeft? Land erop en wacht tot de bloem opengaat.", "bloom": "De bloem is wakker! Zoek nog een knop die licht geeft.", "giant": "De reuzenbloem bij de waterval is open. Land er samen op!", "together": "Jullie zijn samen geland! Vlieg naar rechts, naar de lelievijver.", "east": "Vlieg naar rechts, langs de waterval, naar de lelievijver.", "pond": "Daar is de lelievijver! Land op allebei de waterlelies die licht geven.", "groveNext": "Allebei de lelies zijn open! Vlieg naar rechts, naar de orchideeën.", "grove": "Een tuin vol orchideeën! Land op de twee lichtgevende knoppen onder de boog.", "done": "Kijk eens hoeveel bloemen er bloeien! Druk op de X of tik op het blaadje voor een geheim pad.", "remember": "Luister naar de vormen.", "follow": "Vlieg nu bij de waterval in die volgorde naar de vormen.", "retry": "Probeer het nog eens. Luister maar.", "circle": "Cirkel.", "diamond": "Ruit.", "star": "Ster.", "secret": "Je hebt de geheime orchidee gevonden! Zie je het lieveheersbeestje?", "both": "Jullie vliegen allebei! Ieder mag zelf op ontdekking gaan.", "waterfall": "Je bent terug bij de waterval.", "nursery": "Kies hetzelfde gereedschap als op het plaatje. Tik erop en dan op de aarde. Op je controller kies je met X en help je met A.", "litter": "Ruim het afval op. Wortels hebben schone grond nodig.", "seed": "Plant een zaadje in de schone aarde.", "water": "De grond is droog. Geef de wortels water.", "sun": "Schuif het grote blad opzij zodat de plant zonlicht krijgt.", "grow": "Het groeit! Kijk intussen bij de andere bloembedden.", "gust": "Woei! Er is afval teruggewaaid. Ruim het op, dan groeit de bloem verder.", "bouquet": "Jullie tuin staat in bloei! Kijk naar de hibiscus, de orchidee en de paradijsvogelbloem!"}, "pl": {"ready": "Witajcie w ogrodzie! Dotknij strzałki albo naciśnij A na padzie.", "pad": "Lataj lewym drążkiem. Drugi gracz może dołączyć, naciskając A.", "touch": "Dotknij kwiatu, żeby do niego polecieć.", "keyboard": "Lataj za pomocą strzałek.", "flowers": "Widzisz świecący pączek? Usiądź na nim i poczekaj, aż rozkwitnie.", "bloom": "Kwiat się obudził! Poszukaj kolejnego świecącego pączka.", "giant": "Przy wodospadzie rozkwitł wielki kwiat. Usiądźcie na nim razem!", "together": "Udało się wam razem wylądować! Polećcie w prawo, do stawu z liliami.", "east": "Leć w prawo, za wodospad, aż do stawu z liliami.", "pond": "Oto staw z liliami! Usiądź kolejno na obu świecących liliach.", "groveNext": "Obie lilie zakwitły! Leć dalej w prawo, do storczyków.", "grove": "Ogród storczyków! Usiądź na obu świecących pączkach pod łukiem.", "done": "Spójrz, ile kwiatów rozkwitło! Naciśnij iks albo dotknij listka, żeby odkryć tajny szlak.", "remember": "Posłuchaj nazw kształtów.", "follow": "Teraz odwiedź te kształty po kolei przy wodospadzie.", "retry": "Spróbujmy jeszcze raz. Posłuchaj.", "circle": "Koło.", "diamond": "Romb.", "star": "Gwiazda.", "secret": "Tajemniczy storczyk! Widzisz na nim biedronkę?", "both": "Już oboje latacie! Każde z was może zwiedzać ogród.", "waterfall": "Znowu jesteś przy wodospadzie.", "nursery": "Wybierz narzędzie z obrazka. Dotknij narzędzia, a potem grządki. Na padzie wybierz narzędzie iksem i użyj go przyciskiem A.", "litter": "Zbierz śmieci. Korzenie potrzebują czystej ziemi.", "seed": "Posadź nasionko w czystej ziemi.", "water": "Ziemia jest sucha. Podlej korzenie.", "sun": "Odsuń wielki liść, żeby do roślinki dotarło słońce.", "grow": "Rośnie! Zajrzyj teraz do innych grządek.", "gust": "Ale wiatr! Znów przyniósł śmieci. Posprzątaj, żeby kwiat mógł dalej rosnąć.", "bouquet": "Cały ogród rozkwitł! Spójrz na hibiskus, storczyk i strelicję!"}};
  let ctx, decoded, loadedLanguage, active=null, latest=[], muted=false, held=false, serial=0;
  let language=document.documentElement.lang;
  const celebrations = new Set(['bloom','giant','secret','done','bouquet']);
  function voiceRate(key) {
    return language === 'en' && celebrations.has(key) ? 1.055 : 1;
  }
  function stop() {
    serial++;
    if(active) { try {active.stop();} catch {} active=null; }
  }
  function load() {
    if(loadedLanguage===language && decoded)return decoded;
    const bytes=Uint8Array.from(atob(recordings[language]),ch=>ch.charCodeAt(0));
    loadedLanguage=language;
    const decoding=ctx.decodeAudioData(bytes.buffer).catch(error=>{if(decoded===decoding)decoded=null;throw error;});
    decoded=decoding;
    return decoded;
  }
  async function play() {
    stop();
    if(!latest.length || muted || held || document.hidden)return;
    const token=serial;
    const sequence=latest.slice();
    try {
      if(!ctx || ctx.state!=='running')return;
      const buffer=await load();
      if(token!==serial)return;
      // A single active source keeps retries, language changes and pause immediate.
      function next(index) {
        if(token!==serial || index===sequence.length) {if(token===serial)active=null;return;}
        const key=sequence[index], [offset,duration]=timings[language][key];
        const node=ctx.createBufferSource(); node.buffer=buffer; node.playbackRate.value=voiceRate(key); node.connect(ctx.destination);
        node.onended=()=>{node.disconnect();if(token===serial)next(index+1);};
        active=node;node.start(ctx.currentTime+(index ? .13 : 0),offset,duration);
        window.dispatchEvent(new CustomEvent('garden:speaking',{detail:{language,key}}));
      }
      next(0);
    } catch { /* The same instructions and visual cues remain available on screen. */ }
  }
  function unlock() {
    if(muted || held)return;
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return;
    try {
      if(!ctx){
        ctx=new Audio();
        if(ctx.state==='running' && latest.length)play();
      }
      if(ctx.state!=='running')ctx.resume().then(()=>{if(!active && latest.length)play();}).catch(()=>{});
    } catch {}
  }
  for(const name of ['pointerdown','keydown'])window.addEventListener(name,unlock,{capture:true,passive:true});
  window.addEventListener('pagehide',stop);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  window.GardenGuide={
    unlock,
    say(keys) {
      latest=keys.filter(k=>Object.hasOwn(lines[language],k));
      if(latest.length)play();
    },
    configure(next) {
      const changed=language!==next.language || muted!==next.muted || held!==next.paused;
      language=next.language; muted=next.muted; held=next.paused;
      if(changed){stop(); if(!held && !muted){unlock();play();}}
    },
    duration(keys) {
      return keys.reduce((sum,key)=>sum+(timings[language][key]?.[1]||0)/voiceRate(key)+.16,0);
    },
    text(key) { return lines[language][key]; },
    stop
  };
})();
