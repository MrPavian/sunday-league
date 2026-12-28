// Text nach dem Ausscheiden: letzter Spieltag der Ligaphase, haushoch verloren
const R=process.argv[2]; const C=await import(R+'/src/career/career.js'); const E=await import(R+'/src/career/europa.js');
const c=C.createCareer({seed:41}); c.level=12; c.euroQual={season:c.season,kind:'eu2',domestic:{eu1:[],eu2:[],eu3:[]}}; const cup=E.startEuro(c);
let last; while(!cup.done&&!cup.out){ const s=cup.slots[cup.cursor]; c.round=s.week; c.week={availability:{}}; const t=E.euroHumanTie(c,'eu2'); if(!t){E.playSlot(c,cup,cup.cursor);continue;} const p=E.prepareEuroMatch(c,'eu2',t,{duration:20}); p.match.score=p.match.teams[0].name===C.humanClub(c).name?[0,5]:[5,0]; p.match.phase='ended'; E.recordEuroResult(c,p); last=c.week.midweek.note; }
console.log(cup.out,cup.done,cup.reached,'→',last);
