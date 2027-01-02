"use strict";

const express = require("express");
const morgan = require("morgan");
const { body, check, param, validationResult } = require("express-validator");
const cors = require("cors");

const PORT = 3001;
const TIPI_ASTA = ["classic", "mantra"];
const RUOLI = {
    classic: ["P", "D", "C", "A"],
    mantra: ["P", "Dc", "Dd", "Ds", "B", "E", "M", "C", "T", "W", "A", "Pc"]
};

const asteDao = require("./dao-aste");

const app = express();
app.use(morgan('dev'));
app.use(cors());
app.use(express.json());

const errorFormatter = ({ location, path, msg }) => {
    return `${location}[${path}]: ${msg}`;
};

const validate = (req, res, next) => {
    const errors = validationResult(req).formatWith(errorFormatter);
    if (errors.isEmpty()) return next();
    res.status(422).json({ error: "Invalid input.", details: errors.array() });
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
        param("id").isInt({ min: 1 })
    ],
    validate,
    async (req, res) => {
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
        body("nome").isString().bail().trim().isLength({ min: 1, max: 100 }),
        body("tipo").isString().bail().isIn(TIPI_ASTA),
        body("nFantallenatori").not().isArray().bail().isInt({ min: 2 }).toInt()
    ],
    validate,
    async (req, res) => {
        const { nome, tipo, nFantallenatori } = req.body;

        try {
            const result = await asteDao.createAsta({ nome, tipo, nFantallenatori });
            res.status(201).json(result);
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
        param("id").isInt({ min: 1 }),
        body().custom((value) => value?.nome !== undefined || value?.nFantallenatori !== undefined)
            .withMessage("nome or nFantallenatori required"),
        body("nome").optional().isString().bail().trim().isLength({ min: 1, max: 100 }),
        body("nFantallenatori").optional().not().isArray().bail().isInt({ min: 2 }).toInt()
    ],
    validate,
    async (req, res) => {
        const { id } = req.params;
        const { nome, nFantallenatori } = req.body;

        try {
            const asta = await asteDao.getAsta(id);
            if (asta.error) return res.status(404).json(asta);

            if (nFantallenatori !== undefined) {
                const fantallenatori = await asteDao.getFantallenatori(id);
                if (nFantallenatori < fantallenatori.length)
                    return res.status(409).json({ error: "nFantallenatori is lower than the number of existing fantallenatori." });
            }

            const result = await asteDao.updateAsta(id, nome ?? asta.nome, nFantallenatori ?? asta.nFantallenatori);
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
        param("id").isInt({ min: 1 })
    ],
    validate,
    async (req, res) => {
        const { id } = req.params;

        try {
            const asta = await asteDao.getAsta(id);
            if (asta.error) return res.status(404).json(asta);

            const result = await asteDao.deleteAsta(id);
            if (result.error) res.status(409).json(result);
            else res.status(204).end();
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
        param("id").isInt({ min: 1 })
    ],
    validate,
    async (req, res) => {
        const { id } = req.params;
        const { ruolo } = req.query;

        try {
            const asta = await asteDao.getAsta(id);
            if (asta.error) return res.status(404).json(asta);

            if (ruolo !== undefined && !RUOLI[asta.tipo].includes(ruolo))
                return res.status(422).json({ error: "Invalid input.", details: ["query[ruolo]: Invalid value"] });

            const result = await asteDao.getGiocatori(id, ruolo);
            res.json(result);
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// 7. [ok] Ritorna un giocatore dato l'id
app.get(
    "/api/aste/:astaId/giocatori/:id",
    [
        param("astaId").isInt({ min: 1 }),
        param("id").isInt({ min: 1 })
    ],
    validate,
    async (req, res) => {
        const { astaId, id } = req.params;

        try {
            const result = await asteDao.getGiocatore(astaId, id);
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
        param("id").isInt({ min: 1 }),
        body("nome").isString().bail().trim().isLength({ min: 1, max: 100 }),
        body("squadra").isString().bail().trim().isLength({ min: 1, max: 100 }),
        body("ruoli").isArray({ min: 1 }).bail().custom((ruoli) => new Set(ruoli).size === ruoli.length),
        body("note").optional().isString().bail().isLength({ max: 500 })
    ],
    validate,
    async (req, res) => {
        const { id } = req.params;
        const { nome, squadra, ruoli, note = "" } = req.body;

        try {
            const asta = await asteDao.getAsta(id);
            if (asta.error) return res.status(404).json(asta);

            const isMantra = asta.tipo === "mantra";
            if (!isMantra && ruoli.length > 1 || !ruoli.every((ruolo) => RUOLI[asta.tipo].includes(ruolo)))
                return res.status(422).json({ error: "Invalid input.", details: ["body[ruoli]: Invalid value"] });

            const ruoloMantra = isMantra ? ruoli.join("/") : "";
            const result = await asteDao.createGiocatore(id, nome, squadra, ruoli, ruoloMantra, note);
            if (result.error) res.status(409).json(result);
            else res.status(201).json(result);
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// 9. [ok] Aggiorna le note di un giocatore
app.patch(
    "/api/aste/:astaId/giocatori/:id/note",
    [
        param("astaId").isInt({ min: 1 }),
        param("id").isInt({ min: 1 }),
        body("note").isString().bail().isLength({ max: 500 })
    ],
    validate,
    async (req, res) => {
        const { astaId, id } = req.params;

        try {
            const result = await asteDao.updateNote(astaId, id, req.body.note);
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
    "/api/aste/:astaId/giocatori/:id/squadra",
    [
        param("astaId").isInt({ min: 1 }),
        param("id").isInt({ min: 1 }),
        body("squadra").isString().bail().trim().isLength({ min: 1, max: 100 })
    ],
    validate,
    async (req, res) => {
        const { astaId, id } = req.params;

        try {
            const result = await asteDao.updateSquadra(astaId, id, req.body.squadra);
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
    "/api/aste/:astaId/giocatori/:id/indexRuolo",
    [
        param("astaId").isInt({ min: 1 }),
        param("id").isInt({ min: 1 }),
        body("indexRuolo").not().isArray().bail().isInt({ min: 1 }).toInt()
    ],
    validate,
    async (req, res) => {
        const { astaId, id } = req.params;

        try {
            const giocatore = await asteDao.getGiocatore(astaId, id);
            if (giocatore.error) return res.status(404).json(giocatore);

            const result = await asteDao.updateIndexRuolo(astaId, id, req.body.indexRuolo);
            if (result.error) res.status(409).json(result);
            else res.json(result);
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// 12. [ok] Cambia un giocatore da classificato a non classificato e viceversa
app.patch(
    "/api/aste/:astaId/giocatori/:id/classificato",
    [
        param("astaId").isInt({ min: 1 }),
        param("id").isInt({ min: 1 }),
        body("classificato").isBoolean({ strict: true })
    ],
    validate,
    async (req, res) => {
        const { astaId, id } = req.params;

        try {
            const result = await asteDao.setClassificato(astaId, id, req.body.classificato);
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
    "/api/aste/:astaId/giocatori/:id",
    [
        param("astaId").isInt({ min: 1 }),
        param("id").isInt({ min: 1 })
    ],
    validate,
    async (req, res) => {
        const { astaId, id } = req.params;

        try {
            const giocatore = await asteDao.getGiocatore(astaId, id);
            if (giocatore.error) return res.status(404).json(giocatore);

            const result = await asteDao.deleteGiocatore(astaId, id);
            if (result.error) res.status(409).json(result);
            else res.status(204).end();
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// 14. [ok] Ritorna i fantallenatori di un'asta
app.get(
    "/api/aste/:astaId/fantallenatori",
    [
        param("astaId").isInt({ min: 1 })
    ],
    validate,
    async (req, res) => {
        const { astaId } = req.params;

        try {
            const asta = await asteDao.getAsta(astaId);
            if (asta.error) return res.status(404).json(asta);

            const result = await asteDao.getFantallenatori(astaId);
            res.json(result);
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// 15. [ok] Ritorna tutti gli acquisti di un'asta
app.get(
    "/api/aste/:astaId/acquisti",
    [
        param("astaId").isInt({ min: 1 })
    ],
    validate,
    async (req, res) => {
        const { astaId } = req.params;

        try {
            const asta = await asteDao.getAsta(astaId);
            if (asta.error) return res.status(404).json(asta);

            const result = await asteDao.getAcquisti(astaId);
            res.json(result);
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// 16. [ok] Ritorna un fantallenatore dato l'id
app.get(
    "/api/aste/:astaId/fantallenatori/:id",
    [
        param("astaId").isInt({ min: 1 }),
        param("id").isInt({ min: 1 })
    ],
    validate,
    async (req, res) => {
        const { astaId, id } = req.params;

        try {
            const result = await asteDao.getFantallenatore(astaId, id);
            if (result.error) res.status(404).json(result);
            else res.json(result);
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// 17. Crea un fantallenatore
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
    validate,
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
            if (result.error) res.status(404).json(result);
            else res.json(result);
        } catch (err) {
            console.log(err);
            res.status(503).json({ error: "Database error." });
        }
    }
);

// 18. Ritorna un acquisto dato l'id
app.get(
    "/api/aste/:asta_id/acquisti/:id",
    [
        check("asta_id").isInt({ min: 1 }),
        check("id").isInt({ min: 1 })
    ],
    validate,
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

// 19. Aggiunge un acquisto
app.post(
    "/api/aste/:asta_id/acquisti",
    [
        check("asta_id").isInt({ min: 1 }),
        check("fantallenatore_id").isInt({ min: 1 }),
        check("giocatore_id").isInt({ min: 1 }),
        check("nome").isLength({ min: 1, max: 100 }),
        check("crediti").isInt({ min: 1 })
    ],
    validate,
    async (req, res) => {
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

// 20. Modifica fantallenatore (max crediti, nome, limiti acquisti)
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
    validate,
    async (req, res) => {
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

// 21. Elimina un fantallenatore
app.delete(
    "/api/aste/:asta_id/fantallenatori/:id",
    [
        check("asta_id").isInt({ min: 1 }),
        check("id").isInt({ min: 1 })
    ],
    validate,
    async (req, res) => {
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
    validate,
    async (req, res) => {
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
    validate,
    async (req, res) => {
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

app.use((err, req, res, next) => {
    if (err.status >= 400 && err.status < 500) return res.status(err.status).json({ error: "Invalid request." });
    console.log(err);
    res.status(500).json({ error: "Internal server error." });
});

app.listen(PORT, (err) => {
    if (err) console.log(err)
    else console.log(`Server running on http://localhost:${PORT}/`)
});
