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
    giocatore.ruoloMantra = record.ruolo_mantra;
    giocatore.indexRuolo = record.index_ruolo;
    giocatore.note = record.note;
    giocatore.acquistato = record.acquistato === 1;
    return giocatore;
};

const createAcquistoFromDbRecord = (record) => {
    const acquisto = {};
    acquisto.id = record.id;
    acquisto.fantallenatoreId = record.fantallenatore_id;
    acquisto.astaId = record.asta_id;
    acquisto.nomeGiocatore = record.nome_giocatore;
    acquisto.ruolo = record.ruolo;
    acquisto.ruoloMantra = record.ruolo_mantra;
    return acquisto;
};

const createFantallenatoreFromDbRecord = (record) => {
    const fantallenatore = {};
    fantallenatore.id = record.id;
    fantallenatore.astaId = record.asta_id;
    fantallenatore.nome = record.nome;
    fantallenatore.maxCrediti = record.max_crediti;
    fantallenatore.classicP = record.classic_p;
    fantallenatore.classicD = record.classic_d;
    fantallenatore.classicC = record.classic_c;
    fantallenatore.classicA = record.classic_a;
    fantallenatore.mantraPorMin = record.mantra_por_min;
    fantallenatore.mantraPorMax = record.mantra_por_max;
    fantallenatore.mantraMovMin = record.mantra_mov_min;
    fantallenatore.mantraMovMax = record.mantra_mov_max;
    return fantallenatore;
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

const currentIndexSql = `
    SELECT
        (SELECT index_ruolo FROM giocatori WHERE id = ?) as current_index_ruolo,
        (SELECT MAX(index_ruolo) FROM giocatori WHERE asta_id = ? AND ruolo = ?) as max_index_ruolo
`;

const ordineRuoloSql = `
    CASE ruolo
        WHEN 'P' THEN 1
        WHEN 'D' THEN 2
        WHEN 'Dc' THEN 3
        WHEN 'Dd' THEN 4
        WHEN 'Ds' THEN 5
        WHEN 'B' THEN 6
        WHEN 'E' THEN 7
        WHEN 'M' THEN 8
        WHEN 'C' THEN 9
        WHEN 'T' THEN 10
        WHEN 'W' THEN 11
        WHEN 'A' THEN 12
        WHEN 'Pc' THEN 13
        ELSE 14
    END
`;

exports.getAste = () => {
    return new Promise((resolve, reject) => {
        const sql = "SELECT id, nome, tipo, n_fantallenatori FROM aste ORDER BY id DESC";
        db.all(sql, [], (err, rows) => {
            if (err) return reject(err);
            resolve(rows.map(createAstaFromDbRecord));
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
        const sql = `
            DELETE FROM aste
            WHERE id = ?1
                AND NOT EXISTS (SELECT 1 FROM giocatori WHERE asta_id = ?1)
                AND NOT EXISTS (SELECT 1 FROM fantallenatori WHERE asta_id = ?1)
                AND NOT EXISTS (SELECT 1 FROM acquisti WHERE asta_id = ?1)
        `;

        db.run(sql, [id], function (err) {
            if (err) return reject(err);
            if (this.changes !== 1) resolve({ error: "Asta is not empty." });
            else resolve({});
        });
    });
};

exports.getGiocatori = (id, ruolo) => {
    return new Promise((resolve, reject) => {
        const sql = `
            SELECT id, asta_id, nome, squadra, ruolo, ruolo_mantra, index_ruolo, note, acquistato
            FROM giocatori
            WHERE asta_id = ?1 AND (?2 IS NULL OR ruolo = ?2)
            ORDER BY ${ordineRuoloSql}, index_ruolo NULLS LAST, squadra COLLATE NOCASE, nome COLLATE NOCASE
        `;

        db.all(sql, [id, ruolo], (err, rows) => {
            if (err) return reject(err);
            resolve(rows.map(createGiocatoreFromDbRecord));
        });
    });
};

exports.getGiocatore = (astaId, id) => {
    return new Promise((resolve, reject) => {
        const sql = "SELECT id, asta_id, nome, squadra, ruolo, ruolo_mantra, index_ruolo, note, acquistato FROM giocatori WHERE id = ? AND asta_id = ?";
        db.get(sql, [id, astaId], (err, row) => {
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

exports.createGiocatore = (astaId, nome, squadra, ruoli, ruoloMantra, note) => {
    return new Promise((resolve, reject) => {
        const sql = `
            INSERT INTO giocatori (asta_id, nome, squadra, ruolo, ruolo_mantra, note, index_ruolo, acquistato)
            SELECT ?1, ?2, ?3, value, ?4, ?5, NULL, 0
            FROM json_each(?6)
            WHERE NOT EXISTS (SELECT 1 FROM giocatori WHERE asta_id = ?1 AND nome = ?2 COLLATE NOCASE)
            RETURNING id, asta_id, nome, squadra, ruolo, ruolo_mantra, index_ruolo, note, acquistato
        `;

        db.all(sql, [astaId, nome, squadra, ruoloMantra, note, JSON.stringify(ruoli)], (err, rows) => {
            if (err) return reject(err);
            if (rows.length === 0) resolve({ error: "Giocatore already exists." });
            else resolve(rows.map(createGiocatoreFromDbRecord));
        });
    });
};

exports.updateNote = (astaId, id, note) => {
    return new Promise((resolve, reject) => {
        const sql = `
            UPDATE giocatori SET note = ?1
            WHERE asta_id = ?2 AND nome = (SELECT nome FROM giocatori WHERE id = ?3 AND asta_id = ?2)
            RETURNING id, asta_id, nome, squadra, ruolo, ruolo_mantra, index_ruolo, note, acquistato
        `;

        db.all(sql, [note, astaId, id], (err, rows) => {
            if (err) return reject(err);
            if (rows.length === 0) resolve({ error: "Giocatore not found." });
            else resolve(rows.map(createGiocatoreFromDbRecord));
        });
    });
};

exports.updateSquadra = (astaId, id, squadra) => {
    return new Promise((resolve, reject) => {
        const sql = `
            UPDATE giocatori SET squadra = ?1
            WHERE asta_id = ?2 AND nome = (SELECT nome FROM giocatori WHERE id = ?3 AND asta_id = ?2)
            RETURNING id, asta_id, nome, squadra, ruolo, ruolo_mantra, index_ruolo, note, acquistato
        `;

        db.all(sql, [squadra, astaId, id], (err, rows) => {
            if (err) return reject(err);
            if (rows.length === 0) resolve({ error: "Giocatore not found." });
            else resolve(rows.map(createGiocatoreFromDbRecord));
        });
    });
};

exports.updateIndexRuolo = (astaId, id, ruolo, indexRuolo) => {
    return new Promise((resolve, reject) => {
        db.get(currentIndexSql, [id, astaId, ruolo], (err, row) => {
            if (err) return reject(err);
            if (row == undefined) return resolve({ error: "Giocatore not found." });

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
                    resolve(exports.getGiocatore(astaId, id));
                });
            });
        });
    });
};

exports.setClassificato = (astaId, id, classificato, ruolo) => {
    return new Promise((resolve, reject) => {
        db.get(currentIndexSql, [id, astaId, ruolo], (err, row) => {
            if (err) return reject(err);
            if (row == undefined) return resolve({ error: "Giocatore not found." });

            const indexRuolo = row.current_index_ruolo;
            const maxIndexRuolo = row.max_index_ruolo;

            if (classificato && indexRuolo || !classificato && !indexRuolo)
                return resolve({ error: "Giocatore già classificato." });

            if (classificato) {
                const sql = "UPDATE giocatori SET index_ruolo = ? WHERE id = ?";
                db.run(sql, [maxIndexRuolo + 1, id], (err) => {
                    if (err) return reject(err);
                    resolve(exports.getGiocatore(astaId, id));
                });
            } else {
                const sql = "UPDATE giocatori SET index_ruolo = NULL WHERE id = ?";

                db.serialize(() => {
                    db.run("BEGIN TRANSACTION");
                    db.run(sql, [id]);
                    db.run(compactIndexesSql, [astaId]);
                    db.run("COMMIT", (err) => {
                        if (err) return reject(err);
                        resolve(exports.getGiocatore(astaId, id));
                    });
                });
            }
        })
    });
};

exports.deleteGiocatore = (id, astaId, nome) => {
    return new Promise((resolve, reject) => {
        const sql = "DELETE FROM giocatori WHERE asta_id = ? AND nome = ?";

        db.serialize(() => {
            db.run("BEGIN TRANSACTION");
            db.run(sql, [astaId, nome]);
            db.run(compactIndexesSql, [astaId]);
            db.run("COMMIT", (err) => {
                if (err) return reject(err);
                resolve(null);
            });
        });
    });
};

exports.getFantallenatori = (astaId) => {
    return new Promise((resolve, reject) => {
        const sql = `
            SELECT
                id,
                asta_id,
                nome,
                max_crediti,
                classic_p,
                classic_d,
                classic_c,
                classic_a,
                mantra_por_min,
                mantra_por_max,
                mantra_mov_min,
                mantra_mov_max
            FROM fantallenatori
            WHERE asta_id = ?
        `;

        db.all(sql, [astaId], (err, rows) => {
            if (err) return reject(err);
            const fantallenatori = rows.map((row) => {
                const fantallenatore = createFantallenatoreFromDbRecord(row);
                return fantallenatore;
            });
            resolve(fantallenatori);
        });
    });
};

exports.getAcquisti = (astaId) => {
    return new Promise((resolve, reject) => {
        const sql = `
            SELECT 
                A.id,
                F.id AS fantallenatore_id,
                F.asta_id,
                A.crediti,
                G.nome AS nome_giocatore,
                G.ruolo,
                G.ruolo_mantra
            FROM fantallenatori F, acquisti A, giocatori G
            WHERE F.asta_id = A.asta_id AND F.asta_id = G.asta_id
                AND F.id = A.fantallenatore_id AND A.giocatore_id = G.id
                AND F.asta_id = ?
        `;

        db.all(sql, [astaId], (err, rows) => {
            if (err) return reject(err);
            const acquisti = rows.map((row) => {
                const acquisto = createAcquistoFromDbRecord(row);
                return acquisto;
            });
            resolve(acquisti);
        });
    });
};

exports.getFantallenatore = (id) => {
    return new Promise((resolve, reject) => {
        const sql = `
            SELECT
                id,
                asta_id,
                nome,
                max_crediti,
                classic_p,
                classic_d,
                classic_c,
                classic_a,
                mantra_por_min,
                mantra_por_max,
                mantra_mov_min,
                mantra_mov_max
            FROM fantallenatori
            WHERE id = ?
        `;

        db.get(sql, [id], (err, row) => {
            if (err) return reject(err);
            if (row == undefined) {
                resolve({ error: "Fantallenatore not found." });
            } else {
                const fantallenatore = createFantallenatoreFromDbRecord(row);
                resolve(fantallenatore);
            }
        });
    });
};

exports.createFantallenatore = (
    astaId,
    nome,
    maxCrediti,
    classicP,
    classicD,
    classicC,
    classicA,
    mantraPorMin,
    mantraPorMax,
    mantraMovMin,
    mantraMovMax
) => {
    return new Promise((resolve, reject) => {
        const sql = `
            INSERT INTO fantallenatori (
                asta_id,
                nome,
                max_crediti,
                classic_p,
                classic_d,
                classic_c,
                classic_a,
                mantra_por_min,
                mantra_por_max,
                mantra_mov_min,
                mantra_mov_max
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        db.run(sql, [astaId, nome, maxCrediti, classicP, classicD, classicC, classicA, mantraPorMin, mantraPorMax, mantraMovMin, mantraMovMax], function (err) {
            if (err) return reject(err);
            resolve(exports.getFantallenatore(this.lastID));
        });
    });
};

exports.getAcquisto = (id) => {
    return new Promise((resolve, reject) => {
        const sql = `
            SELECT
                A.id,
                F.id AS fantallenatore_id,
                F.asta_id,
                A.crediti,
                G.nome AS nome_giocatore,
                G.ruolo,
                G.ruolo_mantra
            FROM fantallenatori F, acquisti A, giocatori G
            WHERE F.asta_id = A.asta_id AND F.asta_id = G.asta_id
                AND F.id = A.fantallenatore_id AND A.giocatore_id = G.id
                AND A.id = ?
        `;

        db.get(sql, [id], (err, row) => {
            if (err) return reject(err);
            if (row == undefined) {
                resolve({ error: "Acquisto not found." });
            } else {
                const acquisto = createAcquistoFromDbRecord(row);
                resolve(acquisto);
            }
        });
    });
};

exports.createAcquisto = (astaId, fantallenatoreId, giocatoreId, nome, crediti) => {
    return new Promise((resolve, reject) => {
        const insertSql = "INSERT INTO acquisti (asta_id, fantallenatore_id, giocatore_id, crediti) VALUES (?, ?, ?, ?)";
        const updateSql = "UPDATE giocatori SET acquistato = 1 WHERE asta_id = ? AND nome = ?";

        db.serialize(() => {
            db.run("BEGIN TRANSACTION");
            db.run(updateSql, [astaId, nome]);
            db.run(insertSql, [astaId, fantallenatoreId, giocatoreId, crediti]);
            db.run("COMMIT", function (err) {
                if (err) return reject(err);
                resolve(exports.getAcquisto(this.lastID));
            });
        });
    });
};

exports.updateFantallenatore = (
    astaId,
    id,
    nome,
    maxCrediti,
    classicP,
    classicD,
    classicC,
    classicA,
    mantraPorMin,
    mantraPorMax,
    mantraMovMin,
    mantraMovMax
) => {
    return new Promise((resolve, reject) => {
        const sql = `
            UPDATE fantallenatori
            SET nome = ?,
                max_crediti = ?,
                classic_p = ?,
                classic_d = ?,
                classic_c = ?,
                classic_a = ?,
                mantra_por_min = ?,
                mantra_por_max = ?,
                mantra_mov_min = ?,
                mantra_mov_max = ?
            WHERE id = ?
        `;

        db.run(sql, [nome, maxCrediti, classicP, classicD, classicC, classicA, mantraPorMin, mantraPorMax, mantraMovMin, mantraMovMax, id], function (err) {
            if (err) return reject(err);
            if (this.changes !== 1) resolve({ error: "Fantallenatore not found." });
            else resolve(exports.getFantallenatore(id));
        });
    });
};

exports.deleteFantallenatore = (id) => {
    return new Promise((resolve, reject) => {
        const sql = "DELETE FROM fantallenatori WHERE id = ?";
        db.run(sql, [id], (err) => {
            if (err) return reject(err);
            resolve(null);
        });
    });
};

exports.deleteAcquisto = (id, astaId, nome) => {
    return new Promise((resolve, reject) => {
        const acquistiSql = "DELETE FROM acquisti WHERE id = ?";
        const giocatoriSql = "UPDATE giocatori SET acquistato = 0 WHERE nome = ? AND asta_id = ?";

        db.serialize(() => {
            db.run("BEGIN TRANSACTION");
            db.run(giocatoriSql, [nome, astaId]);
            db.run(acquistiSql, [id]);
            db.run("COMMIT", (err) => {
                if (err) return reject(err);
                resolve(null);
            });
        });
    });
};

exports.updateAcquisto = (astaId, id, crediti, fantallenatoreId) => {
    return new Promise((resolve, reject) => {
        const sql = "UPDATE acquisti SET crediti = ?, fantallenatore_id = ? WHERE id = ?";
        db.run(sql, [crediti, fantallenatoreId, id], function (err) {
            if (err) return reject(err);
            if (this.changes !== 1) resolve({ error: `Acquisto not found ${this.changes}.` });
            else resolve(exports.getAcquisto(id));
        });
    });
};
