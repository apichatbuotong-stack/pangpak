// Original category and product illustrations for items without merchant photos.
function shopArt(key) {
  const rice = key === 'rice' || key === 'dry';
  const bag = rice ? '#c52440' : '#138457';
  let art;
  if (rice || key === 'beans') {
    const seeds = Array.from({length:65},(_,i)=>{
      const x=33+i%13*4.5, y=88+Math.floor(i/13)*4;
      return '<ellipse cx="'+x+'" cy="'+y+'" rx="2" ry="'+(rice?4:2)+'" fill="'+
        (rice?['#fffdf0','#f2e2bf','#faf3dc']:['#ffc436','#ffda56','#eba81e'])[i%3]+'" transform="rotate('+(i*31%170)+' '+x+' '+y+')"/>';
    }).join('');
    art='<path fill="'+bag+'" d="M25 9H95L92 70L96 116H24L28 70Z"/><path fill="#fffcf2" d="M29 17H91L89 74L92 108H28L31 74Z"/>'+
    '<path fill="'+bag+'" d="M29 26Q61 38 91 26V63Q60 78 30 63Z"/><circle cx="60" cy="33" r="13" fill="#e2b551" stroke="#fff" stroke-width="2"/>'+
    '<path d="M54 38Q50 23 67 26Q68 40 54 38" fill="#277846"/><text x="60" y="58" font-size="10" text-anchor="middle" fill="white">'+(rice?'ข้าวหอมมะลิ':'ถั่วเขียวซีก')+'</text>'+
    '<path fill="#ffda70" d="M29 84Q61 69 91 84V108H29Z"/>'+seeds+
    '<path d="M27 13H93M27 112H93" stroke="#ffffff80" stroke-width="2"/>';
  } else if (key==='clean') {
    art='<path fill="#23923a" d="M35 6H57V20H35Z"/><path d="M36 18H56L60 25H81Q99 26 99 48V105Q99 115 89 115H30Q19 115 19 103V51Q19 36 33 26Z M68 37V67Q88 70 88 57V44Q88 36 78 36Z" fill="#fee021" fill-rule="evenodd" stroke="#eabd16"/>'+
    '<path fill="#fff" d="M23 47Q39 41 63 46L68 70L94 75V102H24Z"/><path fill="#0b934e" d="M24 70Q40 45 64 57Q60 90 24 93Z"/>'+
    '<circle cx="62" cy="82" r="17" fill="#f7d21b" stroke="white" stroke-width="3"/><path d="M62 66V98M46 82H78M51 71L73 93M51 93L73 71" stroke="white" stroke-width="2"/><path d="M26 109H92" stroke="#edb814" stroke-width="3"/>';
  } else {
    art=({
      all:'<g fill="#248454">'+[15,64].map(x=>[15,64].map(y=>'<rect x="'+x+'" y="'+y+'" width="40" height="40" rx="10"/>').join('')).join('')+'</g>',
      hot:'<path fill="#ffb52b" d="M60 6L76 41L114 46L86 73L93 111L60 92L27 111L34 73L6 46L44 41Z"/>',
      pack:'<path fill="#cd8539" d="M10 30L60 8L110 30V88L60 112L10 88Z"/><path fill="#f9ce88" d="M10 30L60 8L110 30L60 53Z"/><path fill="#ebb060" d="M10 30L60 53V112L10 88Z"/><path stroke="#fff0ca" stroke-width="12" fill="none" d="M36 19L86 41V66"/>',
      tool:'<path stroke="#48372b" stroke-width="13" stroke-linecap="round" d="M55 70L108 17"/><circle fill="#343c42" cx="45" cy="76" r="39"/><circle fill="#67747d" cx="45" cy="74" r="31"/><circle fill="#fffbee" cx="45" cy="74" r="23"/><circle fill="#ffae13" cx="49" cy="70" r="12"/>',
      sauce:'<path fill="#d73e24" d="M45 5H75V23H45Z"/><path fill="#834630" d="M46 23H74V40Q86 44 86 56V114H34V56Q34 44 46 40Z"/><path fill="#ffedbb" d="M34 57H86V99H34Z"/><circle fill="#d73e24" cx="60" cy="78" r="15"/>'
    })[key] || '<path d="M19 34H101L110 110H10Z" fill="#69ad90"/><path d="M40 44V30A20 20 0 0 1 80 30V44" fill="none" stroke="#216a52" stroke-width="8"/>';
  }
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 124">'+art+'</svg>');
}
