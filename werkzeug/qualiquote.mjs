// Quote in der Qualifikation, unbeobachtet, viele Startwerte
const R=process.argv[2]; const C=await import(R+'/src/career/career.js'); const E=await import(R+'/src/career/europa.js'); const {moveTo}=await import(R+'/src/career/clubchange.js'); const P=await import(R+'/src/career/pyramid.js');
let ok=0,n=0,sd=[]; for(let seed=1;seed<=+process.argv[3];seed++){ const c=C.createCareer({seed,leagueSize:20}); moveTo(c,P.ensureLeagues(c)[12][(seed*5)%17].id,12); c.euroQual={season:c.season,kind:'eu3',domestic:{eu1:[],eu2:[],eu3:[]}}; const cup=E.startEuro(c);
 const me=C.humanClub(c); const r=me.squad.map(i=>C.playerOf(c,i).rating).sort((a,b)=>b-a).slice(0,11).reduce((a,b)=>a+b,0)/11; E.playSlot(c,cup,0); E.playSlot(c,cup,1); n++; if(!cup.out) ok++; sd.push([seed,r.toFixed(0),cup.quali.str,cup.quali.country,cup.out?'raus':'drin'].join(' ')); }
console.log(ok,'/',n); console.log(sd.slice(0,12).join(' | '));
