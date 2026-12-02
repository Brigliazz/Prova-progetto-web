// Id numerico univoco: millisecondi * 1000 + contatore.
// Con il solo Date.now() due record creati nello stesso millisecondo avrebbero lo stesso id.
// Il risultato resta sotto Number.MAX_SAFE_INTEGER, quindi è sicuro anche nel JSON e nel browser.
let counter = 0;

function newId() {
    counter = (counter + 1) % 1000;
    return Date.now() * 1000 + counter;
}

module.exports = { newId };
