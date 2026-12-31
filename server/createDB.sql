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
    ruolo_mantra TEXT NOT NULL,
    note TEXT NOT NULL,
    acquistato INTEGER NOT NULL
);

CREATE TABLE fantallenatori (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    asta_id INTEGER NOT NULL,
    nome TEXT NOT NULL,
    max_crediti INTEGER NOT NULL,
    classic_p INTEGER NOT NULL,
    classic_d INTEGER NOT NULL,
    classic_c INTEGER NOT NULL,
    classic_a INTEGER NOT NULL,
    mantra_por_min INTEGER NOT NULL,
    mantra_por_max INTEGER NOT NULL,
    mantra_mov_min INTEGER NOT NULL,
    mantra_mov_max INTEGER NOT NULL
);

CREATE TABLE acquisti (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    asta_id INTEGER NOT NULL,
    giocatore_id INTEGER NOT NULL,
    fantallenatore_id INTEGER NOT NULL,
    crediti INTEGER NOT NULL
);
