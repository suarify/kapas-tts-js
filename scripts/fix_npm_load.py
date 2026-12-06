from pathlib import Path
p = Path(__file__).resolve().parents[1] / "src" / "index.js"
t = p.read_text(encoding="utf-8")
OLD = '''    const upstreamG2P = window[G2P_GLOBAL];
    const upstreamVoice = window[VOICE_GLOBAL];
    if (!upstreamG2P || !upstreamVoice) throw new Error('@suarify/kapas-tts: runtime missing');
    const G2P = window.KapasG2P = upstreamG2P;
    const Voice = window.KapasVoice = upstreamVoice;
    const rc = G2P._snt_g2p_init();
    if (rc !== 0) throw new Error('@suarify/kapas-tts: G2P init rc=' + rc);
    return new KapasTTS({ G2P, Voice });'''
NEW = '''    const g2pFactory = window[G2P_GLOBAL];
    const voiceFactory = window[VOICE_GLOBAL];
    if (typeof g2pFactory !== 'function' || typeof voiceFactory !== 'function')
      throw new Error('@suarify/kapas-tts: runtime factories missing');
    const locateFile = (name) => joinUrl(assetBase, name);
    const [G2P, Voice] = await Promise.all([
      g2pFactory({ locateFile }),
      voiceFactory({ locateFile }),
    ]);
    window.KapasG2P = G2P;
    window.KapasVoice = Voice;
    const rc = G2P._snt_g2p_init();
    if (rc !== 0) throw new Error('@suarify/kapas-tts: G2P init rc=' + rc);
    return new KapasTTS({ G2P, Voice });'''
print("load found:", OLD in t)
t = t.replace(OLD, NEW)
p.write_text(t, encoding="utf-8")
