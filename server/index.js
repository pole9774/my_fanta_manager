"use strict";

const express = require("express");
const morgan = require("morgan");
const { check, validationResult } = require("express-validator");
const cors = require("cors");

const PORT = 3001;

const asteDao = require("./dao-aste");

const app = express();
app.use(morgan('dev'));
app.use(express.json());
app.use(cors());

const errorFormatter = ({ location, msg, param, value, nestedErrors }) => {
    return `${location}[${param}]: ${msg}`;
};

// Ritorna tutte le aste
app.get(
    "/api/aste",
    (req, res) => {
        asteDao.getAste()
            .then(aste => res.json(aste))
            .catch(err => {
                console.log(err);
                res.status(503).json({ error: "Database error." });
            });
    }
);

// Ritorna un'asta dato l'id
app.get(
    "/api/aste/:id",
    [
        check("id").isInt({ min: 1 })
    ],
    async (req, res) => {
        const errors = validationResult(req).formatWith(errorFormatter);
        if (!errors.isEmpty()) return res.status(422).json(errors.errors);

        try {
            const result = await asteDao.getAsta(req.params.id);
            if (result.error) res.status(404).json(result);
            else res.json(result);
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// Crea un'asta
app.post(
    "/api/aste",
    [
        check("nome").isLength({ min: 1, max: 100 }),
        check("tipo").isLength({ min: 1, max: 100 }),
        check("nFantallenatori").isInt({ min: 1 })
    ],
    async (req, res) => {
        const errors = validationResult(req).formatWith(errorFormatter);
        if (!errors.isEmpty()) return res.status(422).json(errors.errors);

        const asta = {
            nome: req.body.nome,
            tipo: req.body.tipo,
            nFantallenatori: req.body.nFantallenatori
        };

        try {
            const result = await asteDao.createAsta(asta);
            res.json(result);
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// Aggiorna un'asta (nome e numero fantallenatori, il tipo non è modificabile)
app.patch(
    "/api/aste/:id",
    [
        check("id").isInt({ min: 1 }),
        check("nome").isLength({ min: 1, max: 100 }),
        check("nFantallenatori").isInt({ min: 1 })
    ],
    async (req, res) => {
        const errors = validationResult(req).formatWith(errorFormatter);
        if (!errors.isEmpty()) return res.status(422).json(errors.errors);

        try {
            const result = await asteDao.updateAsta(req.params.id, req.body.nome, req.body.nFantallenatori);
            res.json(result);
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// Elimina un'asta
app.delete(
    "/api/aste/:id",
    [
        check("id").isInt({ min: 1 })
    ],
    async (req, res) => {
        try {
            await asteDao.deleteAsta(req.params.id);
            res.status(200).end();
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// Ritorna tutti i giocatori di un'asta di un dato ruolo
app.get(
    "/api/aste/:id/giocatori",
    [
        check("id").isInt({ min: 1 })
    ],
    async (req, res) => {
        try {
            const result = await asteDao.getGiocatori(req.params.id, req.query.ruolo);
            res.json(result);
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// Ritorna un giocatore dato l'id
app.get(
    "/api/aste/:asta_id/giocatori/:id",
    [
        check("asta_id").isInt({ min: 1 }),
        check("id").isInt({ min: 1 })
    ],
    async (req, res) => {
        try {
            const result = await asteDao.getGiocatore(req.params.id);
            res.json(result);
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// Crea un giocatore
app.post(
    "/api/aste/:id/giocatori",
    [
        check("id").isInt({ min: 1 }),
        check("nome").isLength({ min: 1, max: 100 }),
        check("squadra").isLength({ min: 1, max: 100 }),
        check("ruolo").isLength({ min: 1, max: 3 }),
        check("ruolo_mantra").isLength({ min: 1, max: 12 }),
        check("note").isLength({ min: 0, max: 500 })
    ],
    async (req, res) => {
        try {
            const result = await asteDao.createGiocatore(
                req.params.id,
                req.body.nome,
                req.body.squadra,
                req.body.ruolo,
                req.body.ruolo_mantra,
                req.body.note
            );
            res.json(result);
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// Aggiorna le note di un giocatore
app.patch(
    "/api/aste/:asta_id/giocatori/:id/note",
    [
        check("asta_id").isInt({ min: 1 }),
        check("id").isInt({ min: 1 }),
        check("nome").isLength({ min: 1, max: 100 }),
        check("note").isLength({ min: 0, max: 500 })
    ],
    async (req, res) => {
        try {
            const result = await asteDao.updateNote(req.params.asta_id, req.params.id, req.body.nome, req.body.note);
            res.json(result);
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// Cambia squadra di un giocatore
app.patch(
    "/api/aste/:asta_id/giocatori/:id/squadra",
    [
        check("asta_id").isInt({ min: 1 }),
        check("id").isInt({ min: 1 }),
        check("nome").isLength({ min: 1, max: 100 }),
        check("squadra").isLength({ min: 0, max: 100 })
    ],
    async (req, res) => {
        try {
            const result = await asteDao.updateSquadra(req.params.asta_id, req.params.id, req.body.nome, req.body.squadra);
            res.json(result);
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// Aggiorna index_ruolo di un giocatore
app.patch(
    "/api/aste/:asta_id/giocatori/:id/index_ruolo",
    [
        check("asta_id").isInt({ min: 1 }),
        check("id").isInt({ min: 1 }),
        check("ruolo").isLength({ min: 1, max: 3 }),
        check("index_ruolo").isInt({ min: 1 })
    ],
    async (req, res) => {
        try {
            const result = await asteDao.updateIndexRuolo(req.params.asta_id, req.params.id, req.body.ruolo, req.body.index_ruolo);
            if (result.error) res.status(404).json(result);
            else res.json(result);
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

app.listen(PORT, (err) => {
    if (err) console.log(err)
    else console.log(`Server running on http://localhost:${PORT}/`)
});
