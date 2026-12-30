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

exports.getAste = () => {
    return new Promise((resolve, reject) => {
        const sql = "SELECT id, nome, tipo, n_fantallenatori FROM Aste";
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
