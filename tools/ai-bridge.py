#!/usr/bin/env python3
"""DeskNotes AI bridge: lets :ai ask a command-line AI you are already signed in to on this Mac.

    python3 tools/ai-bridge.py

It prints two lines to type in DeskNotes once (the address and the key). Then `:ai http://localhost:8484 claude`
(or codex, or gemini) picks which AI Space y asks. Ctrl-C stops it.

How it works: DeskNotes sends the same chat request it sends any AI server. The bridge runs that AI's own command
once, non-interactively (claude -p, codex exec, gemini), with the band and the question on its standard input, in an
empty folder, with its tools off where the command allows it, and sends the answer back. DeskNotes never holds a key
or a sign-in for these: each command uses its own login on this Mac (run `claude`, `codex login` or `gemini` once in
Terminal to sign in). For Claude and Codex the bridge removes ANTHROPIC_API_KEY, CODEX_API_KEY and OPENAI_API_KEY from
the command's environment, so the answer comes from your subscription, not a pay-per-use key (--keep-keys keeps them).

Pick the AI with the model name in :ai:
    claude            Claude Code, its default model       claude:opus, claude:sonnet   a model by name
    codex             Codex CLI, its default model          codex:<model>
    gemini            Gemini CLI, its default model         gemini:<model>
    any name you add  --cmd NAME "command and its flags"   reads the prompt on standard input, prints the answer

Safety: it listens on this Mac only (127.0.0.1), answers only pages opened from a file or from localhost (and a
hosted DeskNotes you name with --origin https://…), and only with the key it printed (kept in
~/.desknotes-ai-bridge-key, readable by you alone). One question at a time; a question that takes longer than
--timeout seconds (default 110) is stopped.

Python 3 only (it comes with the Mac's command-line tools); nothing to install.
"""
import argparse, http.server, json, os, re, secrets, shlex, shutil, signal, subprocess, sys, tempfile, threading, time

PORT = 8484
KEYFILE = os.path.expanduser('~/.desknotes-ai-bridge-key')
PAID_KEYS = {'claude': ['ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN'], 'codex': ['CODEX_API_KEY', 'OPENAI_API_KEY']}
SIGN_IN = {'claude': 'run `claude` in Terminal once and sign in', 'codex': 'run `codex login` in Terminal',
           'gemini': 'run `gemini` in Terminal once and sign in'}

# Each preset: the command, how a model is named, and how the answer comes back. Checked against each tool's
# docs on 30 Nov 2026 (Claude Code headless and CLI reference; Codex non-interactive mode; Gemini CLI headless).
def claude_args(model, system):
    a = ['claude', '-p', '--output-format', 'json', '--tools', '', '--strict-mcp-config', '--no-session-persistence']
    if system: a += ['--system-prompt', system]
    if model: a += ['--model', model]
    return a
def codex_args(model, system):
    a = ['codex', 'exec', '--sandbox', 'read-only', '--skip-git-repo-check']
    if model: a += ['--model', model]
    return a + ['-']
def gemini_args(model, system):
    a = ['gemini', '--output-format', 'json']
    if model: a += ['--model', model]
    return a
def claude_out(text):
    j = json.loads(text)                       # {"result": "...", "is_error": false, ...}
    if j.get('is_error') or j.get('subtype', 'success') != 'success': raise AskError(str(j.get('result') or j.get('subtype') or 'failed'))
    return j.get('result', '')
def gemini_out(text):
    j = json.loads(text)                       # {"response": "...", "stats": {...}, "error": {...}}
    if j.get('error'): e = j['error']; raise AskError(str(e.get('message') if isinstance(e, dict) else e))
    return j.get('response', '')
PRESETS = {'claude': (claude_args, claude_out, True), 'codex': (codex_args, None, False), 'gemini': (gemini_args, gemini_out, False)}
# (args, read the answer, takes a system prompt of its own; when not, it goes at the top of the prompt)

class AskError(Exception): pass

def build_prompt(messages, own_system):
    sys_ = '\n\n'.join(m.get('content', '') for m in messages if m.get('role') == 'system')
    rest = [m for m in messages if m.get('role') != 'system']
    if len(rest) == 1: body = rest[0].get('content', '')
    else: body = '\n\n'.join(f"{m.get('role', 'user').upper()}:\n{m.get('content', '')}" for m in rest)
    if own_system: return sys_, body
    return '', (sys_ + '\n\n' + body) if sys_ else body

def ask(cfg, name, model, messages):
    if name in PRESETS: make, read, own = PRESETS[name]
    elif name in cfg.custom: make, read, own = (lambda m, s: list(cfg.custom[name])), None, False
    else: raise AskError(f"no AI called '{name}' here; try claude, codex or gemini" + (', ' + ', '.join(cfg.custom) if cfg.custom else ''), 400)
    system, prompt = build_prompt(messages, own)
    args = make(model, system)
    exe = shutil.which(args[0])
    if not exe: raise AskError(f"{args[0]} isn't installed on this Mac, or isn't on the PATH of the Terminal that started the bridge", 502)
    env = dict(os.environ)
    if not cfg.keep_keys:
        for k in PAID_KEYS.get(name, []): env.pop(k, None)
    env.pop('CLAUDECODE', None)                # so claude runs even when the bridge was started from inside Claude Code
    with tempfile.TemporaryDirectory(prefix='desknotes-ask-') as cwd:   # an empty folder: nothing of yours to read
        try:
            p = subprocess.Popen([exe] + args[1:], cwd=cwd, env=env, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                                 stderr=subprocess.PIPE, text=True, start_new_session=True)
            out, err = p.communicate(prompt, timeout=cfg.timeout)
        except subprocess.TimeoutExpired:
            try: os.killpg(p.pid, signal.SIGTERM)
            except Exception: pass
            p.communicate()
            raise AskError(f'{name} gave no answer in {cfg.timeout} seconds; it was stopped', 504)
    said = (out or '').strip(); errs = (err or '').strip()
    if read:
        try: text = read(said)
        except AskError as e:
            raise AskError(signed_in(name, str(e)), 502)
        except Exception:
            if p.returncode != 0: raise AskError(signed_in(name, errs or said or f'exit {p.returncode}'), 502)
            text = said
    else:
        if p.returncode != 0: raise AskError(signed_in(name, errs or said or f'exit {p.returncode}'), 502)
        text = said
    if not text.strip(): raise AskError(signed_in(name, errs or f'{name} printed nothing'), 502)
    return text

def signed_in(name, msg):
    msg = re.sub(r'\s+', ' ', msg).strip()[:200]
    if re.search(r'log ?in|/login|sign ?in|not authenticated|unauthori[sz]ed|auth|credential|api key', msg, re.I):
        return f"{name} isn't signed in on this Mac: {SIGN_IN.get(name, 'sign in to it in Terminal')} ({msg})"
    return f'{name} said: {msg}'

ORIGINS = set()   # the hosted copies named with --origin
def origin_ok(o):
    return o in (None, '', 'null', 'file://') or o in ORIGINS or bool(re.match(r'^https?://(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$', o))

class H(http.server.BaseHTTPRequestHandler):
    cfg = None; lock = threading.Lock()
    def log_message(self, f, *a): pass
    def head(self, code, ctype='application/json'):
        self.send_response(code)
        o = self.headers.get('Origin')
        if o and origin_ok(o):
            self.send_header('Access-Control-Allow-Origin', o)
            self.send_header('Vary', 'Origin')
            self.send_header('Access-Control-Allow-Headers', 'Content-Type, Authorization')
            self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
            self.send_header('Access-Control-Allow-Private-Network', 'true')
            self.send_header('Access-Control-Max-Age', '600')
        self.send_header('Content-Type', ctype); self.end_headers()
    def send_json(self, code, j): self.head(code); self.wfile.write(json.dumps(j).encode())
    def fail(self, code, msg): self.send_json(code, {'error': {'message': msg, 'type': 'bridge'}})
    def guard(self):
        host = (self.headers.get('Host') or '').rsplit(':', 1)[0]
        if host not in ('localhost', '127.0.0.1', '[::1]'): self.fail(403, 'this bridge answers only at localhost'); return False
        if not origin_ok(self.headers.get('Origin')): self.fail(403, 'this bridge answers only DeskNotes opened from a file or from localhost; for the hosted copy start it with --origin and its address'); return False
        return True
    def do_OPTIONS(self):
        if self.guard(): self.head(204)
    def do_GET(self):
        if not self.guard(): return
        if self.path.rstrip('/').endswith('/models'):
            names = list(PRESETS) + list(self.cfg.custom)
            return self.send_json(200, {'object': 'list', 'data': [{'id': n, 'object': 'model', 'owned_by': 'ai-bridge'} for n in names]})
        self.head(200, 'text/plain'); self.wfile.write(b'DeskNotes AI bridge is running. In DeskNotes: :ai http://localhost:%d claude\n' % self.cfg.port)
    def do_POST(self):
        if not self.guard(): return
        if not re.search(r'/chat/completions/?$', self.path): return self.fail(404, 'the bridge answers /v1/chat/completions')
        if not secrets.compare_digest(self.headers.get('Authorization', ''), 'Bearer ' + self.cfg.key):
            return self.fail(401, 'the bridge wants its key: type :ai key followed by the key it printed when it started')
        try:
            n = int(self.headers.get('Content-Length') or 0)
            if n > 4_000_000: return self.fail(413, 'too long for the bridge')
            j = json.loads(self.rfile.read(n) or b'{}')
        except Exception: return self.fail(400, 'not a chat request')
        want = str(j.get('model') or 'claude').strip(); name, _, model = want.partition(':')
        msgs = j.get('messages') or []
        if not isinstance(msgs, list) or not msgs: return self.fail(400, 'no messages in the request')
        if not self.lock.acquire(timeout=5): return self.fail(429, 'the bridge is still answering the last question')
        t0 = time.time()
        try: text = ask(self.cfg, name.lower(), model, msgs)
        except AskError as e:
            code = e.args[1] if len(e.args) > 1 else 502
            print(f'  {time.strftime("%H:%M:%S")}  {want}: {e.args[0]}', flush=True); return self.fail(code, e.args[0])
        finally: self.lock.release()
        print(f'  {time.strftime("%H:%M:%S")}  {want}: answered in {time.time() - t0:.0f} s', flush=True)
        self.send_json(200, {'id': 'bridge-' + secrets.token_hex(6), 'object': 'chat.completion', 'created': int(time.time()), 'model': want,
                             'choices': [{'index': 0, 'message': {'role': 'assistant', 'content': text}, 'finish_reason': 'stop'}]})

def load_key(path):
    try:
        k = open(path).read().strip()
        if re.fullmatch(r'[A-Za-z0-9_-]{16,}', k): return k
    except OSError: pass
    k = secrets.token_urlsafe(18)
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, 'w') as f: f.write(k + '\n')
    return k

def main():
    ap = argparse.ArgumentParser(description='Let DeskNotes :ai ask claude, codex or gemini on this Mac.')
    ap.add_argument('--port', type=int, default=PORT)
    ap.add_argument('--timeout', type=int, default=110, help='seconds before a question is stopped (DeskNotes waits 120)')
    ap.add_argument('--cmd', nargs=2, action='append', metavar=('NAME', 'COMMAND'), default=[],
                    help='add an AI: a command that reads the prompt on standard input and prints the answer')
    ap.add_argument('--keep-keys', action='store_true', help='leave API keys in the commands\' environment')
    ap.add_argument('--key-file', default=KEYFILE)
    ap.add_argument('--origin', action='append', default=[], metavar='ADDRESS', help='also answer a hosted DeskNotes at this address, e.g. https://xyobro.github.io (any page at that address may ask, with the key)')
    a = ap.parse_args()
    for o in a.origin:
        m = re.match(r'^(https://[a-z0-9.-]+?(?::(?!443\b)\d+)?)(?::443)?(?:/.*)?$', o.strip().lower())
        if not m: ap.error(f'--origin {o!r}: write the whole address, like https://xyobro.github.io')
        ORIGINS.add(m.group(1))
    custom = {}
    for name, c in a.cmd:
        name = name.lower()
        if name in PRESETS or not re.fullmatch(r'[a-z0-9_-]+', name): ap.error(f'--cmd name {name!r}: use letters and digits, not claude, codex or gemini')
        custom[name] = shlex.split(c)
    H.cfg = argparse.Namespace(port=a.port, timeout=a.timeout, custom=custom, keep_keys=a.keep_keys, key=load_key(a.key_file))
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', a.port), H)
    found = [n for n in list(PRESETS) if shutil.which(n)] + list(custom)
    print(f'DeskNotes AI bridge on http://localhost:{a.port} (this Mac only).')
    print(f'Found here: {", ".join(found) if found else "none of claude, codex or gemini yet"}.')
    print('Type in DeskNotes, once:')
    print(f'  :ai http://localhost:{a.port} {found[0] if found else "claude"}')
    print(f'  :ai key {H.cfg.key}')
    print('Ctrl-C stops the bridge.', flush=True)
    try: srv.serve_forever()
    except KeyboardInterrupt: print('\nStopped.')

if __name__ == '__main__': main()
