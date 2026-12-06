"""Fix parameter badge, mojibake, JS + Python snippets in both pages."""
from pathlib import Path

FILES = [
    Path(__file__).resolve().parents[1] / "index.html",
    Path(r"C:\workspace\kapas-tts-gh-pages\index.html"),
]

JS_OLD = '''<pre><code><span class="text-code-accent">import</span> { KapasTTS, playAudio } <span class="text-code-accent">from</span> <span class="text-pandan-tint">&#39;@suarify/kapas-tts@0.2.3&#39;</span>;
<span class="text-code-accent">const</span> tts = <span class="text-code-accent">await</span> KapasTTS.<span class="text-code-text">load</span>();
<span class="text-code-accent">const</span> r = <span class="text-code-accent">await</span> tts.<span class="text-code-text">synthesize</span>(<span class="text-pandan-tint">&#39;Selamat pagi, apa khabar?&#39;</span>, { <span class="text-code-muted">preset:</span> <span class="text-pandan-tint">&#39;kamarul&#39;</span> });
<span class="text-code-text">playAudio</span>(r); <span class="text-code-muted">// 513k params â€¢ 6 voice styles â€¢ no server</span></code></pre>'''

JS_NEW = '''<pre><code><span class="text-code-accent">import</span> { KapasTTS, playAudio } <span class="text-code-accent">from</span> <span class="text-pandan-tint">&#39;https://cdn.jsdelivr.net/npm/@suarify/kapas-tts@0.2.3/dist/index.js&#39;</span>;
<span class="text-code-accent">const</span> tts = <span class="text-code-accent">await</span> KapasTTS.<span class="text-code-text">load</span>();
<span class="text-code-accent">const</span> r = <span class="text-code-accent">await</span> tts.<span class="text-code-text">synthesize</span>(<span class="text-pandan-tint">&#39;Selamat pagi, apa khabar?&#39;</span>, { <span class="text-code-muted">preset:</span> <span class="text-pandan-tint">&#39;kamarul&#39;</span> });
<span class="text-code-text">playAudio</span>(r); <span class="text-code-muted">// 513k params · 6 voice styles · no server</span></code></pre>'''

PY_OLD = '''<pre><code><span class="text-code-accent">from</span> kapas_tts <span class="text-code-accent">import</span> KapasTTS
tts = KapasTTS.<span class="text-code-text">from_pretrained</span>(<span class="text-pandan-tint">&#39;suarify/kapas-tts&#39;</span>)
audio = tts.<span class="text-code-text">synthesize</span>(<span class="text-pandan-tint">&#39;Selamat pagi, apa khabar?&#39;</span>, voice=<span class="text-pandan-tint">&#39;aina&#39;</span>)
audio.<span class="text-code-text">save</span>(<span class="text-pandan-tint">&#39;suara.wav&#39;</span>) <span class="text-code-muted"># 200K params, offline ONNX</span></code></pre>'''

PY_NEW = '''<pre><code><span class="text-code-accent">import</span> urllib.request, json, pathlib
base = <span class="text-pandan-tint">&#39;https://huggingface.co/Suarify/kapas-katijah-0.1/resolve/main/&#39;</span>
<span class="text-code-accent">for</span> name <span class="text-code-accent">in</span> [<span class="text-pandan-tint">&#39;manifest.json&#39;</span>, <span class="text-pandan-tint">&#39;weights.bin&#39;</span>, <span class="text-pandan-tint">&#39;piper-phoneme-config.json&#39;</span>, <span class="text-pandan-tint">&#39;ms_dict&#39;</span>, <span class="text-pandan-tint">&#39;ms&#39;</span>]:
    pathlib.Path(name).write_bytes(urllib.request.urlopen(base + name).read())
m = json.loads(pathlib.Path(<span class="text-pandan-tint">&#39;manifest.json&#39;</span>).read_text())
<span class="text-code-accent">print</span>(<span class="text-pandan-tint">&#39;loaded&#39;</span>, m[<span class="text-pandan-tint">&#39;total_parameters&#39;</span>], <span class="text-pandan-tint">&#39;params&#39;</span>) <span class="text-code-muted"># standard library only, no pip package</span></code></pre>'''

for p in FILES:
    if not p.exists():
        continue
    t = p.read_text(encoding="utf-8")
    print(p.name, "js:", JS_OLD in t, "py:", PY_OLD in t)
    t = t.replace("200K PARAMS", "513K PARAMS")
    t = t.replace("Suarify â€¢ &lt; 1MB Edge AI", '<a href="https://suarify.my" target="_blank" rel="noopener noreferrer" class="underline">Suarify</a> · &lt; 1MB Edge AI')
    t = t.replace(" â€¢ ", " · ")
    t = t.replace(JS_OLD, JS_NEW)
    t = t.replace(PY_OLD, PY_NEW)
    p.write_text(t, encoding="utf-8")
    print("  ->", "513K" in t, "urllib" in t)
