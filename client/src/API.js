const SERVER_URL = 'http://localhost:3001/api/';

async function getAste() {
    const response = await fetch(SERVER_URL + "aste");

    if (response.ok) {
        const aste = await response.json();
        return aste;
    } else {
        throw new Error("Error. Please reload the page.");
    }
}

const API = {
    getAste
};

export default API;
