// Tool Navigation
document.getElementById("toolNav").addEventListener("click", function(e) {
  if (e.target.classList.contains("tool-nav-btn")) {
    document.querySelectorAll(".tool-nav-btn").forEach(function(b) { b.classList.remove("active"); });
    e.target.classList.add("active");
    var tool = e.target.dataset.tool;
    document.querySelectorAll(".tool-section").forEach(function(s) { s.classList.remove("active"); });
    document.getElementById("tool-" + tool).classList.add("active");
  }
});

function showToast(msg) {
  var t = document.getElementById("toast");
  t.textContent = msg; t.classList.add("show");
  clearTimeout(t._timeout);
  t._timeout = setTimeout(function() { t.classList.remove("show"); }, 2000);
}

// Image Compress
var currentImage = null, compressedBlob = null;
var dropZone = document.getElementById("dropZone");
var imgInput = document.getElementById("imgInput");

dropZone.addEventListener("click", function() { imgInput.click(); });
dropZone.addEventListener("dragover", function(e) { e.preventDefault(); dropZone.classList.add("dragover"); });
dropZone.addEventListener("dragleave", function() { dropZone.classList.remove("dragover"); });
dropZone.addEventListener("drop", function(e) {
  e.preventDefault(); dropZone.classList.remove("dragover");
  if (e.dataTransfer.files[0]) loadImage(e.dataTransfer.files[0]);
});
imgInput.addEventListener("change", function(e) { if (e.target.files[0]) loadImage(e.target.files[0]); });
document.getElementById("quality").addEventListener("input", function() {
  document.getElementById("qualityVal").textContent = this.value + "%";
});

function loadImage(file) {
  if (!file.type.startsWith("image/")) { showToast("请选择图片文件"); return; }
  if (file.size > 20971520) { showToast("文件不能超过20MB"); return; }
  var reader = new FileReader();
  reader.onload = function(e) {
    var img = new Image();
    img.onload = function() {
      currentImage = img; compressedBlob = null;
      document.getElementById("previewImg").src = e.target.result;
      document.getElementById("previewImg").style.display = "block";
      document.getElementById("imgStats").style.display = "flex";
      document.getElementById("origSize").textContent = formatBytes(file.size);
      document.getElementById("imgRes").textContent = img.naturalWidth + "\u00d7" + img.naturalHeight;
      document.getElementById("compSize").textContent = "-";
      document.getElementById("compRatio").textContent = "-";
      document.getElementById("compressBtn").disabled = false;
      document.getElementById("downloadImg").disabled = true;
      dropZone.style.display = "none";
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

document.getElementById("compressBtn").addEventListener("click", function() {
  if (!currentImage) return;
  var quality = parseInt(document.getElementById("quality").value) / 100;
  var format = document.getElementById("imgFormat").value;
  var canvas = document.createElement("canvas");
  canvas.width = currentImage.naturalWidth; canvas.height = currentImage.naturalHeight;
  var ctx = canvas.getContext("2d");
  ctx.drawImage(currentImage, 0, 0);
  canvas.toBlob(function(blob) {
    compressedBlob = blob;
    document.getElementById("compSize").textContent = formatBytes(blob.size);
    var origText = document.getElementById("origSize").textContent;
    var origBytes = origText.includes("MB") ? parseFloat(origText) * 1048576 :
      (origText.includes("KB") ? parseFloat(origText) * 1024 : parseFloat(origText));
    var ratio = origBytes > 0 ? ((1 - blob.size / origBytes) * 100).toFixed(1) : 0;
    document.getElementById("compRatio").textContent = ratio + "%";
    document.getElementById("downloadImg").disabled = false;
    document.getElementById("previewImg").src = URL.createObjectURL(blob);
    showToast("压缩完成！");
  }, format, quality);
});

document.getElementById("downloadImg").addEventListener("click", function() {
  if (!compressedBlob) return;
  var ext = document.getElementById("imgFormat").value.split("/")[1];
  downloadBlob(compressedBlob, "compressed." + ext);
});

document.getElementById("resetImg").addEventListener("click", function() {
  currentImage = null; compressedBlob = null;
  document.getElementById("previewImg").style.display = "none";
  document.getElementById("imgStats").style.display = "none";
  document.getElementById("compressBtn").disabled = true;
  document.getElementById("downloadImg").disabled = true;
  dropZone.style.display = "block"; imgInput.value = "";
});

function formatBytes(bytes) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / 1048576).toFixed(2) + " MB";
}

function downloadBlob(blob, filename) {
  var url = URL.createObjectURL(blob);
  var a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

// QR Code - uses qrcode CDN library
var qrDebounce = null;
function generateQR() {
  clearTimeout(qrDebounce);
  qrDebounce = setTimeout(function() {
    var canvas = document.getElementById("qrCanvas");
    var size = parseInt(document.getElementById("qrSize").value);
    var text = document.getElementById("qrText").value.trim();
    var color = document.getElementById("qrColor").value;
    canvas.width = canvas.height = size;
    var ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, size, size);
    if (!text) return;
    if (typeof QRCode === "undefined") {
      ctx.fillStyle = "#999"; ctx.font = "14px sans-serif";
      ctx.fillText("QR库加载中...", 10, 20); return;
    }
    QRCode.toCanvas(canvas, text, {
      width: size,
      margin: 2,
      color: { dark: color, light: "#ffffff" },
      errorCorrectionLevel: "M"
    }, function(err) { if (err) console.error(err); });
  }, 200);
}

document.getElementById("genQR").addEventListener("click", generateQR);
document.getElementById("qrText").addEventListener("input", generateQR);
document.getElementById("qrSize").addEventListener("input", function() {
  document.getElementById("qrSizeVal").textContent = this.value + "px"; generateQR();
});
document.getElementById("qrColor").addEventListener("input", generateQR);
document.getElementById("downloadQR").addEventListener("click", function() {
  document.getElementById("qrCanvas").toBlob(function(blob) { downloadBlob(blob, "qrcode.png"); });
});
// Delay initial generation to let CDN script load
setTimeout(function() { generateQR(); }, 500);

// JSON
document.getElementById("formatJSON").addEventListener("click", function() {
  try {
    var obj = JSON.parse(document.getElementById("jsonInput").value);
    document.getElementById("jsonResult").textContent = JSON.stringify(obj, null, 2);
    document.getElementById("jsonResult").className = "result-box success";
  } catch(e) {
    document.getElementById("jsonResult").textContent = "X " + e.message;
    document.getElementById("jsonResult").className = "result-box error";
  }
});
document.getElementById("compressJSON").addEventListener("click", function() {
  try {
    var obj = JSON.parse(document.getElementById("jsonInput").value);
    document.getElementById("jsonResult").textContent = JSON.stringify(obj);
    document.getElementById("jsonResult").className = "result-box success";
  } catch(e) {
    document.getElementById("jsonResult").textContent = "X " + e.message;
    document.getElementById("jsonResult").className = "result-box error";
  }
});
document.getElementById("validateJSON").addEventListener("click", function() {
  try {
    JSON.parse(document.getElementById("jsonInput").value);
    document.getElementById("jsonResult").textContent = "OK JSON!";
    document.getElementById("jsonResult").className = "result-box success";
  } catch(e) {
    document.getElementById("jsonResult").textContent = "X " + e.message;
    document.getElementById("jsonResult").className = "result-box error";
  }
});
document.getElementById("copyJSON").addEventListener("click", function() {
  var t = document.getElementById("jsonResult").textContent;
  if (t) { navigator.clipboard.writeText(t); showToast("Copied!"); }
});
document.getElementById("formatJSON").click();

// Base64
var base64Mode = "encode";
document.querySelectorAll("#tool-base64 .file-tab").forEach(function(tab) {
  tab.addEventListener("click", function() {
    document.querySelectorAll("#tool-base64 .file-tab").forEach(function(t) { t.classList.remove("active"); });
    this.classList.add("active");
    base64Mode = this.dataset.mode;
  });
});
document.getElementById("base64Convert").addEventListener("click", function() {
  var input = document.getElementById("base64Input").value;
  try {
    var result = base64Mode === "encode" ? btoa(unescape(encodeURIComponent(input))) : decodeURIComponent(escape(atob(input)));
    document.getElementById("base64Result").textContent = result;
    document.getElementById("base64Result").className = "result-box success";
  } catch(e) {
    document.getElementById("base64Result").textContent = "X " + e.message;
    document.getElementById("base64Result").className = "result-box error";
  }
});
document.getElementById("base64Copy").addEventListener("click", function() {
  var t = document.getElementById("base64Result").textContent;
  if (t) { navigator.clipboard.writeText(t); showToast("Copied!"); }
});
document.getElementById("base64Swap").addEventListener("click", function() {
  var input = document.getElementById("base64Input").value;
  var result = document.getElementById("base64Result").textContent;
  document.getElementById("base64Input").value = result;
  document.getElementById("base64Result").textContent = input;
  base64Mode = base64Mode === "encode" ? "decode" : "encode";
});

// Password
function generatePassword() {
  var len = parseInt(document.getElementById("pwLength").value);
  var chars = "";
  if (document.getElementById("pwUpper").checked) chars += "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  if (document.getElementById("pwLower").checked) chars += "abcdefghijklmnopqrstuvwxyz";
  if (document.getElementById("pwDigits").checked) chars += "0123456789";
  if (document.getElementById("pwSymbols").checked) chars += "!@#$%^&*()_+-=";
  if (!chars) { showToast("Pick at least one"); return; }
  var pw = "", array = new Uint32Array(len);
  crypto.getRandomValues(array);
  for (var i = 0; i < len; i++) pw += chars[array[i] % chars.length];
  document.getElementById("pwOutput").value = pw;
  var score = (len>=12?1:0)+(len>=16?1:0)+(document.getElementById("pwUpper").checked?1:0)+(document.getElementById("pwLower").checked?1:0)+(document.getElementById("pwDigits").checked?1:0)+(document.getElementById("pwSymbols").checked?1:0);
  var levels = ["Weak","Fair","Medium","Strong","V.Strong","Max"];
  document.getElementById("pwStrength").textContent = "Strength: " + levels[Math.min(score,5)];
}
document.getElementById("genPW").addEventListener("click", generatePassword);
document.getElementById("copyPW").addEventListener("click", function() {
  var pw = document.getElementById("pwOutput").value;
  if (pw) { navigator.clipboard.writeText(pw); showToast("Copied!"); }
});
document.getElementById("pwLength").addEventListener("input", function() {
  document.getElementById("pwLenVal").textContent = this.value;
});
generatePassword();

// Color
function updateColor(hex) {
  var r = parseInt(hex.slice(1,3),16), g = parseInt(hex.slice(3,5),16), b = parseInt(hex.slice(5,7),16);
  document.getElementById("hexVal").textContent = hex.toUpperCase();
  document.getElementById("rgbVal").textContent = "rgb(" + r + "," + g + "," + b + ")";
  var rn=r/255,gn=g/255,bn=b/255,max=Math.max(rn,gn,bn),min=Math.min(rn,gn,bn),l=(max+min)/2;
  var h=0,s=0;
  if(max!==min){var d=max-min;s=l>0.5?d/(2-max-min):d/(max+min);h=max===rn?((gn-bn)/d+(gn<bn?6:0)):max===gn?((bn-rn)/d+2):((rn-gn)/d+4);h=Math.round(h*60)}
  s=Math.round(s*100);l=Math.round(l*100);
  document.getElementById("hslVal").textContent = "hsl("+h+","+s+"%,"+l+"%)";
}
document.getElementById("colorPicker").addEventListener("input", function(){updateColor(this.value)});
document.getElementById("randomColor").addEventListener("click", function(){
  document.getElementById("colorPicker").value="#"+Math.floor(Math.random()*16777215).toString(16).padStart(6,"0");
  updateColor(document.getElementById("colorPicker").value);
});
document.getElementById("copyHex").addEventListener("click",function(){navigator.clipboard.writeText(document.getElementById("hexVal").textContent);showToast("Copied!")});
document.getElementById("copyRGB").addEventListener("click",function(){navigator.clipboard.writeText(document.getElementById("rgbVal").textContent);showToast("Copied!")});

function initPalette(){
  var pals=[["#4A90D9","#357ABD","#2C3E50","#1ABC9C","#16A085"],["#E74C3C","#C0392B","#F39C12","#E67E22","#D35400"],["#9B59B6","#8E44AD","#3498DB","#2980B9","#1ABC9C"],["#FF6B6B","#FF8E72","#FFA07A","#FFD93D","#6BCB77"]];var g=document.getElementById("paletteGrid");g.innerHTML="";pals.forEach(function(p){p.forEach(function(h){var s=document.createElement("div");s.className="color-swatch";s.style.background=h;s.textContent=h;s.addEventListener("click",function(){document.getElementById("colorPicker").value=h;updateColor(h)});g.appendChild(s)})});
}

// Counter
function updateCounter(){
  var t=document.getElementById("counterInput").value;
  document.getElementById("countTotal").textContent=t.length;
  document.getElementById("countCN").textContent=(t.match(/[\\u4e00-\\u9fff]/g)||[]).length;
  document.getElementById("countEN").textContent=(t.match(/[a-zA-Z]+/g)||[]).length;
  document.getElementById("countPara").textContent=t.split(/\\n\\s*\\n/).filter(function(p){return p.trim()}).length||(t.trim()?1:0);
  document.getElementById("countLine").textContent=t.split(/\\n/).length;
}
document.getElementById("counterInput").addEventListener("input",updateCounter);
updateCounter();

// URL
var urlMode="urlEncode";
document.querySelectorAll("#tool-urlcode .file-tab").forEach(function(tab){tab.addEventListener("click",function(){document.querySelectorAll("#tool-urlcode .file-tab").forEach(function(t){t.classList.remove("active")});this.classList.add("active");urlMode=this.dataset.mode})});
document.getElementById("urlConvert").addEventListener("click",function(){var i=document.getElementById("urlInput").value;try{var r=urlMode==="urlEncode"?encodeURIComponent(i):decodeURIComponent(i);document.getElementById("urlResult").textContent=r;document.getElementById("urlResult").className="result-box success"}catch(e){document.getElementById("urlResult").textContent="X "+e.message;document.getElementById("urlResult").className="result-box error"}});
document.getElementById("urlCopy").addEventListener("click",function(){var t=document.getElementById("urlResult").textContent;if(t)navigator.clipboard.writeText(t)});

initPalette();updateColor("#4A90D9");