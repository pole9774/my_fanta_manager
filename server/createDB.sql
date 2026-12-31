-- database: data.db
DROP TABLE IF EXISTS aste;
DROP TABLE IF EXISTS giocatori;
DROP TABLE IF EXISTS fantallenatori;
DROP TABLE IF EXISTS acquisti;

CREATE TABLE aste (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    tipo TEXT NOT NULL,
    n_fantallenatori INTEGER NOT NULL
);

CREATE TABLE giocatori (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    asta_id INTEGER NOT NULL,
    nome TEXT NOT NULL,
    squadra TEXT NOT NULL,
    ruolo TEXT NOT NULL,
    index_ruolo INTEGER,
    ruolo_mantra TEXT,
    note TEXT NOT NULL,
    acquistato INTEGER NOT NULL
);

CREATE TABLE fantallenatori (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    asta_id INTEGER NOT NULL,
    nome TEXT NOT NULL,
    max_crediti INTEGER NOT NULL,
    classic_p INTEGER,
    classic_d INTEGER,
    classic_c INTEGER,
    classic_a INTEGER,
    mantra_por_min INTEGER,
    mantra_por_max INTEGER,
    mantra_mov_min INTEGER,
    mantra_mov_max INTEGER
);

CREATE TABLE acquisti (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    asta_id INTEGER NOT NULL,
    giocatore_id INTEGER NOT NULL,
    fantallenatore_id INTEGER NOT NULL,
    crediti INTEGER NOT NULL
);
