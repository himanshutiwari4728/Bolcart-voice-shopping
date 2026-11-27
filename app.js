const $ = (id) => document.getElementById(id);
const STORAGE_KEY = "bolcart_demo_orders_v1";
let items = [];
let recognition = null;
let isRecording = false;

function setStatus(message){ $("voice-status").textContent = message; }
function normalise(s){ return s.toLowerCase().replace(/[।,!?]/g," ").replace(/\s+/g," ").trim(); }
const products = [
  {keys:["rice","chawal","ચોખા"], name:"Rice", unit:"kg"},
  {keys:["sugar","chini","cheeni","ખાંડ"], name:"Sugar", unit:"kg"},
  {keys:["atta","wheat flour","flour","ઘઉંનો લોટ"], name:"Wheat flour", unit:"kg"},
  {keys:["milk","doodh","દૂધ"], name:"Milk", unit:"litre"},
  {keys:["oil","tel","તેલ","mustard oil","sarson ka tel"], name:"Cooking oil", unit:"litre"},
  {keys:["soap","સાબુ"], name:"Soap", unit:"piece"},
  {keys:["tea","chai","ચા"], name:"Tea", unit:"packet"},
  {keys:["potato","aloo","બટાકા"], name:"Potato", unit:"kg"},
  {keys:["onion","pyaz","ડુંગળી"], name:"Onion", unit:"kg"},
  {keys:["dal","lentils","દાળ"], name:"Dal", unit:"kg"},
  {keys:["salt","namak","મીઠું"], name:"Salt", unit:"packet"},
  {keys:["bread","પાઉં"], name:"Bread", unit:"packet"},
  {keys:["eggs","egg","ande","ઇંડા"], name:"Eggs", unit:"piece"}
];
function extractQuantity(segment, defaultUnit){
  const m = segment.match(/(\d+(?:\.\d+)?|એક|दो|दोनों|એક|બે|ત્રણ|ચાર|પાંચ|દસ|एक|दो|तीन|चार|पांच|पाँच|दस)\s*(kg|kgs|kilo|kilos|કિલો|કિલો ગ્રામ|किलो|gram|grams|g|ગ્રામ|लीटर|लिटर|litre|liter|લિટર|ml|packet|packets|પેકેટ|पैकेट|piece|pieces|નંગ|નંગ|નગ|pcs)?/i);
  if(!m) return {qty:1,unit:defaultUnit};
  const words={"એક":1,"બે":2,"ત્રણ":3,"ચાર":4,"પાંચ":5,"दस":10,"एक":1,"दो":2,"तीन":3,"चार":4,"पांच":5,"पाँच":5};
  let qty=words[m[1]] ?? Number(m[1]);
  let raw=(m[2]||"").toLowerCase();
  let unit=defaultUnit;
  if(/kg|kilo|કિલો|किलो/.test(raw)) unit="kg";
  else if(/gram|ગ્રામ|^g$/.test(raw)) unit="g";
  else if(/lit|लिटर|लीटर|લિટર/.test(raw)) unit="litre";
  else if(/packet|પેકેટ|पैकेट/.test(raw)) unit="packet";
  else if(/piece|pcs|નંગ|નગ/.test(raw)) unit="piece";
  return {qty,unit};
}
function parseText(text){
  const raw = normalise(text);
  const found=[];
  for(const p of products){
    const key=p.keys.find(k=>raw.includes(normalise(k)));
    if(!key) continue;
    const idx=raw.indexOf(normalise(key));
    const segment=raw.slice(Math.max(0,idx-22),Math.min(raw.length,idx+normalise(key).length+18));
    const q=extractQuantity(segment,p.unit);
    found.push({name:p.name,qty:q.qty,unit:q.unit});
  }
  return found;
}
function addItems(newItems){
  let added=0;
  newItems.forEach(n=>{
    if(!n.name || !Number(n.qty)) return;
    const existing=items.find(i=>i.name.toLowerCase()===n.name.toLowerCase() && i.unit===n.unit);
    if(existing) existing.qty += Number(n.qty);
    else items.push({name:n.name,qty:Number(n.qty),unit:n.unit});
    added++;
  });
  renderItems();
  return added;
}
function renderItems(){
  const host=$("items");
  $("item-count").textContent=`${items.length} item${items.length===1?"":"s"}`;
  $("submit-order").disabled=items.length===0;
  if(!items.length){host.className="items empty";host.innerHTML='<div class="empty-icon">🧺</div><strong>Your list is empty</strong><p>Speak a list or try the sample order.</p>';return;}
  host.className="items";
  host.innerHTML=items.map((it,i)=>`<div class="item"><span class="item-name">${escapeHtml(it.name)}</span><span class="item-qty">${it.qty} ${escapeHtml(it.unit)}</span><button class="remove" data-remove="${i}" aria-label="Remove ${escapeHtml(it.name)}">×</button></div>`).join("");
  host.querySelectorAll("[data-remove]").forEach(btn=>btn.addEventListener("click",()=>{items.splice(Number(btn.dataset.remove),1);renderItems();}));
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function speak(text){
  if(!("speechSynthesis" in window)){setStatus("Spoken playback is not supported in this browser.");return;}
  window.speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(text);
  u.lang=$("language").value;
  window.speechSynthesis.speak(u);
}
function startRecognition(){
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){setStatus("Voice recognition is not available here. Use the text box or try Chrome on desktop/Android.");return;}
  if(isRecording){recognition.stop();return;}
  recognition=new SR();
  recognition.lang=$("language").value;
  recognition.interimResults=true;
  recognition.continuous=false;
  recognition.onstart=()=>{isRecording=true;$("mic").classList.add("recording");$("mic").querySelector("strong").textContent="Listening… tap to stop";setStatus("Listening. Say your shopping items naturally.");};
  recognition.onresult=(event)=>{
    let transcript="";
    for(let i=0;i<event.results.length;i++) transcript+=event.results[i][0].transcript+" ";
    $("transcript").value=transcript.trim();
    if(event.results[event.results.length-1].isFinal) setStatus("I heard: “"+transcript.trim()+"” — tap Add items from text to review.");
  };
  recognition.onerror=(e)=>setStatus(e.error==="not-allowed"?"Microphone permission was blocked. Allow it in browser settings.":"Voice input issue: "+e.error+". You can use the text fallback.");
  recognition.onend=()=>{isRecording=false;$("mic").classList.remove("recording");$("mic").querySelector("strong").textContent="Tap to speak";};
  recognition.start();
}
function loadOrders(){try{return JSON.parse(localStorage.getItem(STORAGE_KEY)||"[]");}catch(e){return [];}}
function saveOrders(orders){localStorage.setItem(STORAGE_KEY,JSON.stringify(orders));}
function submitOrder(){
  if(!items.length)return;
  const orders=loadOrders();
  const id="BC-"+Date.now().toString().slice(-7);
  const order={id,customer:$("customer-name").value.trim()||"Guest customer",created:new Date().toISOString(),status:"New",items:items.map(x=>({...x}))};
  orders.unshift(order);saveOrders(orders);
  items=[];renderItems();
  $("submit-status").textContent=`Order ${id} submitted. Open the Shopkeeper tab to view it.`;
  speak("Your shopping list has been submitted to the shopkeeper. Your order number is "+id);
  renderOrders();
}
function renderOrders(){
  const host=$("orders"),orders=loadOrders();
  if(!orders.length){host.className="orders empty";host.innerHTML='<div class="empty-icon">📦</div><strong>No orders yet</strong><p>Submit an order from the Customer tab to see it here.</p>';return;}
  host.className="orders";
  host.innerHTML=orders.map(o=>`<article class="order-card"><div class="order-top"><div><div class="order-id">${escapeHtml(o.id)}</div><div class="order-meta">${escapeHtml(o.customer)} · ${new Date(o.created).toLocaleString()}</div></div><select class="status-select" data-order="${escapeHtml(o.id)}" aria-label="Update status for ${escapeHtml(o.id)}"><option ${o.status==="New"?"selected":""}>New</option><option ${o.status==="Accepted"?"selected":""}>Accepted</option><option ${o.status==="Preparing"?"selected":""}>Preparing</option><option ${o.status==="Ready"?"selected":""}>Ready</option><option ${o.status==="Completed"?"selected":""}>Completed</option><option ${o.status==="Unavailable"?"selected":""}>Unavailable</option></select></div><div class="order-items">${o.items.map(i=>`${escapeHtml(i.name)} — <b>${i.qty} ${escapeHtml(i.unit)}</b>`).join("<br>")}</div></article>`).join("");
  host.querySelectorAll("[data-order]").forEach(sel=>sel.addEventListener("change",()=>{const list=loadOrders();const o=list.find(x=>x.id===sel.dataset.order);if(o){o.status=sel.value;saveOrders(list);}}));
}
function showView(view){
  $("customer-view").classList.toggle("hidden",view!=="customer");
  $("shopkeeper-view").classList.toggle("hidden",view!=="shopkeeper");
  document.querySelectorAll(".nav-btn").forEach(b=>b.classList.toggle("active",b.dataset.view===view));
  if(view==="shopkeeper")renderOrders();
}
document.querySelectorAll(".nav-btn").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.view)));
$("mic").addEventListener("click",startRecognition);
$("process").addEventListener("click",()=>{
  const t=$("transcript").value.trim();if(!t){setStatus("Please speak or enter a shopping sentence first.");return;}
  const parsed=parseText(t);const n=addItems(parsed);
  if(n){setStatus(`${n} item type(s) added. Please review the names and quantities.`);speak("I added "+parsed.map(p=>`${p.qty} ${p.unit} ${p.name}`).join(", ")+". Please review your list.");}
  else setStatus("I couldn't identify a supported item. Try a clearer phrase, such as “2 kg rice”, or use Quick fallback.");
});
$("demo").addEventListener("click",()=>{$("transcript").value="2 kg rice, 1 litre mustard oil, 5 kg atta, 1 packet sugar and 2 soaps";$("process").click();});
$("quick-add").addEventListener("click",()=>{
  const t=$("quick-item").value.trim();if(!t)return;
  let p=parseText(t);if(!p.length){const m=t.match(/^(.+?)\s+(\d+(?:\.\d+)?)\s*(kg|g|litre|liter|packet|piece)?$/i);if(m)p=[{name:m[1].trim(),qty:Number(m[2]),unit:m[3]||"piece"}];}
  if(p.length){addItems(p);$("quick-item").value="";}else setStatus("Couldn't parse that item. Try e.g. “1 packet tea”.");
});
$("quick-item").addEventListener("keydown",e=>{if(e.key==="Enter")$("quick-add").click();});
$("speak-list").addEventListener("click",()=>{if(!items.length){speak("Your shopping list is empty.");return;}speak("Your list contains "+items.map(i=>`${i.qty} ${i.unit} ${i.name}`).join(", "));});
$("submit-order").addEventListener("click",submitOrder);
$("clear-orders").addEventListener("click",()=>{if(confirm("Clear all demo orders from this browser?")){saveOrders([]);renderOrders();}});
renderItems();renderOrders();
