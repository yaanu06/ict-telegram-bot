const SYMBOLS = Object.freeze({
    'XAU/USD': 'OANDA:XAUUSD',
    'XAG/USD': 'OANDA:XAGUSD',
    'EUR/USD': 'FX:EURUSD',
    'USD/JPY': 'FX:USDJPY',
    'BTC/USD': 'BINANCE:BTCUSDT'
});

function tradingViewSymbol(symbol) {
    const normalized = String(symbol || '').trim().toUpperCase();
    return SYMBOLS[normalized] || null;
}

async function captureTradingViewChart({ symbol, timeframe = '60', executablePath = '/usr/bin/chromium' } = {}) {
    let chromium;
    try { ({ chromium } = require('playwright-core')); } catch {
        throw new Error('live chart capture dependency is unavailable');
    }
    const providerSymbol = tradingViewSymbol(symbol);
    if (!providerSymbol) throw new Error('chart capture does not support this symbol');
    const url = new URL('https://www.tradingview.com/chart/');
    url.searchParams.set('symbol', providerSymbol);
    url.searchParams.set('interval', String(timeframe));
    const browser = await chromium.launch({
        executablePath,
        headless: true,
        args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--disable-extensions']
    });
    try {
        const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
        await page.goto(url.toString(), { waitUntil: 'domcontentloaded', timeout: 25_000 });
        await page.waitForTimeout(7_000);
        return {
            png: await page.screenshot({ type: 'png' }),
            source_url: url.toString(),
            provider_symbol: providerSymbol
        };
    } finally {
        await browser.close();
    }
}

module.exports = { captureTradingViewChart, tradingViewSymbol };
