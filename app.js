const demo = new Uint8Array([
  0x49,0x48,0x44,0x52,0,0x1A,0,0,0x4D,0x79,0x20,0x48,0x65,0x78,0x20,0x46,
  0x69,0x6C,0x65,0,1,2,3,4,5,6,7,8,9,10,11,12,
  0xDE,0xAD,0xBE,0xEF,0x50,0x52,0x4F,0x4A,0x45,0x43,0x54,0,0x53,0x54,0x55,0x44,
  0x49,0x4F,0x20,0x32,0x30,0x32,0x36,0xFF,0xFE,0xFD,0xFC,0x1F,0x8B,8,0,
  0,0,0,0,3,0xED,0xC1,0x31,10,0x80,0x20,12,0x45,0x2A,0x80,
  0x48,0x65,0x78,0x20,0x45,0x64,0x69,0x74,0x6F,0x72,0x20,0x44,0x61,0x74,0x61,
  0,0x42,0x49,0x4E,0x41,0x52,0x59,0,0,0,0x10,0x20,0x30,0x40,
  0x50,0x60,0x70,0x80,0x90,0xA0,0xB0,0xC0,0xD0,0xE0,0xF0,0x13,
  0x37,0,0xFF,0x41,0x42,0x43,0x44,0x45,0x46,0x47,0x48,0x49,0x4A,0x4B,0x4C,0x4D
]);
let bytes=demo.slice(),originalBytes=demo.slice(),selected=0,modified=new Set(),undo=[],redo=[],fileName="untitled.bin",editNibble=0;
const heading=document.querySelector("#hexHeading"),content=document.querySelector("#hexContent"),fileInput=document.querySelector("#fileInput");
for(let i=0;i<16;i++){const s=document.createElement("span");s.textContent=i.toString(16).toUpperCase().padStart(2,"0");heading.appendChild(s)}
const hex=n=>n.toString(16).toUpperCase().padStart(2,"0");
const printable=n=>n>=32&&n<=126?String.fromCharCode(n):".";
function render(){
  content.replaceChildren();
  for(let row=0;row<Math.ceil(bytes.length/16);row++){
    const start=row*16,el=document.createElement("div");el.className="hex-row";
    const offset=document.createElement("div");offset.className="offset-cell";offset.textContent=start.toString(16).toUpperCase().padStart(8,"0");
    const grid=document.createElement("div");grid.className="byte-grid";
    for(let col=0;col<16;col++){
      const index=start+col,cell=document.createElement("button");cell.className="byte-cell";cell.dataset.offset=index;
      if(index<bytes.length){cell.textContent=hex(bytes[index]);cell.title="Select, then type hex digits to edit";if(index===selected)cell.classList.add("selected");if(modified.has(index))cell.classList.add("modified");cell.addEventListener("click",()=>select(index))}
      grid.appendChild(cell);
    }
    const ascii=document.createElement("div");ascii.className="ascii-cell";
    for(let col=0;col<16&&start+col<bytes.length;col++){const i=start+col,s=document.createElement("span");s.textContent=printable(bytes[i]);if(i===selected)s.className="selected-ascii";ascii.appendChild(s)}
    el.append(offset,grid,ascii);content.appendChild(el);
  }
  updateStatus();updateSearch();
}
function select(index){if(index>=bytes.length)return;selected=index;editNibble=0;document.querySelectorAll(".byte-cell.selected,.selected-ascii").forEach(e=>e.classList.remove("selected","selected-ascii"));const cell=document.querySelector(`.byte-cell[data-offset="${index}"]`);if(cell)cell.classList.add("selected");const row=Math.floor(index/16),char=content.children[row]?.querySelector(".ascii-cell")?.children[index%16];if(char)char.className="selected-ascii";updateInspector();updateStatus()}
function updateInspector(){const b=bytes[selected]??0;document.querySelector("#offsetValue").textContent="0x"+selected.toString(16).toUpperCase().padStart(8,"0");document.querySelector("#hexValue").textContent=hex(b);document.querySelector("#decimalValue").textContent=b;document.querySelector("#binaryValue").textContent=b.toString(2).padStart(8,"0");document.querySelector("#asciiValue").textContent=printable(b);document.querySelector("#rangeProgress").style.width=(bytes.length>1?selected/(bytes.length-1)*100:0)+"%"}
function updateStatus(){document.querySelector("#sizeStatus").textContent=bytes.length.toLocaleString()+" byte"+(bytes.length===1?"":"s");document.querySelector("#rangeEnd").textContent=bytes.length-1;document.querySelector("#positionStatus").textContent=`Ln ${Math.floor(selected/16)+1}, Col ${selected%16+1}`;document.querySelector("#undoButton").disabled=!undo.length;document.querySelector("#redoButton").disabled=!redo.length;document.querySelector("#clearByteButton").disabled=bytes.length===0}
function dirty(value){document.querySelectorAll("#sidebarDirty,#tabDirty").forEach(e=>e.classList.toggle("visible",value))}
function updateModified(index){if(bytes[index]===originalBytes[index])modified.delete(index);else modified.add(index);dirty(modified.size>0)}
function setByte(index,value){const old=bytes[index];if(old===value)return;undo.push({index,old,new:value});redo=[];bytes[index]=value;updateModified(index)}
function changeByte(){const value=prompt("Enter a two-digit hex byte:",hex(bytes[selected]));if(value===null)return;const input=value.trim();if(!/^[0-9a-f]{1,2}$/i.test(input)){window.alert("Enter a hexadecimal value from 00 to FF.");return}setByte(selected,parseInt(input,16));editNibble=0;render();select(selected)}
function editHexDigit(digit){const old=bytes[selected],value=editNibble===0?(digit<<4)|(old&0x0f):(old&0xf0)|digit;setByte(selected,value);editNibble++;render();updateInspector();if(editNibble===2){editNibble=0;if(selected<bytes.length-1)select(selected+1)}}
function clearSelectedByte(){if(selected<0||selected>=bytes.length)return;setByte(selected,0);editNibble=0;render();select(selected)}
function undoChange(){const c=undo.pop();if(!c)return;redo.push(c);bytes[c.index]=c.old;updateModified(c.index);selected=c.index;render();select(selected)}
function redoChange(){const c=redo.pop();if(!c)return;undo.push(c);bytes[c.index]=c.new;updateModified(c.index);selected=c.index;render();select(selected)}
let searchOffsets=[];
function updateSearch(){
  document.querySelectorAll(".byte-cell.search-match").forEach(cell=>cell.classList.remove("search-match"));
  searchOffsets=[];
  const query=document.querySelector("#searchInput").value.trim();
  if(!query)return;
  const spacedHex=/^(?:0x)?[0-9a-f]{2}(?:\s+(?:0x)?[0-9a-f]{2})*$/i.test(query);
  const compactHex=/^0x(?:[0-9a-f]{2})+$/i.test(query);
  const singleHex=/^[0-9a-f]{2}$/i.test(query);
  const hexSearch=spacedHex||compactHex||singleHex;
  let pattern;
  if(spacedHex||compactHex){
    const compact=query.replace(/0x/gi,"").replace(/\s/g,"");
    if(!/^(?:[0-9a-f]{2})+$/i.test(compact))return;
    pattern=compact.match(/.{2}/g).map(pair=>parseInt(pair,16));
  }else if(singleHex){
    pattern=[parseInt(query,16)];
  }else{
    pattern=Array.from(new TextEncoder().encode(query));
  }
  if(!pattern.length||pattern.length>bytes.length)return;
  const fold=value=>value>=65&&value<=90?value+32:value;
  for(let start=0;start<=bytes.length-pattern.length;start++){
    let matches=true;
    for(let offset=0;offset<pattern.length;offset++){
      const equal=hexSearch
        ?bytes[start+offset]===pattern[offset]
        :fold(bytes[start+offset])===fold(pattern[offset]);
      if(!equal){matches=false;break}
    }
    if(!matches)continue;
    searchOffsets.push(start);
    for(let offset=0;offset<pattern.length;offset++)
      document.querySelector(`.byte-cell[data-offset="${start+offset}"]`)?.classList.add("search-match");
  }
}
document.querySelector("#searchInput").addEventListener("input",updateSearch);
document.querySelector("#searchInput").addEventListener("keydown",e=>{if(e.key==="Enter"&&searchOffsets.length){const next=searchOffsets.find(offset=>offset>selected)??searchOffsets[0];select(next)}});
content.addEventListener("dblclick",e=>{if(e.target.classList.contains("byte-cell"))changeByte()});
document.addEventListener("keydown",e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="f"){e.preventDefault();document.querySelector("#searchInput").focus();return}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="z"){e.preventDefault();e.shiftKey?redoChange():undoChange();return}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="y"){e.preventDefault();redoChange();return}
  if(e.target instanceof HTMLElement&&(e.target.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)))return;
  if(e.key==="ArrowDown"){e.preventDefault();select(Math.min(selected+16,bytes.length-1))}
  else if(e.key==="ArrowUp"){e.preventDefault();select(Math.max(selected-16,0))}
  else if(e.key==="ArrowRight"){e.preventDefault();select(Math.min(selected+1,bytes.length-1))}
  else if(e.key==="ArrowLeft"){e.preventDefault();select(Math.max(selected-1,0))}
  else if(e.key==="Delete"||e.key==="Backspace"){e.preventDefault();clearSelectedByte()}
  else if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&/^[0-9a-f]$/i.test(e.key)){e.preventDefault();editHexDigit(parseInt(e.key,16))}
});
document.querySelector("#undoButton").addEventListener("click",undoChange);document.querySelector("#redoButton").addEventListener("click",redoChange);document.querySelector("#clearByteButton").addEventListener("click",clearSelectedByte);
document.querySelector("#toggleSidebar").addEventListener("click",()=>document.querySelector("#app").classList.toggle("sidebar-collapsed"));
document.querySelectorAll("#openButton,#openSidebarButton").forEach(b=>b.addEventListener("click",()=>fileInput.click()));
async function loadFile(file){
  try{
    bytes=new Uint8Array(await file.arrayBuffer());originalBytes=bytes.slice();
    selected=0;modified.clear();undo=[];redo=[];fileName=file.name;
    document.querySelector("#sidebarName").textContent=fileName;
    document.querySelector("#tabName").textContent=fileName;
    dirty(false);render();
    if(bytes.length)select(0);else updateInspector();
  }catch(error){
    console.error("Could not read the selected file.",error);
    window.alert(`Could not read "${file.name}". Please try another file.`);
  }
}
fileInput.addEventListener("change",async e=>{const file=e.target.files[0];if(file)await loadFile(file);fileInput.value=""});
let dragDepth=0;
function hasDraggedFiles(transfer){return Array.from(transfer?.types??[]).includes("Files")||(transfer?.files?.length??0)>0}
document.addEventListener("dragenter",event=>{
  if(!hasDraggedFiles(event.dataTransfer))return;
  event.preventDefault();dragDepth++;document.querySelector("#app").classList.add("drag-over");
  document.querySelector("#dropOverlay").setAttribute("aria-hidden","false");
});
document.addEventListener("dragover",event=>{
  if(hasDraggedFiles(event.dataTransfer)){event.preventDefault();event.dataTransfer.dropEffect="copy"}
});
document.addEventListener("dragleave",event=>{
  if(!hasDraggedFiles(event.dataTransfer))return;
  dragDepth=Math.max(0,dragDepth-1);
  if(dragDepth===0){document.querySelector("#app").classList.remove("drag-over");document.querySelector("#dropOverlay").setAttribute("aria-hidden","true")}
});
document.addEventListener("drop",async event=>{
  if(!hasDraggedFiles(event.dataTransfer))return;
  event.preventDefault();dragDepth=0;
  document.querySelector("#app").classList.remove("drag-over");
  document.querySelector("#dropOverlay").setAttribute("aria-hidden","true");
  const file=event.dataTransfer.files[0];
  if(file)await loadFile(file);
});
function download(){const blob=new Blob([bytes],{type:"application/octet-stream"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=fileName;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);originalBytes=bytes.slice();modified.clear();dirty(false);render()}
document.querySelector("#downloadButton").addEventListener("click",download);document.querySelector("#saveButton").addEventListener("click",download);

if (!window.location.hash) {
  window.history.replaceState(null, "", "#Hexeditor/hexLEDITOR");
}
document.title = "Hexeditory.org - Free Hex Editor";

render();select(0);
