from pathlib import Path

FILES = [
    Path(__file__).resolve().parents[1] / "index.html",
    Path(r"C:\workspace\kapas-tts-gh-pages\index.html"),
]

JS_OLD = '''<pre><code><span class="text-code-accent">import</span> { KapasTTS } <span class="text-code-accent">from</span> <span class="text-pandan-tint">&#39;@suarify/kapas-tts&#39;</span>;
<span class="text-code-accent">const</span> tts = <span class="text-code-accent">await</span> KapasTTS.<span class="text-code-text">load</span>({ <span class="text-code-muted">quantization:</span> <span class="text-pandan-tint">&#39;int8&#39;</span> });
<span class="text-code-accent">const</span> wav = <span class="text-code-accent">await</span> tts.<span class="text-code-text">synthesize</span>(<span class="text-pandan-tint">&#39;Selamat pagi, apa khabar?&#39;</span>);
tts.<span class="text-code-text">play</span>(wav); <span class="text-code-muted">// 513k param model - open source</span></code></pre>'''

JS_NEW = '''<pre><code><span class="text-code-accent">import</span> { KapasTTS, playAudio } <span class="text-code-accent">from</span> <span class="text-pandan-tint">&#39;@suarify/kapas-tts@0.2.0&#39;</span>;
<span class="text-code-accent">const</span> tts = <span class="text-code-accent">await</span> KapasTTS.<span class="text-code-text">load</span>();
<span class="text-code-accent">const</span> r = <span class="text-code-accent">await</span> tts.<span class="text-code-text">synthesize</span>(<span class="text-pandan-tint">&#39;Selamat pagi, apa khabar?&#39;</span>, { <span class="text-code-muted">preset:</span> <span class="text-pandan-tint">&#39;kamarul&#39;</span> });
<span class="text-code-text">playAudio</span>(r); <span class="text-code-muted">// 513k params · 6 voice styles · no server</span></code></pre>'''

for p in FILES:
    if not p.exists():
        continue
    t = p.read_text(encoding="utf-8")
    print(p.name, "js old:", JS_OLD in t)
    t = t.replace(JS_OLD, JS_NEW)
    t = t.replace("Ready — Running Locally in Browser (WASM/ONNX)", "Ready — Kapas WASM · 100% offline")
    t = t.replace("Ready â€” Running Locally in Browser (WASM/ONNX)", "Ready — Kapas WASM · 100% offline")
    t = t.replace("v1.0.4-int8", "v0.2.0-npm")
    t = t.replace("Voice and Speed", "Voice")
    p.write_text(t, encoding="utf-8")
    print("updated", p)
