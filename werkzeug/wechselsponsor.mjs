import { pathToFileURL } from 'node:url'; const at=(p)=>import(pathToFileURL(process.argv[2]+'/src/career/'+p));
const C=await at('career.js'),CC=await at('clubchange.js'),PY=await at('pyramid.js');
const c=C.createCareer({seed:7,leagueSize:20}); while(!C.seasonOver(c)){for(const f of C.currentFixtures(c)) f.result={home:f.home===C.humanClub(c).id?3:0,away:f.away===C.humanClub(c).id?3:0,goals:[]};C.finishRound(c);}
const o=CC.summerOffers(c); console.log('Anfragen',o.map(x=>x.name)); if(o[0]) CC.setSummerMove(c,o[0].id); C.nextSeason(c); console.log('Liga',c.level,C.humanClub(c).name,'Angebote',(c.offers??[]).length,'offersSeason',c.offersSeason,'Saison',c.season);
