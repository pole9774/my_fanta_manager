"use strict";

const path = require("path");
const sqlite = require("sqlite3");

const DB_PATH = path.join(__dirname, "data.db");

const db = new sqlite.Database(DB_PATH, sqlite.OPEN_READWRITE, (err) => { if (err) throw err; });

module.exports = db;
