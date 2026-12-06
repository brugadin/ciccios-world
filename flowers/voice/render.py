"""Regenerate the embedded recordings with piper-tts, numpy and soundfile.

Pass the directory containing the unpacked sherpa-onnx Piper voice models.
The web build consumes the checked-in MP3s and timings without these tools.
"""
import json
import sys
from pathlib import Path

import numpy as np
from piper_tts import PiperVoice, SynthesisConfig
import soundfile as sf

HERE = Path(__file__).resolve().parent
MODELS = {"en": "en_US-amy-medium", "es": "es_MX-ald-medium",
          "nl": "nl_NL-ronnie-medium", "pl": "pl_PL-gosia-medium"}


def render(language, name, model_root, lines):
    model = model_root / ("vits-piper-" + name)
    engine = PiperVoice.load(model / (name + ".onnx"))
    style = SynthesisConfig(length_scale=1.04, noise_scale=.5, noise_w_scale=.333)
    rate = engine.config.sample_rate
    clips, timings, frames = [], {}, 0
    for key, words in lines.items():
        chunks = [chunk.audio_float_array for chunk in engine.synthesize(words, style)]
        samples = np.concatenate(chunks)
        voiced = np.flatnonzero(np.abs(samples) > 0.006)
        if not len(voiced):
            raise ValueError(f"No speech for {language}/{key}")
        samples = samples[max(0, voiced[0]-int(.05*rate)):voiced[-1]+int(.10*rate)]
        samples = samples * (.85 / max(.1, np.max(np.abs(samples))))
        timings[key] = [round(frames/rate, 4), round(len(samples)/rate, 4)]
        gap = np.zeros(int(.22*rate), dtype=np.float32)
        clips.extend([samples, gap])
        frames += len(samples) + len(gap)
    sf.write(HERE / (language + ".mp3"), np.concatenate(clips), rate, format="MP3",
             compression_level=.65)
    return timings


if __name__ == "__main__":
    lines = json.loads((HERE / "lines.json").read_text(encoding="utf-8"))
    times = {}
    for language, model in MODELS.items():
        times[language] = render(language, model, Path(sys.argv[1]).resolve(), lines[language])
        print(f"Recorded {language}", flush=True)
    (HERE / "timings.json").write_text(json.dumps(times, indent=2) + "\n", encoding="utf-8")
