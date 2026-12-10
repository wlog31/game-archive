"""One-time import from mathverse; runtime has no dependency on the source repo."""
from pathlib import Path
import sys, shutil, re, json
source = Path(sys.argv[1]) if len(sys.argv)>1 else None
base = Path(__file__).resolve().parents[1] / 'public/games/items'
if source:
    shutil.copytree(source/'items', base, dirs_exist_ok=True)
hooks = {
 'black-white': ('  function update() {', "if (game.phase === 'finished') report(root, game.scores[0] === game.scores[1] ? 'draw' : game.scores[0] > game.scores[1] ? 'win' : 'loss', game.scores[0]);"),
 'ultimate-ttt': ('  function update() {', "if (game.winner) report(root, game.winner === 'draw' ? 'draw' : game.winner === (game.ai ? (game.ai === 'X' ? 'O' : 'X') : 'X') ? 'win' : 'loss', game.moves.length);"),
 'dots-boxes': ('  function update() {', "if (game.winner) report(root, game.winner === 'draw' ? 'draw' : game.winner === 'A' ? 'win' : 'loss', scores(game).A);"),
 'hidden-square': ('  function update() {', "if (game.winner) report(root, game.winner === 'draw' ? 'draw' : game.winner === 'A' ? 'win' : 'loss', game.moves.length);"),
 'cant-stop': ('  function update() {', "if (game.winner !== null) report(root, game.winner === 0 ? 'win' : 'loss', claimedCount(game, 0));"),
 'graph-territory': ('  function update() {', "if (game.finished) { const w = winners(game); report(root, w.length > 1 ? 'draw' : w[0] === 0 ? 'win' : 'loss', game.players[0].score); }"),
 'battleship': ('  function renderFinal() {', "if (game.over) report(root, game.winner === 0 ? 'win' : 'loss', game.players[0].turns);"),
 'code-breaker': ('  function renderFinal() {', "if (game.over && (!duel || duel.log.length >= duel.total)) report(root, duel ? (duel.scores[0] === duel.scores[1] ? 'draw' : duel.scores[0] > duel.scores[1] ? 'win' : 'loss') : game.won ? 'win' : 'loss', duel ? duel.scores[0] : turns());"),
 'function-blackbox': ('  function renderFinal() {', "if (game.over && !isDuel()) report(root, game.solved ? 'win' : 'loss', cost());"),
 'lights-out': ('  function update() {', "if (solved()) report(root, 'win', history.length);"),
 'money-bug': ('  function render() {', "if (game && isFinished(game)) report(root, game.mode === 'single' ? (game.round.result?.exit === game.round.result?.target ? 'win' : 'loss') : game.coins >= 10 ? 'win' : 'loss', game.coins);"),
 'potion-lab': ('  function draw() {', "if (state.solvedRounds.size === rounds.length) report(root, 'win', rounds.length);"),
 'equation-balance': ('  function draw() {', "if (state.solvedRounds.size === rounds.length) report(root, 'win', state.score);")
}
metadata=[]
for p in sorted(base.glob('*/index.js')):
 s=p.read_text(encoding='utf8'); id=p.parent.name
 if "../../runtime.js" in s: continue
 # Keep portable original engine + AI modules, replace only their integration layer.
 s='import { practice, report } from "../../runtime.js";\n'+s
 s=s.replace('./src/playground/items/', './games/items/')
 if id in hooks:
  needle,code=hooks[id]; assert needle in s,id
  s=s.replace(needle,needle+'\n    '+code,1)
 if id=='function-blackbox':
  s=s.replace('    const [a, b] = results;', "    const [a, b] = results;\n    const va = a.solved ? a.cost : Infinity, vb = b.solved ? b.cost : Infinity;\n    report(root, va === vb ? 'draw' : va < vb ? 'win' : 'loss', a.solved ? a.cost : 0);")
  # Observed input/output is the core game state; computed deductions are practice-only.
  s=s.replace('${deltaText(p)}', "${practice(root) ? deltaText(p) : '—'}")
 if id=='hidden-square':
  s=s.replace('const helper = $("helper").checked', 'const helper = practice(root) && $("helper").checked')
  s=s.replace('  function renderHint() {', '  function renderHint() {\n    if (!practice(root)) { $("hint").textContent = ""; return; }')
 if id=='black-white':
  s=s.replace('  function renderHelper() {', '  function renderHelper() {\n    if (!practice(root)) { $("helper").replaceChildren(); return; }')
  s=s.replace('$("helper-toggle").checked = mode === "ai";', '$("helper-toggle").checked = practice(root);')
 if id=='dots-boxes':
  s=s.replace('  function preview(event) {', '  function preview(event) {\n    if (!practice(root)) return;')
 if id=='ultimate-ttt':
  # Disable target prediction, while retaining legal board indicators needed to play.
  for fn in ['preview', 'showPreview']:
   s=re.sub(r'(  function '+fn+r'\([^)]*\) \{)',r'\1\n    if (!practice(root)) return;',s)
 if id=='cant-stop':
  s=s.replace('settings.showOdds', '(practice(root) && settings.showOdds)')
  s=s.replace('${Math.round(SUM_CHANCE[c] * 100)}%', '${practice(root) ? Math.round(SUM_CHANCE[c] * 100) + "%" : ""}')
 if id in ['graph-territory','battleship']:
  s=s.replace('settings.preview', '(practice(root) && settings.preview)')
 p.write_text(s,encoding='utf8')
 # Standalone entrypoints bypass the common rules and are not shipped.
 for f in p.parent.glob('standalone.*'): f.unlink()
print('Imported and integrated 16 playground modules.')
