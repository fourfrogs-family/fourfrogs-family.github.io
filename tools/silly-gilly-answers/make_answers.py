"""Build the Silly Gilly answers feature into a page.
   python3 make_answers.py trial <endpoint-or-empty>  -> site/silly-gilly/answers-trial.html (noindex)
   python3 make_answers.py live  <endpoint>           -> site/silly-gilly/index.html
Reads site/silly-gilly/index.html first, builds in memory, writes only after every insert succeeded."""
import sys
mode, url = sys.argv[1], (sys.argv[2] if len(sys.argv) > 2 else '')
src = 'site/silly-gilly/index.html'
s = open(src, encoding='utf-8').read()
if 'id="ansForm"' in s or 'ANSWERS_URL' in s: sys.exit('already built in')
def rep(a, b):
    global s
    if s.count(a) != 1: sys.exit('miss: ' + a[:70])
    s = s.replace(a, b)
css = """.ans{display:flex;flex-direction:column;gap:8px;margin-top:6px}
.ans ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
.ans li{background:#f8f5ee;border-left:4px solid #cad942;border-radius:6px;padding:6px 10px;font-size:17px}
.ans textarea{font:400 17px/1.4 Inter,sans-serif;border:2px solid #8a6a8d;border-radius:10px;padding:8px 10px;min-height:64px;resize:vertical;width:100%;box-sizing:border-box}
.ans textarea:focus-visible{outline:3px solid #351f38;outline-offset:2px}
.ans .hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}
.ans .note{margin:0;font-size:15px;color:#4a2f4e}
.ans .msg{margin:0;font-size:15px;font-weight:600;color:#351f38;min-height:1em}
</style>
</head>"""
rep('</style>\n</head>', css)
if mode == 'trial':
    rep('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta name="robots" content="noindex">')
js_top = "var ANSWERS_URL=%r, APPROVED={};\nif(ANSWERS_URL&&window.fetch) fetch(ANSWERS_URL+'?list=1').then(function(r){return r.json();}).then(function(d){(d.answers||[]).forEach(function(x){(APPROVED[x.c]=APPROVED[x.c]||[]).push(x.a);}); drawCard();}).catch(function(){});\n" % url
rep("function draw(){drawWheel();drawCard();}", js_top + "function draw(){drawWheel();drawCard();}")
deck = """  var cid=k+':'+ms[ci][0], got=APPROVED[cid]||[];
  h+='<div class="ans">'+(got.length?'<ul>'+got.slice(0,st.more?50:5).map(function(a){return '<li>'+esc(a)+'</li>';}).join('')+'</ul>'+(got.length>5&&!st.more?'<div class="row"><button type="button" class="btn" data-act="more">More answers</button></div>':''):'')
    +'<form id="ansForm" data-card="'+cid+'" data-q="'+esc(ms[ci][1])+'"><textarea name="answer" maxlength="200" aria-label="Your answer" placeholder="Your answer"></textarea><span class="hp" aria-hidden="true"><input name="website" tabindex="-1" autocomplete="off"></span>'
    +'<p class="note">Answers show here after review. Please leave out anyone\\u2019s personal details.</p><div class="row"><button type="submit" class="btn dark">Send</button></div><p class="msg" role="status"></p></form></div>';
  h+='<div class="row"><button type="button" class="btn" data-act="next">Next card</button></div></div>';"""
rep("""  h+='<div class="row"><button type="button" class="btn" data-act="next">Next card</button></div></div>';""", deck)
rep("else if(act==='next'){st.card=", "else if(act==='more'){st.more=true; drawCard();}\n  else if(act==='next'){st.more=false; st.card=")
submit = """document.getElementById('dossier').addEventListener('submit',function(e){
  var f=e.target; if(f.id!=='ansForm') return; e.preventDefault();
  var msg=f.querySelector('.msg'), btn=f.querySelector('button[type=submit]'), a=f.answer.value.trim();
  if(!a){msg.textContent='Write an answer first.'; f.answer.focus(); return;}
  if(!ANSWERS_URL){msg.textContent='Answers aren\\u2019t switched on yet.'; return;}
  btn.disabled=true; msg.textContent='Sending\\u2026';
  fetch(ANSWERS_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({card:f.getAttribute('data-card'),question:f.getAttribute('data-q'),answer:a,website:f.website.value})})
   .then(function(r){return r.json();}).then(function(d){ if(d.ok){f.answer.value=''; msg.textContent='Thanks! It\\u2019ll show here after review.';} else {msg.textContent=d.why==='busy'?'Lots of answers today. Please try again tomorrow.':'That didn\\u2019t send. Please try again.';} btn.disabled=false;})
   .catch(function(){msg.textContent='That didn\\u2019t send. Please try again.'; btn.disabled=false;});
});
draw(); fit();"""
rep("draw(); fit();", submit)
out = 'site/silly-gilly/answers-trial.html' if mode == 'trial' else src
open(out, 'w', encoding='utf-8').write(s)
print('wrote', out)
