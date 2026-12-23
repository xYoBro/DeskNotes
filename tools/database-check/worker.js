import SQLiteESMFactory from './wa/package/dist/wa-sqlite-jspi.mjs';
import * as SQLite from './wa/package/src/sqlite-api.js';
import { IDBBatchAtomicVFS } from './wa/package/src/examples/IDBBatchAtomicVFS.js';
let sqlite3, db;
const rows = async sql => { const out = []; for await (const st of sqlite3.statements(db, sql)) while(await sqlite3.step(st) === SQLite.SQLITE_ROW) out.push(sqlite3.row(st)); return out; };
const one = async sql => (await rows(sql))[0][0];
const prep = async sql => (await sqlite3.statements(db, sql, {unscoped: true})[Symbol.asyncIterator]().next()).value;
self.onmessage = async e => {
  const m = e.data, t0 = performance.now(), say = (o) => postMessage(Object.assign({id: m.id, ok: true, ms: Math.round(performance.now() - t0)}, o));
  try{
    if(m.op === 'open'){
      const module = await SQLiteESMFactory({wasmBinary: Uint8Array.from(atob(m.wasm), c => c.charCodeAt(0)), locateFile: f => 'https://x.invalid/' + f});
      sqlite3 = SQLite.Factory(module);
      sqlite3.vfs_register(await IDBBatchAtomicVFS.create('desknotes-db-check', module), true);
      db = await sqlite3.open_v2('check.sqlite3');
      await sqlite3.exec(db, "CREATE TABLE IF NOT EXISTS note(uid TEXT PRIMARY KEY, title TEXT, body TEXT); CREATE VIRTUAL TABLE IF NOT EXISTS ft USING fts5(title, body, content='note', content_rowid='rowid');");
      say({n: await one('select count(*) from note'), version: await one('select sqlite_version()')});
    } else if(m.op === 'fill'){
      const w = 'alpha bravo charlie delta echo foxtrot golf hotel india juliet kilo lima mike november oscar papa quebec romeo sierra tango'.split(' ');
      await sqlite3.exec(db, 'BEGIN');
      const a = await prep('insert into note(uid,title,body) values(?,?,?)'), b = await prep('insert into ft(rowid,title,body) values(last_insert_rowid(),?,?)');
      for(let i = 0; i < m.n; i++){
        const t = 'Fictional note ' + i + ' ' + w[i % 20], body = 'Health:: ' + (i % 5) + '\nnext: ' + w[(i * 7) % 20] + ' line ' + i;
        sqlite3.bind_collection(a, ['u' + i, t, body]); await sqlite3.step(a); sqlite3.reset(a);
        sqlite3.bind_collection(b, [t, body]); await sqlite3.step(b); sqlite3.reset(b);
      }
      sqlite3.finalize(a); sqlite3.finalize(b); await sqlite3.exec(db, 'COMMIT'); say({});
    } else if(m.op === 'find'){
      const r = await rows("select n.uid from ft join note n on n.rowid=ft.rowid where ft match 'tango' order by ft.rowid desc limit 50");
      say({count: r.length});
    } else if(m.op === 'check'){
      say({integrity: await one('pragma integrity_check')});
    } else if(m.op === 'close'){
      await sqlite3.close(db); say({});
    }
  }catch(err){ postMessage({id: m.id, ok: false, err: String(err && err.message || err)}); }
};
