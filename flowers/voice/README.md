# Flower Garden voices

The four MP3 files hold short spoken cues for the bee and butterfly. Each entry in `timings.json` gives the start and duration in seconds. The browser decodes one language at a time. Speech uses no microphone or network connection.

The recordings were synthesized with Piper. The original voice model cards credit the speakers and training data.

| Language | Voice |
| --- | --- |
| English (US) | [Amy](https://huggingface.co/rhasspy/piper-voices/blob/main/en/en_US/amy/medium/MODEL_CARD) |
| Spanish (Mexico) | [Ald](https://huggingface.co/rhasspy/piper-voices/blob/main/es/es_MX/ald/medium/MODEL_CARD) |
| Dutch (Netherlands) | [Ronnie](https://huggingface.co/rhasspy/piper-voices/blob/main/nl/nl_NL/ronnie/medium/MODEL_CARD) |
| Polish | [Gosia](https://huggingface.co/rhasspy/piper-voices/blob/main/pl/pl_PL/gosia/medium/MODEL_CARD) |

To change a cue, edit its translation in `lines.json`. Install `piper-tts==1.9.0`, `numpy` and `soundfile` in a Python environment. Unpack each matching `vits-piper-<voice>-medium` archive from the [voice model release](https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models) into one directory. Run `python flowers/voice/render.py <model-directory>`, then `python build.py`. A normal game build uses the checked-in recordings.
