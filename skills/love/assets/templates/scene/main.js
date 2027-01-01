// Optional scene setup: keep approved HTML content visible even without Canvas.
const canvas=document.querySelector("canvas");
if(canvas){const ctx=canvas.getContext("2d");if(!ctx) canvas.hidden=true;}
