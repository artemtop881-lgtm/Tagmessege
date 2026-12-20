'use strict';
const fs = require('fs');
const path = require('path');

/** Файловая БД: каждая коллекция — один JSON. Запись атомарна: tmp-файл + rename, запись по коллекции идёт строго по очереди. */
class FileDb {
  constructor(dir, defaults) {
    this.dir = dir;
    this.defaults = defaults;
    this.cache = new Map();
    this.queues = new Map();
    fs.mkdirSync(path.join(dir, 'uploads'), { recursive: true });
    for (const [name, def] of Object.entries(defaults)) {
      const f = this.file(name);
      if (!fs.existsSync(f)) fs.writeFileSync(f, JSON.stringify(def, null, 2));
    }
  }
  file(name) {
    if (!/^[a-z0-9-]+$/i.test(name)) throw new Error('Недопустимое имя коллекции');
    return path.join(this.dir, name + '.json');
  }
  read(name) {
    if (!this.cache.has(name)) {
      let v;
      try { v = JSON.parse(fs.readFileSync(this.file(name), 'utf8')); }
      catch (e) {
        const f = this.file(name);
        if (fs.existsSync(f)) fs.renameSync(f, f + '.corrupt-' + Date.now()); // битый файл не теряем
        v = JSON.parse(JSON.stringify(this.defaults[name]));
      }
      this.cache.set(name, v);
    }
    return this.cache.get(name);
  }
  write(name, value) {
    this.cache.set(name, value);
    const prev = this.queues.get(name) || Promise.resolve();
    const next = prev.then(async () => {
      const f = this.file(name), tmp = f + '.' + process.pid + '.tmp';
      await fs.promises.writeFile(tmp, JSON.stringify(this.cache.get(name), null, 2));
      await fs.promises.rename(tmp, f);
    });
    this.queues.set(name, next.catch(() => {}));
    return next;
  }
  /** fn меняет объект на месте (синхронно), потом файл сохраняется. */
  async update(name, fn) {
    const cur = this.read(name);
    const res = fn(cur);
    await this.write(name, cur);
    return res;
  }
  names() { return Object.keys(this.defaults); }
}
module.exports = FileDb;
