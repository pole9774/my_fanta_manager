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

// 1. [ok] Ritorna tutte le aste
app.get(
    "/api/aste",
    async (req, res) => {
        try {
            const result = await asteDao.getAste();
            res.json(result);
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// 2. [ok] Ritorna un'asta dato l'id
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

// 3. [ok] Crea un'asta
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
            if (result.error) res.status(404).json(result);
            else res.json(result);
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// 4. [ok] Aggiorna un'asta (nome e numero fantallenatori, il tipo non è modificabile)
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
            if (result.error) res.status(404).json(result);
            else res.json(result);
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// 5. [ok] Elimina un'asta
app.delete(
    "/api/aste/:id",
    [
        check("id").isInt({ min: 1 })
    ],
    async (req, res) => {
        const errors = validationResult(req).formatWith(errorFormatter);
        if (!errors.isEmpty()) return res.status(422).json(errors.errors);

        try {
            await asteDao.deleteAsta(req.params.id);
            res.status(200).end();
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// 6. [ok] Ritorna tutti i giocatori di un'asta (filtro su ruolo)
app.get(
    "/api/aste/:id/giocatori",
    [
        check("id").isInt({ min: 1 })
    ],
    async (req, res) => {
        const errors = validationResult(req).formatWith(errorFormatter);
        if (!errors.isEmpty()) return res.status(422).json(errors.errors);

        try {
            const result = await asteDao.getGiocatori(req.params.id, req.query.ruolo);
            res.json(result);
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// 7. [ok] Ritorna un giocatore dato l'id
app.get(
    "/api/aste/:asta_id/giocatori/:id",
    [
        check("asta_id").isInt({ min: 1 }),
        check("id").isInt({ min: 1 })
    ],
    async (req, res) => {
        const errors = validationResult(req).formatWith(errorFormatter);
        if (!errors.isEmpty()) return res.status(422).json(errors.errors);

        try {
            const result = await asteDao.getGiocatore(req.params.id);
            if (result.error) res.status(404).json(result);
            else res.json(result);
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// 8. [ok] Crea un giocatore
app.post(
    "/api/aste/:id/giocatori",
    [
        check("id").isInt({ min: 1 }),
        check("nome").isLength({ min: 1, max: 100 }),
        check("squadra").isLength({ min: 1, max: 100 }),
        check("ruolo").isLength({ min: 1, max: 3 }),
        check("ruolo_mantra").isLength({ min: 0, max: 12 }),
        check("note").isLength({ min: 0, max: 500 })
    ],
    async (req, res) => {
        const errors = validationResult(req).formatWith(errorFormatter);
        if (!errors.isEmpty()) return res.status(422).json(errors.errors);

        try {
            const result = await asteDao.createGiocatore(
                req.params.id,
                req.body.nome,
                req.body.squadra,
                req.body.ruolo,
                req.body.ruolo_mantra,
                req.body.note
            );
            if (result.error) res.status(404).json(result);
            else res.json(result);
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// 9. [ok] Aggiorna le note di un giocatore
app.patch(
    "/api/aste/:asta_id/giocatori/:id/note",
    [
        check("asta_id").isInt({ min: 1 }),
        check("id").isInt({ min: 1 }),
        check("nome").isLength({ min: 1, max: 100 }),
        check("note").isLength({ min: 0, max: 500 })
    ],
    async (req, res) => {
        const errors = validationResult(req).formatWith(errorFormatter);
        if (!errors.isEmpty()) return res.status(422).json(errors.errors);

        try {
            const result = await asteDao.updateNote(req.params.asta_id, req.params.id, req.body.nome, req.body.note);
            if (result.error) res.status(404).json(result);
            else res.json(result);
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// 10. [ok] Cambia squadra di un giocatore
app.patch(
    "/api/aste/:asta_id/giocatori/:id/squadra",
    [
        check("asta_id").isInt({ min: 1 }),
        check("id").isInt({ min: 1 }),
        check("nome").isLength({ min: 1, max: 100 }),
        check("squadra").isLength({ min: 0, max: 100 })
    ],
    async (req, res) => {
        const errors = validationResult(req).formatWith(errorFormatter);
        if (!errors.isEmpty()) return res.status(422).json(errors.errors);

        try {
            const result = await asteDao.updateSquadra(req.params.asta_id, req.params.id, req.body.nome, req.body.squadra);
            if (result.error) res.status(404).json(result);
            else res.json(result);
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// 11. [ok] Aggiorna index_ruolo di un giocatore
app.patch(
    "/api/aste/:asta_id/giocatori/:id/index_ruolo",
    [
        check("asta_id").isInt({ min: 1 }),
        check("id").isInt({ min: 1 }),
        check("ruolo").isLength({ min: 1, max: 3 }),
        check("index_ruolo").isInt({ min: 1 })
    ],
    async (req, res) => {
        const errors = validationResult(req).formatWith(errorFormatter);
        if (!errors.isEmpty()) return res.status(422).json(errors.errors);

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

// 12. [ok] Cambia un giocatore da classificato a non classificato e viceversa
app.patch(
    "/api/aste/:asta_id/giocatori/:id/classificato",
    [
        check("asta_id").isInt({ min: 1 }),
        check("id").isInt({ min: 1 }),
        check("ruolo").isLength({ min: 1, max: 3 }),
        check("classificato").isBoolean()
    ],
    async (req, res) => {
        const errors = validationResult(req).formatWith(errorFormatter);
        if (!errors.isEmpty()) return res.status(422).json(errors.errors);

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

// 13. [ok] Elimina giocatore
app.delete(
    "/api/aste/:asta_id/giocatori/:id",
    [
        check("asta_id").isInt({ min: 1 }),
        check("id").isInt({ min: 1 }),
        check("nome").isLength({ min: 1, max: 100 })
    ],
    async (req, res) => {
        const errors = validationResult(req).formatWith(errorFormatter);
        if (!errors.isEmpty()) return res.status(422).json(errors.errors);

        try {
            await asteDao.deleteGiocatore(req.params.id, req.params.asta_id, req.body.nome);
            res.status(200).end();
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// 14. [ok] Ritorna i fantallenatori di un'asta
app.get(
    "/api/aste/:asta_id/fantallenatori",
    [
        check("asta_id").isInt({ min: 1 })
    ],
    async (req, res) => {
        const errors = validationResult(req).formatWith(errorFormatter);
        if (!errors.isEmpty()) return res.status(422).json(errors.errors);

        try {
            const result = await asteDao.getFantallenatori(req.params.asta_id);
            res.json(result);
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// 15. [ok] Ritorna tutti gli acquisti di un'asta
app.get(
    "/api/aste/:asta_id/acquisti",
    [
        check("asta_id").isInt({ min: 1 })
    ],
    async (req, res) => {
        const errors = validationResult(req).formatWith(errorFormatter);
        if (!errors.isEmpty()) return res.status(422).json(errors.errors);

        try {
            const result = await asteDao.getAcquisti(req.params.asta_id);
            res.json(result);
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// 16. [ok] Ritorna un fantallenatore dato l'id
app.get(
    "/api/aste/:asta_id/fantallenatori/:id",
    [
        check("asta_id").isInt({ min: 1 }),
        check("id").isInt({ min: 1 })
    ],
    async (req, res) => {
        const errors = validationResult(req).formatWith(errorFormatter);
        if (!errors.isEmpty()) return res.status(422).json(errors.errors);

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

// 17. [ok] Crea un fantallenatore
app.post(
    "/api/aste/:asta_id/fantallenatori",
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
        const errors = validationResult(req).formatWith(errorFormatter);
        if (!errors.isEmpty()) return res.status(422).json(errors.errors);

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
            if (result.error) res.status(404).json(result);
            else res.json(result);
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// 18. [ok] Ritorna un acquisto dato l'id
app.get(
    "/api/aste/:asta_id/acquisti/:id",
    [
        check("asta_id").isInt({ min: 1 }),
        check("id").isInt({ min: 1 })
    ],
    async (req, res) => {
        const errors = validationResult(req).formatWith(errorFormatter);
        if (!errors.isEmpty()) return res.status(422).json(errors.errors);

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

// 19. [ok] Aggiunge un acquisto
app.post(
    "/api/aste/:asta_id/acquisti",
    [
        check("asta_id").isInt({ min: 1 }),
        check("fantallenatore_id").isInt({ min: 1 }),
        check("giocatore_id").isInt({ min: 1 }),
        check("nome").isLength({ min: 1, max: 100 }),
        check("crediti").isInt({ min: 1 })
    ],
    async (req, res) => {
        const errors = validationResult(req).formatWith(errorFormatter);
        if (!errors.isEmpty()) return res.status(422).json(errors.errors);

        try {
            const result = await asteDao.createAcquisto(req.params.asta_id, req.body.fantallenatore_id, req.body.giocatore_id, req.body.nome, req.body.crediti);
            if (result.error) res.status(404).json(result);
            else res.json(result);
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// 20. [ok] Modifica fantallenatore (max crediti, nome, limiti acquisti)
app.patch(
    "/api/aste/:asta_id/fantallenatori/:id",
    [
        check("asta_id").isInt({ min: 1 }),
        check("id").isInt({ min: 1 }),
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
        const errors = validationResult(req).formatWith(errorFormatter);
        if (!errors.isEmpty()) return res.status(422).json(errors.errors);

        try {
            const result = await asteDao.updateFantallenatore(
                req.params.asta_id,
                req.params.id,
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
            if (result.error) res.status(404).json(result);
            else res.json(result);
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// 21. [ok] Elimina un fantallenatore
app.delete(
    "/api/aste/:asta_id/fantallenatori/:id",
    [
        check("asta_id").isInt({ min: 1 }),
        check("id").isInt({ min: 1 })
    ],
    async (req, res) => {
        const errors = validationResult(req).formatWith(errorFormatter);
        if (!errors.isEmpty()) return res.status(422).json(errors.errors);

        try {
            await asteDao.deleteFantallenatore(req.params.id);
            res.status(200).end();
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// 22. Elimina un acquisto
app.delete(
    "/api/aste/:asta_id/acquisti/:id",
    [
        check("asta_id").isInt({ min: 1 }),
        check("id").isInt({ min: 1 }),
        check("nome").isLength({ min: 1, max: 100 })
    ],
    async (req, res) => {
        const errors = validationResult(req).formatWith(errorFormatter);
        if (!errors.isEmpty()) return res.status(422).json(errors.errors);

        try {
            await asteDao.deleteAcquisto(req.params.id, req.params.asta_id, req.body.nome);
            res.status(200).end();
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// 23. Ri-assegna acquisto (crediti e fantallenatore)
app.patch(
    "/api/aste/:asta_id/acquisti/:id",
    [
        check("asta_id").isInt({ min: 1 }),
        check("id").isInt({ min: 1 }),
        check("crediti").isInt({ min: 1 }),
        check("fantallenatore_id").isInt({ min: 1 })
    ],
    async (req, res) => {
        const errors = validationResult(req).formatWith(errorFormatter);
        if (!errors.isEmpty()) return res.status(422).json(errors.errors);

        try {
            const result = await asteDao.updateAcquisto(req.params.asta_id, req.params.id, req.body.crediti, req.body.fantallenatore_id);
            if (result.error) res.status(404).json(result);
            else res.json(result);
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
)

app.listen(PORT, (err) => {
    if (err) console.log(err)
    else console.log(`Server running on http://localhost:${PORT}/`)
});
