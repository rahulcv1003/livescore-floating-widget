/* Original fictional sample data. Used only by npm run build:preview; never contacts a provider. */
const entries=[
 {id:'900001',title:'India vs Australia, 3rd T20I',phase:'live',status:'India needs 28 runs from 22 balls',scoreString:'AUS 169/7(20), IND 142/3(16.2)',batters:'Batter A * 54(36) & Batter B 23(18)',bowler:'Bowler A 1/24 (3.2)'},
 {id:'900002',title:'South Africa vs England, 2nd ODI',phase:'upcoming',status:'Match starts tomorrow',scoreString:'',batters:'',bowler:''},
 {id:'900003',title:'New Zealand vs Sri Lanka, 1st T20I',phase:'final',status:'New Zealand won by 12 runs',scoreString:'NZ 170/5(20), SL 158/8(20)',batters:'',bowler:''},
 {id:'900004',title:'Titans vs Warriors, 4th match',phase:'break',status:'Rain delay',scoreString:'TIT 86/2(12.3)',batters:'',bowler:''}
].map(m=>({...m,demo:true,url:'https://www.cricbuzz.com/live-cricket-scores/'+m.id+'/sample-match'}));
export const cricbuzzProvider={
 name:'Offline sample scores',
 async list(){return entries.map(({id,title,phase,status,url,demo})=>({id,title,phase,status,url,demo}));},
 async score(url){const m=entries.find(x=>x.url===url);if(!m)throw Error('Unknown sample match');return {...m,isEnded:['final','abandoned'].includes(m.phase)};}
};
