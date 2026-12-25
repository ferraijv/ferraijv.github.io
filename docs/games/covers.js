// Original vector illustrations for the arcade.
const covers=(()=>{
 let seed=91;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
 const dot=(x,y,r,c,a=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${a}"/>`;
 const grad=(id,cs,radial=true)=>`<${radial?'radialGradient':'linearGradient'} id="${id}" ${radial?'':'x2="0" y2="1"'}>${cs.map((c,i)=>`<stop offset="${i/(cs.length-1)}" stop-color="${c}"/>`).join('')}</${radial?'radialGradient':'linearGradient'}>`;
 const wrap=(bg,art)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 218" class="art" aria-hidden="true"><rect width="360" height="218" fill="${bg}"/>${art}</svg>`;
 const field=(n,c)=>repeat(n,()=>dot(rand()*360,rand()*218,rand()*1.2,c,.18+rand()*.8));
 const spike=(x,y,r)=>`<g transform="translate(${x} ${y}) scale(${r}) rotate(16)">${dot(0,0,46,'url(#redglow)')}${repeat(10,i=>`<path transform="rotate(${36*i})" fill="#ff315c" stroke="#ff91a9" d="M-7 14L0 31L7 14Z"/>`)}${dot(0,0,19,'#ff2753')}${dot(0,0,13,'#9a1348')}<path d="M-5 -5L5 5M-5 5L5 -5" stroke="#ffede0" stroke-width="4" stroke-linecap="round"/></g>`;
 const bubble=(x,y,r,fill)=>`<g transform="translate(${x} ${y}) scale(${r})">${dot(0,0,88,'url(#'+fill+')')}<circle r="86" fill="none" stroke="white" opacity=".66" stroke-width="2"/><path d="M-69 -21Q-54 -67 -11 -71" stroke="#fff" opacity=".88" fill="none" stroke-width="10" stroke-linecap="round"/>${dot(-71,-4,4,'white',.9)}<path d="M45 60Q70 44 75 17" stroke="#fff" opacity=".45" fill="none" stroke-width="4" stroke-linecap="round"/></g>`;
 const pop=wrap('#191145',grad('gold',['#fff491','#ffdb42','#ffb42f','#ff9522','#ffef84'])+grad('pink',['#471978','#912f9e','#fc6bea'])+grad('blue',['#103483','#226ed9','#72fbff'])+grad('redglow',['#ff2347','#fa165400'])+grad('aura',['#ae2c92','#55159200'])+dot(130,110,190,'url(#aura)')+
 repeat(22,i=>`<path d="M${18*i} 0v218 M0 ${18*i}h360" stroke="#cf88ff" opacity=".1"/>`)+field(70,'#ffe5ff')+
 bubble(12,189,.72,'blue')+bubble(60,-24,.66,'pink')+bubble(276,212,.59,'pink')+bubble(334,11,.82,'blue')+bubble(96,195,.24,'pink')+bubble(141,25,.27,'blue')+
 spike(68,87,.82)+spike(305,132,1.1)+spike(216,208,.51)+bubble(175,122,.83,'gold')+
 '<path fill="#fffbdf" d="M234 32l4 17 16 4-16 4-4 16-4-16-16-4 16-4zM110 130l3 10 11 3-11 3-3 10-3-10-11-3 11-3z"/>');
 const orbit=wrap('#080f33',grad('neb',['#4a39b7','#3e158900'])+grad('world',['#ffeeb8','#ff9c4a','#ea5164','#4b175c','#101344'],false)+grad('ice',['#afffff','#48abff','#2632ab','#120d41'],false)+dot(214,91,210,'url(#neb)')+field(205,'#f4faff')+
 '<g transform="translate(222 97) rotate(-23)"><ellipse rx="119" ry="21" fill="none" stroke="#ffb990" stroke-width="10"/>'+dot(0,0,68,'url(#world)')+
 '<clipPath id="ball"><circle r="67"/></clipPath><g clip-path="url(#ball)">'+repeat(15,i=>`<path d="M-75 ${i*8-67}q75 22 150 1" fill="none" stroke="${i%2?'#fff4b3':'#a62b54'}" opacity=".25" stroke-width="${rand()*8}"/>`)+
 '</g><path d="M-119 0a119 21 0 0 0 238 0" fill="none" stroke="#ffc884" stroke-width="10"/><ellipse rx="128" ry="27" fill="none" stroke="#ffc890" opacity=".65"/></g>'+
 dot(24,244,90,'url(#ice)')+
 '<path d="M-6 191 Q157 132 95 52" fill="none" stroke="#22a7ff" stroke-width="10" opacity=".48"/><path d="M-6 191Q157 132 95 52" fill="none" stroke="#8effff" stroke-width="3"/><path d="M95 52Q70 19 10 26" fill="none" stroke="white" stroke-width="3" stroke-dasharray="3 8"/><g transform="translate(94 52) rotate(-126)"><path d="M-14 6L-52 0-14-6" fill="cyan"/><path d="M28 0L-20 17-11 0-20-17" fill="white"/><path d="M28 0H-11L-20 17" fill="#a1cbff"/><path d="M9 0L-9 5-6 0-9-5" fill="#132654"/></g><path fill="#ffeb92" d="M314 136l5 15 15 5-15 5-5 16-5-16-15-5 15-5z"/>');
 const dive=wrap('#031526',grad('sea',['#1caaa4','#086274','#042439','#020919'],false)+grad('ping',['#2affd494','#16fdc600'])+
 '<rect width="360" height="218" fill="url(#sea)"/><path d="M123 0L30 169 163 0M198 0L112 183 217 0M227 0L211 117 267 0" fill="#73ffe4" opacity=".12"/>'+field(120,'#caffff')+dot(160,94,100,'url(#ping)')+
 repeat(4,i=>`<circle cx="160" cy="94" r="${40+i*27}" stroke="#61ffde" stroke-width="1.5" fill="none" opacity="${.65-.1*i}"/>`)+
 '<path fill="#063548" d="M0 0h87L51 50l52 121-60 30V218H0M360 0h-56l-31 65 21 21-25 62-65 70h156"/><path fill="#031025" d="M0 0h60L24 54l43 37-22-3 31 38-30-13 42 42-13 17 80 46H0M360 0h-20l-43 69 26-9-36 50 23-8-45 60-48 56h143"/><path fill="#040b1c" d="M360 130Q291 113 223 167L175 143l12 40-20 25 54-25Q306 209 360 169"/><path d="M298 161l8 11 6-13 7 11 6-15 6 12 6-15" fill="#8cc9cc"/>'+
 dot(284,151,4,'#ff485d')+dot(284,151,1.5,'white')+
 '<g transform="translate(160 94) rotate(21)"><path d="M16-4L140-33V33L16 4" fill="#ffe991" opacity=".23"/><path d="M-30-12v24L-9 3v-6" fill="#ff9136"/><rect x="-22" y="-13" width="48" height="26" rx="13" fill="#ffb938"/><path d="M-6-13v-7h9" stroke="#ffd668" stroke-width="5" fill="none"/>'+dot(10,0,11,'#fff4b1')+dot(10,0,8,'#074770')+dot(12,-2,4,'#6ffff3')+'</g>'+repeat(12,i=>dot(123-i*3+rand()*12,85-i*5,rand()*3,'#b1fffb',.8)));
 const yard=wrap('#0e1420',grad('yglow',['#25486b88','#0e142000'])+dot(180,100,190,'url(#yglow)')+
 '<path d="M180 0 V68" stroke="#1e293b" stroke-width="14" stroke-linecap="round"/><path d="M180 0 V68" stroke="#e2ebf7" stroke-width="4.5" stroke-linecap="round"/>'+
 '<path d="M180 68 C135 94 102 122 68 172" fill="none" stroke="#334157" stroke-width="3.5" stroke-dasharray="6 7"/>'+
 '<path d="M180 68 C225 94 258 122 292 172" fill="none" stroke="#1e293b" stroke-width="13" stroke-linecap="round"/><path d="M180 68 C225 94 258 122 292 172" fill="none" stroke="#e2ebf7" stroke-width="4.5" stroke-linecap="round"/>'+
 '<path d="M114 114 C132 146 138 172 132 218" fill="none" stroke="#443009" stroke-width="11"/><path d="M114 114 C132 146 138 172 132 218" fill="none" stroke="#ffbe3b" stroke-width="4"/>'+
 '<path d="M246 114 C228 146 222 172 228 218" fill="none" stroke="#0d3d28" stroke-width="11"/><path d="M246 114 C228 146 222 172 228 218" fill="none" stroke="#43f59b" stroke-width="4"/>'+
 '<path d="M68 172 C52 190 42 204 34 218" fill="none" stroke="#38e8ff" stroke-width="4" opacity=".65"/>'+
 '<path d="M292 172 C308 190 318 204 326 218" fill="none" stroke="#ff5a79" stroke-width="4.5"/>'+
 dot(68,172,22,'#38e8ff33')+'<circle cx="68" cy="172" r="15" fill="#0e1420" stroke="#38e8ff" stroke-width="3.5"/>'+dot(68,172,5.5,'#38e8ff')+
 dot(292,172,24,'#ff5a7938')+'<circle cx="292" cy="172" r="16" fill="#0e1420" stroke="#ff5a79" stroke-width="3.5"/><path d="M292 164l7 12h-14z" fill="#ff5a79"/>'+
 dot(132,190,14,'#ffbe3b33')+'<path d="M132 183l6 7-6 7-6-7z" fill="#ffbe3b"/>'+
 dot(228,190,14,'#43f59b33')+'<rect x="223" y="185" width="10" height="10" fill="#43f59b"/>'+
 '<circle cx="180" cy="68" r="22" fill="#38e8ff22"/><circle cx="180" cy="68" r="16" fill="#151e2d" stroke="#eef3fa" stroke-width="3"/><g transform="translate(180 68) rotate(36)"><path d="M-6 0H6" stroke="#38e8ff" stroke-width="3" stroke-linecap="round"/><path d="M10 0L2-5V5Z" fill="#38e8ff"/></g>'+
 '<g transform="translate(180 28) rotate(90)"><rect x="-12" y="-8" width="24" height="16" rx="8" fill="#38e8ff"/>'+dot(0,0,4,'#0b111b')+'</g>'+
 '<g transform="translate(242 114) rotate(52)"><rect x="-12" y="-8" width="24" height="16" rx="8" fill="#ff5a79"/><path d="M0-4l4 7h-8z" fill="#0b111b" transform="rotate(-52)"/></g>'+
 '<g transform="translate(128 152) rotate(78)"><rect x="-11" y="-7.5" width="22" height="15" rx="7.5" fill="#ffbe3b"/><path d="M0-4l4 4-4 4-4-4z" fill="#0b111b" transform="rotate(-78)"/></g>');
 return [pop,orbit,dive,yard];
})();
