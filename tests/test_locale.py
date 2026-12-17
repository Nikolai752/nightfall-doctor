import json
import re
from pathlib import Path
root = Path(__file__).resolve().parents[1] / 'luci-app-nightfall-doctor'
po = (root / 'po/ru/nightfall-doctor.po').read_text()
js = (root / 'htdocs/luci-static/resources/view/nightfall-doctor/overview.js').read_text()
expected = {json.loads(a): json.loads(b) for a,b in re.findall(r'^msgid ("(?:[^"\\]|\\.)*")\nmsgstr ("(?:[^"\\]|\\.)*")$', po, re.M) if json.loads(a)}
match = re.search(r'var russian = (\{.*?\});', js, re.S)
assert match and json.loads(match[1]) == expected, 'Built-in translations and PO differ'
# Ensure literal UI texts and all label/status/message values are translated.
for name in ('labels', 'statuses', 'messages'):
    block = re.search(r'var ' + name + r' = \{(.*?)\};', js, re.S).group(1)
    for phrase in re.findall(r": '([^']*)'", block):
        assert phrase in expected, phrase
for phrase in re.findall(r"\btr\('([^']*)'\)", js):
    assert phrase in expected, phrase
print(f'Russian translation catalog: {len(expected)} entries synchronized')
