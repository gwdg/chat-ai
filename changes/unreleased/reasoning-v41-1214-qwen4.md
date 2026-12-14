Set the reasoning levels for DeepSeek V4.1 Flash 1214 and Qwen4 35B A3B.

`front/src/config/models/deepseek-v4.1-flash-1214.json` lists the levels DeepSeek
documents for that model — `low` (50), `high` (75), `max` (100) — plus `none`
for thinking off; the earlier V4.1 config carried OpenAI-style `xhigh`, which
DeepSeek does not document. `front/src/config/models/qwen4-35b-a3b.json` lists
Qwen4's own levels, `off`, `low`, `high`, `xhigh`. Both default to index 0, so
thinking is off until the user raises the slider.
