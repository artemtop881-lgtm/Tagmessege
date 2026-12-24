'use strict';
const path = require('path');
const FileDb = require('./storage/fileDb');

const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, '..', 'data');
const defaults = {
  users: {},
  chats: [],
  messages: {},
  'gifts-history': [],
  'uploads-index': [],
  sessions: {},
  'custom-gifts': [],
  versions: {
    versions: [
      { id: '13.1.1 OLED', theme: 'oled', badge: 'tagengram 13.1.1 (72379)' },
      { id: 'Glass Edition', theme: 'glass', badge: 'tagengram Glass Edition (72380)' },
      { id: 'Winter Pack', theme: 'winter', badge: 'tagengram Winter Pack (72381)' }
    ],
    themes: ['oled', 'emerald', 'dark', 'glass', 'winter', 'light']
  }
};
const db = new FileDb(DATA_DIR, defaults);
db.DATA_DIR = DATA_DIR;
module.exports = db;
