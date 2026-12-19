const foes={
 wolf:{name:'Волк',hp:13,sprite:'🐺',place:'У ручья',moves:[['Прижался к земле','Прыжок',5],['Тяжело дышит','Передышка',0],['Оскалился','Укус',3]]},
 spider:{name:'Паук',hp:11,sprite:'🕷',place:'Под корнями',moves:[['Перебирает лапами','Паутина',2],['Поднял передние лапы','Укус',3],['Затаился','Передышка',0]]},
 beetle:{name:'Панцирник',hp:13,sprite:'🪲',place:'У старого пня',moves:[['Втянул лапы под панцирь','Накопление силы',0],['Упёрся в землю','Таран',5],['Раскрыл панцирь','Передышка',0]]}};
const setups={wolf:['wolf'],spider:['spider'],beetle:['beetle'],pair:['wolf','spider'],ally:['wolf','beetle']};
const titles={wolf:'Волк',spider:'Паук',beetle:'Панцирник',pair:'Двое против одного',ally:'Бой со спутником'};
const cap=(n,max)=>Math.max(0,Math.min(n,max));
function create(id){const ally=id==='ally';return {id,hp:id==='pair'||ally?16:11,maxHP:id==='pair'||ally?16:11,ess:2,form:'dense',focus:false,web:false,round:1,target:0,ally,log:[],knowledge:{},outcome:null,enemies:setups[id].map(k=>({k,hp:foes[k].hp,phase:0,charge:0,exposed:false,mark:false}))}}
function abilities(s){return s.form==='dense'?[
 ['strike','Теневой удар','3 урона · +1 эссенция','✦'],
 ['diffuse','Рассеивание','Уйти от направленной атаки · −1','◌'],
 ['focus','Концентрация','Прикрыться и усилить удар','◈'],
 ['pierce','Проникновение','Игнорирует панцирь · −1','⟐']
]:[
 ['strike','Окутывание','2 урона · +1 эссенция','✦'],
 ['collect','Собраться','Вернуть плотную форму · +1','◉'],
 ['focus','Уплотнить тень','Прикрыться и усилить удар','◈'],
 ['pierce','Поглощение','3 урона · лечит Нечто · −1','⟐']
]}
function allowed(s,a){return abilities(s).some(x=>x[0]===a)&&(!['diffuse','pierce'].includes(a)||s.ess>0)&&!(a==='diffuse'&&s.web)}
function resolve(state,a){if(state.outcome||!allowed(state,a))return state;const s=JSON.parse(JSON.stringify(state));const lines=[], say=x=>lines.push(x);let guard=0;
 const e=s.enemies[s.target];const diff=s.form==='diffuse';const powered=s.focus;
 if(a==='focus'){s.focus=true;guard=2;say('Нечто собирает силу. Следующий удар усилен.')}
 if(a==='collect'){s.form='dense';s.ess=cap(s.ess+1,3);guard=1;say('Тень вновь обрела плотность.')}
 if(a==='diffuse'){s.form='diffuse';s.ess--;say('Нечто рассыпается на частицы тьмы.')}
 if((a==='strike'||a==='pierce')&&e&&e.hp>0){const punch=a==='pierce';let d=punch?(diff?3:2):(diff?2:3);if(powered){d+=2;s.focus=false}
 if(e.exposed){d+=2;e.exposed=false}
 if(e.k==='beetle'&&e.phase!==2&&!punch&&!powered)d=Math.max(1,d-2);
 if(e.k==='beetle'&&e.phase===1&&powered){e.charge=0;e.phase=2;say('Усиленный удар сбил разгон.')}
 if(punch){s.ess--;if(diff)s.hp=cap(s.hp+(e.mark?3:2),s.maxHP);else {e.mark=true;d++;}}else s.ess=cap(s.ess+1,3);
 e.hp=cap(e.hp-d,foes[e.k].hp);say(foes[e.k].name+': −'+d+' здоровья.');}
 if(s.ally){let t=s.enemies[s.target];if(t.hp<=0)t=s.enemies.find(x=>x.hp>0);
 if(t){t.hp=cap(t.hp-1,foes[t.k].hp);say('Огонёк поддержал атаку: −1.');}}
 s.web=false;
 for(const t of s.enemies){if(t.hp<=0)continue;
 const f=foes[t.k];const key=t.k+':'+t.phase;s.knowledge[key]=(s.knowledge[key]||0)+1;
 let d=f.moves[t.phase][2],action=f.moves[t.phase][1];
 if(t.k==='wolf'&&t.phase===0&&s.form==='diffuse'){d=0;t.exposed=true;say('Волк пролетел сквозь тень и открылся для контратаки.')}
 if(t.k==='wolf'&&t.phase===2&&s.form==='diffuse')d=1;
 if(t.k==='spider'&&t.phase===0){if(s.form==='diffuse')d=5;s.web=true;}
 if(t.k==='beetle'&&t.phase===0){t.charge++;say('Панцирник набирает силу. Усиленным ударом можно сбить разгон.')}
 if(t.k==='beetle'&&t.phase===1){d+=t.charge;t.charge=0;if(s.form==='diffuse')d=1;}
 if(d>0){d=Math.max(0,d-guard);s.hp=cap(s.hp-d,s.maxHP);say(f.name+': '+action.toLowerCase()+', −'+d+' здоровья Нечто.')}
 else if(action==='Передышка')say(f.name+' переводит дух.');
 t.phase=(t.phase+1)%3;if(!s.hp)break;
 }
 if(!s.hp)s.outcome='loss';else if(s.enemies.every(t=>!t.hp))s.outcome='win';else if(s.enemies[s.target].hp<=0)s.target=s.enemies.findIndex(t=>t.hp>0);
 s.log=[lines.join(' '),...s.log].slice(0,12);s.round++;return s;
}
function autoAction(s){const e=s.enemies[s.target];if(s.form==='diffuse'&&s.enemies.some(t=>t.hp>0&&t.k==='spider'&&t.phase===0))return 'collect';if(allowed(s,'diffuse')&&e.k==='wolf'&&e.phase===0)return 'diffuse';if(e.k==='beetle'&&!s.focus&&e.phase===0)return 'focus';if(allowed(s,'pierce')&&(s.form==='diffuse'&&s.hp<s.maxHP||e.k==='beetle'&&!s.focus))return 'pierce';return 'strike';}
if(typeof module!=='undefined')module.exports={foes,setups,titles,create,abilities,allowed,resolve,autoAction};
