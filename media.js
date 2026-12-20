// VIDEOS Y FOTOS de las páginas (inicio y Resolveil). Se edita aquí una sola vez y aparece en las dos.
window.RVMedia=(function(){
// VIDEOS: el primero sale grande. En el inicio y en Destacados salen los primeros 4; en la pestaña Videos, todos.
// Para agregar uno: copia una línea, cambia el link de YouTube, la portada (img/vN.jpg, en resolveil/img y en img/)
// y los textos en los 4 idiomas: k = etiqueta corta, d = descripción.
const VID=[
 {u:'https://www.youtube.com/watch?v=vP5qU6da80o',img:'v1',t:'Blank Space',w:1280,h:1254,
  k:{he:'קאבר · Infinity',en:'Cover · Infinity',es:'Cover · Infinity',ru:'Кавер · Infinity'},
  d:{he:'קאבר לשיר של טיילור סוויפט: צילמנו את כל הלהקה והפקנו את הגרסה האקוסטית.',en:'A Taylor Swift cover. We filmed the whole band and produced the acoustic version.',es:'Cover de Taylor Swift. Grabamos a toda la banda y produjimos la versión acústica.',ru:'Кавер на песню Тейлор Свифт. Мы сняли всю группу и спродюсировали акустическую версию.'}},
 {u:'https://youtu.be/B798dEaEuqs',img:'v4',t:'La Mole Comic-Con 2012',w:1030,h:651,
  k:{he:'אירוע · הנצפה ביותר',en:'Event · Most watched',es:'Evento · El más visto',ru:'Событие · Самое просматриваемое'},
  d:{he:'צילמנו את הכנס: הקוספליי, הקהל והאנרגיה של הרחבה.',en:'We filmed the convention: the cosplay, the crowd and the energy of the floor.',es:'Grabamos la convención: el cosplay, la gente y la energía del lugar.',ru:'Мы сняли конвент: косплей, публику и энергию площадки.'}},
 {u:'https://www.youtube.com/watch?v=eQFS3XJ5DFQ',img:'v3',t:'Co Catan',w:1280,h:610,
  k:{he:'שיר מקורי',en:'Original song',es:'Canción original',ru:'Оригинальная песня'},
  d:{he:'הפקה מלאה: אחראים על הארט דיירקשן ועיצוב הסט.',en:'Full production: we handled the art direction and set design.',es:'Producción completa: nos encargamos de la dirección de arte y la escenografía.',ru:'Полный продакшн: мы отвечали за арт-дирекшн и оформление съёмочной площадки.'}},
 {u:'https://www.youtube.com/watch?v=UZnua8dMTwg',img:'v2',t:'Sea the Light',w:1280,h:624,
  k:{he:'שיר מקורי',en:'Original song',es:'Canción original',ru:'Оригинальная песня'},
  d:{he:'בחסותנו: לקחנו חלק בצילום ובהפקה, ליווינו את העריכה וביצענו את תיקון הצבע.',en:'Under our wing: we were part of the shoot and production, guided the editing and did the color correction.',es:'Bajo nuestra ala: participamos en la grabación y la producción, asesoramos la edición e hicimos la corrección de color.',ru:'Под нашим крылом: мы участвовали в съёмке и продакшне, курировали монтаж и сделали цветокоррекцию.'}}];
// GALERÍA: para agregar una foto, ponla en resolveil/img y escribe su nombre (sin .jpg) en la lista que corresponde.
// FOTOS RECIENTES (inicio y Destacados): salen solas, son las de número más alto. Dale a cada foto nueva el siguiente número (p43, p44...).
const GAL=[
 {c:'r',f:['p14','p10','p07','p11','p02','p05','p09','p01','p13']},  // Retratos
 {c:'a',f:['p04','p39','p20','p40','p22','p38','p21','p41','p23','p42']}, // Editorial (portadas, Joker, catrinas)
 {c:'e',f:['p19','p16','p18','p03','p17','p08','p12']},             // Sesiones conceptuales
 {c:'f',f:['p25','p24']},                                           // Familiar (sesiones íntimas)
 {c:'v',f:['p26','p27','p28','p29','p30','p31','p32','p33','p34']}, // Eventos (festival en el desierto)
 {c:'m',f:['p06','p15']}];                                          // Música y video
const num=f=>+(f.match(/\d+/)||[0])[0];
// Las n fotos más nuevas: [{f:'p42',k:1}] (k = número de la categoría en GAL).
const recent=n=>GAL.flatMap((g,k)=>g.f.map(f=>({f,k}))).sort((a,b)=>num(b.f)-num(a.f)).slice(0,n);
return {VID,GAL,recent};
})();
