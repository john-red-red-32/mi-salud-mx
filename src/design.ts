export type Category='home'|'labs'|'appointments'|'medications'|'research'|'wearable'|'records'|'voice'|'commercial'|'profile';
export const routeCategories:Readonly<Record<string,Category>>=Object.freeze({home:'home',labs:'labs',appointments:'appointments',medications:'medications',research:'research',wearable:'wearable',records:'records',voice:'voice',commercial:'commercial',profile:'profile',partnerDemo:'commercial'});
export function categoryFor(route:string):Category{return Object.hasOwn(routeCategories,route)?routeCategories[route]:'home';}
export type IconName='home'|'labs'|'appointments'|'medications'|'research'|'wearable'|'records'|'voice'|'commercial'|'profile'|'search'|'add'|'menu'|'bell'|'arrow'|'more'|'refresh'|'warning'|'globe';
const paths:Record<IconName,string[]>={
 home:['M3 10.5 12 3l9 7.5','M5 9v12h14V9','M9 21v-7h6v7'],
 labs:['M9 3h6','M10 3v7l-6 9a1 1 0 0 0 1 2h14a1 1 0 0 0 1-2l-6-9V3','M7 16h10'],
 appointments:['M3 7h18v14H3z','M7 3v8','M17 3v8','M3 12h18','M8 16h2m4 0h2'],
 medications:['M6 18a5 5 0 0 1-1-7L11 5a5 5 0 0 1 7 7l-6 6a5 5 0 0 1-6 0Z','m8 8 8 8'],
 research:['M12 3v18','M12 5C8 2 4 3 3 4v15c3-1 6-1 9 2','M12 5c4-3 8-2 9-1v15c-3-1-6-1-9 2'],
 wearable:['M7 4h10l1 4v8l-1 4H7l-1-4V8z','M6 12h3l2-3 2 6 2-3h3'],
 records:['M3 6h7l2 3h9v11H3z','M8 13h8','M8 16h5'],
 voice:['M3 10v4','M7 7v10','M12 3v18','M17 7v10','M21 10v4'],
 commercial:['M4 10v10h16V10','M3 10l2-6h14l2 6','M3 10h18','M9 20v-6h6v6'],
 profile:['M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8','M4 21v-2a8 8 0 0 1 16 0v2'],
 search:['M10 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12','m15 15 5 5'],
 add:['M12 5v14','M5 12h14'],
 menu:['M4 6h16','M4 12h16','M4 18h16'],
 bell:['M5 17h14l-2-3V9a5 5 0 0 0-10 0v5z','M10 20h4'],
 arrow:['m9 5 7 7-7 7'],
 more:['M5 12h.1','M12 12h.1','M19 12h.1'],
 refresh:['M20 7v5h-5','M4 17v-5h5','M5 10a7 7 0 0 1 13-3l2 5','M19 14a7 7 0 0 1-13 3l-2-5'],
 globe:['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18','M3 12h18','M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18'],
 warning:['M12 3 2 21h20z','M12 9v5','M12 17h.1']
};
export function lineIcon(name:IconName){const ns='http://www.w3.org/2000/svg';const s=document.createElementNS(ns,'svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('width','22');s.setAttribute('height','22');s.setAttribute('fill','none');s.setAttribute('stroke','currentColor');s.setAttribute('stroke-width','1.7');s.setAttribute('stroke-linecap','round');s.setAttribute('stroke-linejoin','round');s.setAttribute('aria-hidden','true');s.classList.add('mi-icon');for(const d of paths[name]){const p=document.createElementNS(ns,'path');p.setAttribute('d',d);s.append(p);}return s;}
