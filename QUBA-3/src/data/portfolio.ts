export type Locale = 'pl' | 'en';
const images = [
  'original-494fe59508cc65d8198b24f23439533e.webp',
  'original-21b9b4d6b54a6bf014a43d3e014b3a90.webp',
  'original-ee3577e68d8a84a305bfa0aaef7bf35a.webp',
  'original-ee6253de7b4bb9e439e5482fc660a896.webp',
  'original-c5cb6aeb8fc060653b7b73baace9b4f1.webp',
  'original-d586122fa29d4a75de06a443f8ed50d2.webp',
  'original-ee65d4b32bfae3c87d50ff68c6243f6b.webp',
  'original-81336320fb8fab1f4765cfc6e5bb1040.webp',
  'original-f0f9b3c955727eb6bf8db2aeb5199426.webp',
  'original-cbd881657bc065790bc483b309d8f530.webp',
];
const projects = [
  { title:'NEON FIELDS', pl:'Identyfikacja / kampania', en:'Identity / campaign', category:'identity', image:images[0], color:'blue', shape:'landscape' },
  { title:'OBJECTS OF NOW', pl:'Plakat / seria', en:'Poster / series', category:'poster', image:images[1], color:'orange', shape:'portrait' },
  { title:'SOUND / SHAPE', pl:'Okładka / kierunek artystyczny', en:'Cover / art direction', category:'art', image:images[2], color:'lilac', shape:'portrait' },
  { title:'COMMON GROUND', pl:'System marki / digital', en:'Brand system / digital', category:'identity', image:images[3], color:'blue', shape:'landscape' },
  { title:'AFTERIMAGE', pl:'Grafika / druk', en:'Graphic / print', category:'poster', image:images[4], color:'pink', shape:'portrait' },
  { title:'STILL / MOVING', pl:'Kampania / motion', en:'Campaign / motion', category:'campaign', image:images[5], color:'orange', shape:'landscape' },
  { title:'FUTURE FOLK', pl:'Ilustracja / tożsamość', en:'Illustration / identity', category:'art', image:images[6], color:'lime', shape:'landscape' },
  { title:'SOFT SIGNAL', pl:'Editorial / digital', en:'Editorial / digital', category:'campaign', image:images[7], color:'lilac', shape:'portrait' },
];
const dictionary = {
 pl:{
  title:'QUBA — portfolio grafika komputerowego',description:'Studio graficzne QUBA. Identyfikacja wizualna, plakaty, kampanie i grafika cyfrowa.',
  nav:['Prace','Specjalizacje','Studio','Kontakt'], eyebrow:'Portfolio grafika komputerowego / niezależna praktyka wizualna',
  hero1:'OBRAZ',hero2:'MA GŁOS.',lead:'Projektuję identyfikacje, plakaty i obrazy cyfrowe, które mówią własnym językiem.',workCta:'Przeglądaj prace',contactCta:'Porozmawiajmy',heroSide:'KOMPOZYCJA / KOLOR / KONCEPCJA',
  scroll:'PRZEWIŃ DO GALERII',ticker:['WIZUALNA TOŻSAMOŚĆ','PLAKATY','GRAFIKA CYFROWA','KIERUNEK ARTYSTYCZNY'],
  introTag:'01 — PODEJŚCIE',introTitle:'Każdy detal\nma swój powód.',introText:'Grafika zaczyna się od myśli, nie od ozdobnika. Szukam formy, która jest prosta w odbiorze, odważna w pomyśle i konsekwentna w każdym medium — od pierwszego szkicu do gotowego druku.',introAside:'IDEA → FORMA →\nPAMIĘĆ',
  workTag:'02 — WYBRANE PROJEKTY',workTitle:'Rzeczy stworzone,\nżeby coś powiedzieć.',workNote:'Wybrane kierunki wizualne i projekty demonstracyjne.',filters:['Wszystko','Identyfikacja','Plakat','Kampania','Ilustracja'],demo:'PROJEKT DEMONSTRACYJNY',
  skillTag:'03 — SPECJALIZACJE',skillTitle:'Myślę systemem.\nProjektuję obrazem.',skills:[['01','Identyfikacja wizualna','Logo, język wizualny, kolor, typografia i zasady, które spajają markę.'],['02','Plakat i grafika drukowana','Kompozycje, które przyciągają wzrok z daleka i nagradzają bliskie spojrzenie.'],['03','Kampanie i social media','Jeden pomysł przełożony na czytelny, elastyczny zestaw formatów.'],['04','Art direction','Kierunek dla obrazu, fotografii i ruchu — od atmosfery po ostatni detal.'],['05','Ilustracja i grafika cyfrowa','Autorskie obrazy, tekstury i kompozycje dla ekranów i papieru.'],['06','Editorial i typografia','Siatki, rytm i litery, które prowadzą odbiorcę przez treść.']],
  studioTag:'04 — STUDIO / WARSZTAT',studioTitle:'Od szkicu do\nśladu na papierze.',steps:[['01','Szukam napięcia'],['02','Buduję system'],['03','Dopracowuję formę'],['04','Przygotowuję do życia']],studioNote:'Każdy projekt ma inną skalę. Dobra metoda pomaga pilnować sensu, nie odbierać miejsca intuicji.',
  labTag:'05 — ŚLAD CYFROWY',labTitle:'Zostaw swój\nznak na płótnie.',labText:'To interaktywne płótno reaguje na ruch — rysuj kursorem i buduj własną kompozycję.',labHint:'RYSUJ KURSOREM / DOTKNIJ EKRANU',clear:'Wyczyść płótno',
  contactTag:'06 — NASTĘPNY PROJEKT',contactTitle:'Masz coś\ndo pokazania?',contactText:'Otwarty brief, nowa marka lub plakat, którego jeszcze nikt nie widział — dobry początek to rozmowa.',contactNote:'Dane kontaktowe nie zostały uzupełnione. Dodaj własny, zweryfikowany adres przed publikacją.',send:'Kontakt / dane do uzupełnienia',footer:'QUBA® · portfolio grafika komputerowego',legal:'Kierunki projektowe są demonstracyjne.',top:'NA GÓRĘ ↑',
 },
 en:{
  title:'QUBA — graphic design portfolio',description:'QUBA graphic studio. Visual identity, posters, campaigns and digital graphics.',
  nav:['Selected work','Specialties','Studio','Contact'],eyebrow:'Graphic design portfolio / independent visual practice',
  hero1:'IMAGE',hero2:'HAS A VOICE.',lead:'I design identities, posters and digital images that speak their own language.',workCta:'Explore selected work',contactCta:'Start a conversation',heroSide:'COMPOSITION / COLOUR / CONCEPT',
  scroll:'SCROLL INTO THE GALLERY',ticker:['VISUAL IDENTITY','POSTERS','DIGITAL GRAPHICS','ART DIRECTION'],
  introTag:'01 — APPROACH',introTitle:'Every detail\nhas a reason.',introText:'Graphic design starts with a thought, not decoration. I look for a form that feels clear at first glance, bold in its idea and consistent across every medium — from the first sketch to the final print.',introAside:'IDEA → FORM →\nMEMORY',
  workTag:'02 — SELECTED PROJECTS',workTitle:'Things made\nto say something.',workNote:'Selected visual directions and demonstrative projects.',filters:['All work','Identity','Poster','Campaign','Illustration'],demo:'DEMO PROJECT',
  skillTag:'03 — SPECIALTIES',skillTitle:'I think in systems.\nI design in images.',skills:[['01','Visual identity','Logo, visual language, colour, type and principles that hold a brand together.'],['02','Poster & print','Compositions that catch your eye from afar and reward a closer look.'],['03','Campaigns & social','One idea translated into a clear, flexible set of formats.'],['04','Art direction','A direction for image, photography and motion — from mood to final detail.'],['05','Illustration & digital art','Original images, textures and compositions for screens and paper.'],['06','Editorial & typography','Grids, rhythm and letterforms that guide people through content.']],
  studioTag:'04 — STUDIO / PROCESS',studioTitle:'From the sketch\nto a printed trace.',steps:[['01','Find the tension'],['02','Build the system'],['03','Refine the form'],['04','Make it live']],studioNote:'Each project has its own scale. A good method protects the meaning without making intuition feel unwelcome.',
  labTag:'05 — DIGITAL TRACE',labTitle:'Leave your\nmark on the canvas.',labText:'This interactive canvas responds to your movement — draw with your cursor and make a composition of your own.',labHint:'DRAW WITH YOUR CURSOR / TOUCH THE SCREEN',clear:'Clear canvas',
  contactTag:'06 — NEXT PROJECT',contactTitle:'Got something\nto show the world?',contactText:'An open brief, a new identity or a poster no one has seen before — a conversation is a good place to start.',contactNote:'Contact details are intentionally blank. Add a verified address before publishing.',send:'Contact / details to be added',footer:'QUBA® · graphic design portfolio',legal:'Project directions are demonstrative.',top:'BACK TO TOP ↑',
 }
} as const;
export function getPortfolio(locale:Locale){return {...dictionary[locale],projects:projects.map(({pl,en,...project})=>({...project,discipline:locale==='pl'?pl:en}))};}
