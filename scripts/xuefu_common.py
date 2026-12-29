"""xuefu_g<年級>.py 共用：u(康軒, 翰林, 南一) 把單元簡稱換成 ID

簡稱：康軒 '3u-u1'／'3d-u1'（u 上學期、d 下學期）、翰林和南一 '3a-u1'／'3b-u1'（a 上、b 下）；
後面接 '|說明' 代表手冊寫的和指標不完全一樣（會顯示在卡片上）；只有 '|說明' 代表手冊沒有列出對應的單元。
"""
import json, pathlib
_ALL = [x['id'] for x in json.loads((pathlib.Path(__file__).resolve().parent.parent / 'data/units.json').read_text('utf8'))]


def _kx(s):
    hit = [i for i in _ALL if i.startswith(s + '-')]
    assert len(hit) == 1, f'康軒單元簡稱對不到：{s}'
    return hit[0]


def u(k, h, n):
    f = lambda s, m: [dict(zip(('id', 'note'), [m(x.split('|')[0]) if x[0] != '|' else ''] + x.split('|')[1:])) for x in s]
    return dict(kangxuan=f(k, _kx), hanlin=f(h, lambda x: 'hl-' + x), nani=f(n, lambda x: 'nn-' + x))
