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

app.listen(PORT, (err) => {
    if (err) console.log(err)
    else console.log(`Server running on http://localhost:${PORT}/`)
});
