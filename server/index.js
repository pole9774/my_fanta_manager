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

// Cambia un giocatore da classificato a non classificato e viceversa
app.patch(
    "/api/aste/:asta_id/giocatori/:id/classificato",
    [
        check("asta_id").isInt({ min: 1 }),
        check("id").isInt({ min: 1 }),
        check("ruolo").isLength({ min: 1, max: 3 }),
        check("classificato").isBoolean()
    ],
    async (req, res) => {
        try {
            const result = await asteDao.setClassificato(req.params.asta_id, req.params.id, req.body.classificato, req.body.ruolo);
            if (result.error) res.status(404).json(result);
            else res.json(result);
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// Elimina giocatore
app.delete(
    "/api/aste/:asta_id/giocatori/:id",
    [
        check("asta_id").isInt({ min: 1 }),
        check("id").isInt({ min: 1 }),
        check("nome").isLength({ min: 1, max: 100 })
    ],
    async (req, res) => {
        try {
            await asteDao.deleteGiocatore(req.params.id, req.params.asta_id, req.body.nome);
            res.status(200).end();
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// Ritorna i fantallenatori di un'asta
app.get(
    "/api/asta/:asta_id/fantallenatori",
    [
        check("asta_id").isInt({ min: 1 })
    ],
    async (req, res) => {
        try {
            const result = await asteDao.getFantallenatori(req.params.asta_id);
            res.json(result);
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// Ritorna tutti gli acquisti di un'asta
app.get(
    "/api/asta/:asta_id/acquisti",
    [
        check("asta_id").isInt({ min: 1 })
    ],
    async (req, res) => {
        try {
            const result = await asteDao.getAcquisti(req.params.asta_id);
            res.json(result);
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// Ritorna un fantallenatore dato l'id
app.get(
    "/api/asta/:asta_id/fantallenatori/:id",
    [
        check("asta_id").isInt({ min: 1 }),
        check("id").isInt({ min: 1 })
    ],
    async (req, res) => {
        try {
            const result = await asteDao.getFantallenatore(req.params.id);
            if (result.error) res.status(404).json(result);
            else res.json(result);
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// Crea un fantallenatore
app.post(
    "/api/asta/:asta_id/fantallenatori",
    [
        check("asta_id").isInt({ min: 1 }),
        check("nome").isLength({ min: 1, max: 100 }),
        check("max_crediti").isInt({ min: 1 }),
        check("classic_p").isInt({ min: 0 }),
        check("classic_d").isInt({ min: 0 }),
        check("classic_c").isInt({ min: 0 }),
        check("classic_a").isInt({ min: 0 }),
        check("mantra_por_min").isInt({ min: 0 }),
        check("mantra_por_max").isInt({ min: 0 }),
        check("mantra_mov_min").isInt({ min: 0 }),
        check("mantra_mov_max").isInt({ min: 0 })
    ],
    async (req, res) => {
        try {
            const result = await asteDao.createFantallenatore(
                req.params.asta_id,
                req.body.nome,
                req.body.max_crediti,
                req.body.classic_p,
                req.body.classic_d,
                req.body.classic_c,
                req.body.classic_a,
                req.body.mantra_por_min,
                req.body.mantra_por_max,
                req.body.mantra_mov_min,
                req.body.mantra_mov_max
            );
            res.json(result);
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// Ritorna un acquisto dato l'id
app.get(
    "/api/asta/:asta_id/acquisti/:id",
    [
        check("asta_id").isInt({ min: 1 }),
        check("id").isInt({ min: 1 })
    ],
    async (req, res) => {
        try {
            const result = await asteDao.getAcquisto(req.params.id);
            if (result.error) res.status(404).json(result);
            else res.json(result);
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// Aggiunge un acquisto
app.post(
    "/api/asta/:asta_id/acquisti",
    [
        check("asta_id").isInt({ min: 1 }),
        check("fantallenatore_id").isInt({ min: 1 }),
        check("giocatore_id").isInt({ min: 1 }),
        check("crediti").isInt({ min: 1 })
    ],
    async (req, res) => {
        try {
            const result = await createAcquisto(req.params.asta_id, req.body.fantallenatore_id, req.body.giocatore_id, req.body.crediti);
            if (result.error) res.status(404).json(result);
            else res.json(result);
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// Modifica fantallenatore (max crediti, nome, limiti acquisti)

// Elimina un fantallenatore

// Elimina un acquisto

// Ri-assegna acquisto (crediti e fantallenatore)

app.listen(PORT, (err) => {
    if (err) console.log(err)
    else console.log(`Server running on http://localhost:${PORT}/`)
});
