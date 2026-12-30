"use strict";

const db = require("./db");

const createAstaFromDbRecord = (record) => {
    const asta = {};
    asta.id = record.id;
    asta.nome = record.nome;
    asta.tipo = record.tipo;
    asta.nFantallenatori = record.n_fantallenatori;
    return asta;
};

const createGiocatoreFromDbRecord = (record) => {
    const giocatore = {};
    giocatore.id = record.id;
    giocatore.astaId = record.asta_id;
    giocatore.nome = record.nome;
    giocatore.squadra = record.squadra;
    giocatore.ruolo = record.ruolo;
    giocatore.ruolo_mantra = record.ruolo_mantra;
    giocatore.index_ruolo = record.index_ruolo;
    giocatore.note = record.note;
    giocatore.acquistato = record.acquistato;
    return giocatore;
};

const compactIndexesSql = `
    UPDATE giocatori SET index_ruolo = R.rn
    FROM (
        SELECT id, ROW_NUMBER() OVER (PARTITION BY ruolo ORDER BY index_ruolo, id) AS rn
        FROM giocatori
        WHERE asta_id = ? AND index_ruolo IS NOT NULL
    ) AS R
    WHERE giocatori.id = R.id AND giocatori.index_ruolo <> R.rn
`;

exports.getAste = () => {
    return new Promise((resolve, reject) => {
        const sql = "SELECT id, nome, tipo, n_fantallenatori FROM aste";
        db.all(sql, [], (err, rows) => {
            if (err) return reject(err);
            const aste = rows.map(row => {
                const asta = createAstaFromDbRecord(row);
                return asta;
            });
            resolve(aste);
        });
    });
};

exports.getAsta = (id) => {
    return new Promise((resolve, reject) => {
        const sql = "SELECT id, nome, tipo, n_fantallenatori FROM aste WHERE id = ?";
        db.get(sql, [id], (err, row) => {
            if (err) return reject(err);
            if (row == undefined) {
                resolve({ error: "Asta not found." });
            } else {
                const asta = createAstaFromDbRecord(row);
                resolve(asta);
            }
        });
    });
};

exports.createAsta = (asta) => {
    return new Promise((resolve, reject) => {
        const sql = "INSERT INTO aste (nome, tipo, n_fantallenatori) VALUES (?, ?, ?)";
        db.run(sql, [asta.nome, asta.tipo, asta.nFantallenatori], function (err) {
            if (err) return reject(err);
            resolve(exports.getAsta(this.lastID));
        });
    });
};

exports.updateAsta = (id, nome, nFantallenatori) => {
    return new Promise((resolve, reject) => {
        const sql = "UPDATE aste SET nome = ?, n_fantallenatori = ? WHERE id = ?";
        db.run(sql, [nome, nFantallenatori, id], function (err) {
            if (err) return reject(err);
            if (this.changes !== 1) resolve({ error: "Asta not found." });
            else resolve(exports.getAsta(id));
        });
    });
};

exports.deleteAsta = (id) => {
    return new Promise((resolve, reject) => {
        const sql = "DELETE FROM aste WHERE id = ?";
        db.run(sql, [id], (err) => {
            if (err) return reject(err);
            resolve(null);
        });
    });
};

exports.getGiocatori = (id, ruolo) => {
    return new Promise((resolve, reject) => {
        const sql = "SELECT id, asta_id, nome, squadra, ruolo, ruolo_mantra, index_ruolo, note, acquistato FROM giocatori WHERE asta_id = ?";
        db.all(sql, [id], (err, rows) => {
            if (err) return reject(err);
            const giocatori = rows.map((row) => {
                const giocatore = createGiocatoreFromDbRecord(row);
                return giocatore;
            });

            if (ruolo) resolve(giocatori.filter((giocatore) => giocatore.ruolo === ruolo));
            else resolve(giocatori);
        });
    });
};

exports.getGiocatore = (id) => {
    return new Promise((resolve, reject) => {
        const sql = "SELECT id, asta_id, nome, squadra, ruolo, ruolo_mantra, index_ruolo, note, acquistato FROM giocatori WHERE id = ?";
        db.get(sql, [id], (err, row) => {
            if (err) return reject(err);
            if (row == undefined) {
                resolve({ error: "Giocatore not found." });
            } else {
                const giocatore = createGiocatoreFromDbRecord(row);
                resolve(giocatore);
            }
        });
    });
};

exports.createGiocatore = (id, nome, squadra, ruolo, ruolo_mantra, note) => {
    return new Promise((resolve, reject) => {
        const sql = "INSERT INTO giocatori (asta_id, nome, squadra, ruolo, ruolo_mantra, note, index_ruolo, acquistato) VALUES (?, ?, ?, ?, ?, ?, NULL, 0)";
        db.run(sql, [id, nome, squadra, ruolo, ruolo_mantra, note], function (err) {
            if (err) return reject(err);
            resolve(exports.getGiocatore(this.lastID));
        });
    });
};

exports.updateNote = (astaId, id, nome, note) => {
    return new Promise((resolve, reject) => {
        const sql = "UPDATE giocatori SET note = ? WHERE asta_id = ? AND nome = ?";
        db.run(sql, [note, astaId, nome], function (err) {
            if (err) return reject(err);
            if (this.changes !== 1) resolve({ error: "Giocatore not found." });
            else resolve(exports.getGiocatore(id));
        });
    });
};

exports.updateSquadra = (astaId, id, nome, squadra) => {
    return new Promise((resolve, reject) => {
        const sql = "UPDATE giocatori SET squadra = ? WHERE asta_id = ? AND nome = ?";
        db.run(sql, [squadra, astaId, nome], function (err) {
            if (err) return reject(err);
            if (this.changes !== 1) resolve({ error: "Giocatore not found." });
            else resolve(exports.getGiocatore(id));
        });
    });
};

exports.updateIndexRuolo = (astaId, id, ruolo, indexRuolo) => {
    return new Promise((resolve, reject) => {
        const currentSql = `
            SELECT
                (SELECT index_ruolo FROM giocatori WHERE id = ?) as current_index_ruolo,
                (SELECT MAX(index_ruolo) FROM giocatori WHERE asta_id = ? AND ruolo = ?) as max_index_ruolo
        `;

        db.get(currentSql, [id, astaId, ruolo], (err, row) => {
            if (err) return reject(err);
            if (row == undefined) resolve({ error: "Giocatore not found." });

            const oldIndexRuolo = row.current_index_ruolo;
            const maxIndexRuolo = row.max_index_ruolo;
            const newIndexRuolo = maxIndexRuolo == null ? 1 : Math.min(indexRuolo, maxIndexRuolo);

            if (oldIndexRuolo == newIndexRuolo) return resolve({ error: "New index_ruolo is the same as the old one." });

            const updateRestSql = newIndexRuolo > oldIndexRuolo ? 
                "UPDATE giocatori SET index_ruolo = index_ruolo - 1 WHERE index_ruolo > ? AND index_ruolo <= ? AND asta_id = ? AND ruolo = ?" : 
                "UPDATE giocatori SET index_ruolo = index_ruolo + 1 WHERE index_ruolo < ? AND index_ruolo >= ? AND asta_id = ? AND ruolo = ?";
            const updateSql = "UPDATE giocatori SET index_ruolo = ? WHERE id = ?";

            db.serialize(() => {
                db.run("BEGIN TRANSACTION");

                db.run(updateRestSql, [oldIndexRuolo, newIndexRuolo, astaId, ruolo]);

                db.run(updateSql, [newIndexRuolo, id]);

                db.run("COMMIT", (err) => {
                    if (err) return reject(err);
                    resolve(exports.getGiocatore(id));
                });
            });
        });
    });
};
