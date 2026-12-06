"""Update demo pages: voice palette, own branding, correct links, npm 0.2.0."""
from pathlib import Path

FILES = [
    Path(__file__).resolve().parents[1] / "index.html",
    Path(r"C:\workspace\kapas-tts-gh-pages\index.html"),
]

SELECT_OLD = '''                    <option value="katijah-1.0">Suara: Katijah (1.0x Normal)</option>
                    <option value="katijah-0.85">Suara: Katijah (0.85x Perlahan)</option>
                    <option value="kamarul-1.0">Suara: Kamarul (1.0x Normal)</option>
                    <option value="kamarul-1.2">Suara: Kamarul (1.2x Pantas)</option>'''
SELECT_NEW = '''                    <option value="katijah">Katijah — suara asal</option>
                    <option value="kamarul">Kamarul — lebih dalam</option>
                    <option value="aina">Aina — lebih cerah</option>
                    <option value="hakim">Hakim — gelap & dalam</option>
                    <option value="manja">Manja — kecil & manja</option>
                    <option value="radio">Radio — nada terhad</option>'''

SYN_OLD = "function synthesize(text, lengthScale) {"
SYN_NEW = "function synthesize(text, style) {"
SYN_CALL = "var rc = VOICE_MOD._snt_voice_synthesize(fp, dp, ip, ids.length, lengthScale || 1.0, outp, cap);"
SYN_CALL_NEW = "var rc = VOICE_MOD._snt_voice_synthesize(fp, dp, ip, ids.length, (style && style.lengthScale) || 1.0, outp, cap);"

DO_old = '''        var vs = document.getElementById('voice-select');
        var v = (vs && vs.value) || 'katijah-1.0';
        var male = v.indexOf('kamarul') === 0;
        var lengthScale = v.indexOf('0.85') >= 0 ? 1.18 : (v.indexOf('1.2') >= 0 ? 0.84 : 1.0);
        voiceRate = v.indexOf('1.2') >= 0 ? 1.2 : (v.indexOf('0.85') >= 0 ? 0.85 : 1.0);
        try {
          var t0 = performance.now();
          var res = synthesize(text.trim(), lengthScale);
          var pcm = male ? pitchDown(res.pcm, res.sr, -4) : res.pcm;
          lastPcm = pcm;
          var dur = playPcm(pcm, res.sr, voiceRate);'''
DO_new = '''        var vs = document.getElementById('voice-select');
        var key = (vs && vs.value) || 'katijah';
        var style = VOICE_STYLES[key] || VOICE_STYLES.katijah;
        voiceRate = 1.0;
        try {
          var t0 = performance.now();
          var res = synthesize(text.trim(), style);
          var pcm = shapeVoice(res.pcm, res.sr, style);
          lastPcm = pcm;
          var dur = playPcm(pcm, res.sr, voiceRate);'''

SHAPE = '''      var VOICE_STYLES = {
        katijah: { label: 'Katijah', pitch: 0, brightness: 0, bass: 0, lowpassHz: 0, highpassHz: 0 },
        kamarul: { label: 'Kamarul', pitch: -4, brightness: -0.12, bass: 0.28, lowpassHz: 4200, highpassHz: 0 },
        aina:    { label: 'Aina', pitch: 3, brightness: 0.28, bass: 0, lowpassHz: 0, highpassHz: 0 },
        hakim:   { label: 'Hakim', pitch: -7, brightness: -0.2, bass: 0.35, lowpassHz: 3400, highpassHz: 0 },
        manja:   { label: 'Manja', pitch: 7, brightness: 0.4, bass: 0, lowpassHz: 0, highpassHz: 0 },
        radio:   { label: 'Radio', pitch: 0, brightness: 0, bass: 0, lowpassHz: 3200, highpassHz: 300 }
      };
      function lpFilter(input, sr, hz) {
        if (!hz || hz >= sr / 2) return input;
        var a = 1 - Math.exp(-2 * Math.PI * hz / sr), out = new Float32Array(input.length), y = 0;
        for (var i = 0; i < input.length; i++) { y += a * (input[i] - y); out[i] = y; }
        return out;
      }
      function shapeVoice(samples, sr, st) {
        var out = samples;
        if (st.pitch) {
          var f = Math.pow(2, st.pitch / 12), n = Math.round(out.length / f), p = new Float32Array(n);
          for (var i = 0; i < n; i++) { var s = i * f, i0 = Math.floor(s), i1 = Math.min(i0 + 1, out.length - 1), a = s - i0; p[i] = out[i0] * (1 - a) + out[i1] * a; }
          out = p;
        }
        var low = lpFilter(out, sr, st.lowpassHz);
        if (st.highpassHz) { var hp = lpFilter(out, sr, st.highpassHz); for (var j = 0; j < out.length; j++) out[j] -= hp[j]; }
        if (st.brightness) { for (var k = 0; k < out.length; k++) out[k] += st.brightness * (out[k] - low[k]); }
        if (st.bass) { for (var m = 0; m < out.length; m++) out[m] += st.bass * low[m]; }
        if (st.lowpassHz) out = low;
        var peak = 0; for (var q = 0; q < out.length; q++) peak = Math.max(peak, Math.abs(out[q]));
        if (peak > 0.999) for (var r = 0; r < out.length; r++) out[r] /= peak / 0.999;
        return out;
      }
'''

for p in FILES:
    if not p.exists():
        continue
    t = p.read_text(encoding="utf-8")
    t = t.replace(SELECT_OLD, SELECT_NEW)
    t = t.replace(SYN_OLD, SYN_NEW)
    t = t.replace(SYN_CALL, SYN_CALL_NEW)
    t = t.replace(DO_old, DO_new)
    if "var VOICE_STYLES" not in t:
        t = t.replace("      // Real Kapas TTS", SHAPE + "      // Real Kapas TTS")
    # own branding for the factory globals
    t = t.replace("SaanoG2P({ locateFile", "KapasG2P({ locateFile")
    t = t.replace("SaanoVoice({ locateFile", "KapasVoice({ locateFile")
    if "var KapasG2P = window.SaanoG2P" not in t:
        t = t.replace("      async function initKapas() {",
                      "      var KapasG2P = window.SaanoG2P, KapasVoice = window.SaanoVoice;\n      async function initKapas() {")
    # correct links
    t = t.replace("https://huggingface.co/suarify/kapas-tts", "https://huggingface.co/spaces/Suarify/kapas-tts")
    t = t.replace("https://github.com/suarify/kapas-tts\"", "https://github.com/suarify/kapas-tts-js\"")
    t = t.replace("github.com/suarify/kapas-tts<", "github.com/suarify/kapas-tts-js<")
    t = t.replace("'@suarify/kapas-tts'", "'@suarify/kapas-tts@0.2.0'")
    p.write_text(t, encoding="utf-8")
    print("updated", p, "| styles:", "VOICE_STYLES" in t, "| own globals:", "KapasG2P" in t)
