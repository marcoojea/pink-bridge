// jsdom dice que el navegador está en inglés; las pruebas están escritas en español.
Object.defineProperty(window.navigator, "language", { value: "es-ES", configurable: true });
