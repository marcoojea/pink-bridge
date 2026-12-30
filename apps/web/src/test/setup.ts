// jsdom dice que el navegador está en inglés; las pruebas están escritas en español.
Object.defineProperty(window.navigator, "language", { value: "es-ES", configurable: true });

// jsdom no dibuja la página, así que no tiene scrollIntoView. El desplazamiento real lo prueban los E2E.
Element.prototype.scrollIntoView = () => undefined;
