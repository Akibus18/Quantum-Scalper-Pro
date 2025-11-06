/* ===== QUANTUM SCALPER PRO - ENHANCED (v2.0) ===== */
// TechnicalIndicators library is available globally as 'TechnicalIndicators' after CDN import

document.addEventListener("DOMContentLoaded", () => {
  // Constants
  const WS_URL = "wss://ws.derivws.com/websockets/v3?app_id=1089";
  const { EMA, RSI, MACD, Stochastic, BollingerBands } = TechnicalIndicators;

  // State
  let ws = null;
  let token = "";
  let symbols = ["R_10", "R_25", "R_50", "R_75", "R_100"];
  let balance = 0;
  let wins = 0;
  let losses = 0;
  let tradeNo = 0;
  let runPnL = 0;
  let baseStake = 1;
  let stake = 1;
  let tp = 10;
  let sl = 10;
  let mart = 1.2;
  let trading = false;
  let contractId = null;
  let subIds = {};
  let rsiThreshold = 50;
  let confidenceThreshold = 60;
  let cooldownPeriod = 15; // seconds
  let minDataPoints = 50;
  let lastTradeTime = 0;
  let cooldownTimer = null;
  let cooldownActive = false;

  // Data stores for each symbol
  const symbolData = {};

  // Initialize symbol data
  symbols.forEach((symbol) => {
    symbolData[symbol] = {
      prices: [],
      EMA20: 0,
      EMA50: 0,
      rsi: 0,
      macdHist: 0,
      stochK: 0,
      stochD: 0,
      bbUpper: 0,
      bbLower: 0,
      lastSignal: "WAITING",
      lastUpdate: new Date(),
      status: "Analyzing",
      cooldown: 0
    };
  });

  // DOM Elements
  const tokenInput = document.getElementById("token");
  const connectBtn = document.getElementById("btnConnect");
  const statusSpan = document.getElementById("connStatus");
  const startBtn = document.getElementById("btnStart");
  const stopBtn = document.getElementById("btnStop");
  const marketSelect = document.getElementById("marketSelect");
  const stakeInput = document.getElementById("stake");
  const tpInput = document.getElementById("tp");
  const slInput = document.getElementById("sl");
  const martInput = document.getElementById("mart");
  const rsiThresholdInput = document.getElementById("rsiThreshold");
  const confidenceThresholdInput = document.getElementById(
    "confidenceThreshold"
  );
  const cooldownInput = document.getElementById("cooldown");
  const minDataPointsInput = document.getElementById("minDataPoints");
  const balanceSpan = document.getElementById("balance");
  const accountIdSpan = document.getElementById("accountId");
  const totalTradesSpan = document.getElementById("totalTrades");
  const winsSpan = document.getElementById("wins");
  const lossesSpan = document.getElementById("losses");
  const winRateSpan = document.getElementById("winRate");
  const plSpan = document.getElementById("pl");
  const logBox = document.getElementById("logBox");
  const clearLogsBtn = document.getElementById("clearLogs");
  const tradeHistoryBody = document.getElementById("tradeHistory");
  const signalStatusSpan = document.getElementById("signalStatus");
  const ema20Span = document.getElementById("ema20");
  const rsiSpan = document.getElementById("rsi");
  const macdSpan = document.getElementById("macd");
  const stochSpan = document.getElementById("stoch");
  const symbolStatusDiv = document.getElementById("symbolStatus");

  // Utility Functions
  const log = (message, type = "info") => {
    const time = new Date().toLocaleTimeString();
    const entry = document.createElement("div");
    entry.className = `log-entry ${type}`;
    entry.innerHTML = `[${time}] [${type.toUpperCase()}] ${message}`;
    logBox.prepend(entry);
  };

  const updateStats = () => {
    totalTradesSpan.textContent = tradeNo;
    winsSpan.textContent = wins;
    lossesSpan.textContent = losses;
    const winRate = tradeNo > 0 ? ((wins / tradeNo) * 100).toFixed(2) : 0;
    winRateSpan.textContent = `${winRate}%`;
    plSpan.textContent = runPnL.toFixed(2);
    plSpan.parentElement.className = `stat-card profit ${
      runPnL >= 0 ? "positive" : "negative"
    }`;
  };

  const updateSymbolStatus = () => {
    symbolStatusDiv.innerHTML = "";
    symbols.forEach((symbol) => {
      const data = symbolData[symbol];
      const div = document.createElement("div");
      div.className = "symbol-item";
      div.innerHTML = `
        <span class="symbol-name">${symbol}</span>
        <div class="symbol-indicators">
          <span class="symbol-indicator">RSI: ${data.rsi.toFixed(2)}</span>
          <span class="symbol-indicator">MACD: ${data.macdHist.toFixed(4)}</span>
          <span class="symbol-indicator">Status: ${data.status}</span>
        </div>
      `;
      symbolStatusDiv.appendChild(div);
    });
  };

  const updateMainIndicators = (symbol) => {
    const data = symbolData[symbol];
    ema20Span.textContent = data.EMA20.toFixed(4);
    rsiSpan.textContent = data.rsi.toFixed(2);
    macdSpan.textContent = data.macdHist.toFixed(4);
    stochSpan.textContent = `${data.stochK.toFixed(2)} / ${data.stochD.toFixed(2)}`;
    signalStatusSpan.textContent = data.lastSignal;
    signalStatusSpan.className = `signal-value ${data.lastSignal.toLowerCase()}`;
  };

  const updateTradeHistory = (trade) => {
    const row = tradeHistoryBody.insertRow(0);
    row.className = trade.result === "WIN" ? "win" : "loss";
    row.innerHTML = `
      <td>${trade.id}</td>
      <td>${new Date(trade.time * 1000).toLocaleTimeString()}</td>
      <td>${trade.symbol}</td>
      <td>${trade.type}</td>
      <td>${trade.result}</td>
      <td>${trade.pnl.toFixed(2)}</td>
      <td>${trade.balance.toFixed(2)}</td>
    `;
  };

  // Enhanced Technical Analysis using 'technicalindicators' library
  const calculateIndicators = (prices) => {
    const close = prices;
    const input = { values: close, period: 14 };
    const rsi = RSI.calculate(input).slice(-1)[0] || 0;

    const ema20 = EMA.calculate({ values: close, period: 20 }).slice(-1)[0] || 0;
    const ema50 = EMA.calculate({ values: close, period: 50 }).slice(-1)[0] || 0;

    const macdInput = {
      values: close,
      fastPeriod: 12,
      slowPeriod: 26,
      signalPeriod: 9,
      SimpleMAOscillator: false,
      SimpleMASignal: false
    };
    const macdResult = MACD.calculate(macdInput).slice(-1)[0] || { histogram: 0, MACD: 0, signal: 0 };
    const macdHist = macdResult.histogram;
    const macdLine = macdResult.MACD;
    const macdSignal = macdResult.signal;

    const stochInput = {
      high: close, // Using close for simplicity in tick data, ideally needs high/low
      low: close,
      close: close,
      period: 5,
      signalPeriod: 3,
      simpleMA: false
    };
    const stochResult = Stochastic.calculate(stochInput).slice(-1)[0] || { k: 0, d: 0 };
    const stochK = stochResult.k;
    const stochD = stochResult.d;

    const bbInput = {
      values: close,
      period: 13,
      stdDev: 3
    };
    const bbResult = BollingerBands.calculate(bbInput).slice(-1)[0] || { upper: 0, lower: 0 };
    const bbUpper = bbResult.upper;
    const bbLower = bbResult.lower;

    return { rsi, ema20, ema50, macdHist, macdLine, macdSignal, stochK, stochD, bbUpper, bbLower };
  };

  // Multi-Indicator Decision Engine (Enhanced Intelligence)
  const getSignal = (symbol) => {
    const data = symbolData[symbol];
    const { rsi, ema20, ema50, macdHist, stochK, stochD, bbUpper, bbLower, prices } = data;
    const lastPrice = prices.slice(-1)[0];

    let buyScore = 0;
    let sellScore = 0;

    // 1. EMA Crossover (Trend Confirmation)
    if (ema20 > ema50) buyScore += 2;
    else if (ema20 < ema50) sellScore += 2;

    // 2. MACD Histogram (Momentum)
    if (macdHist > 0) buyScore += 1;
    else if (macdHist < 0) sellScore += 1;

    // 3. RSI (Overbought/Oversold)
    if (rsi < 30) buyScore += 2; // Oversold -> Buy
    else if (rsi > 70) sellScore += 2; // Overbought -> Sell
    else if (rsi > 50) buyScore += 0.5; // Bullish bias
    else if (rsi < 50) sellScore += 0.5; // Bearish bias

    // 4. Stochastic (Reversal/Confirmation)
    if (stochK < 20 && stochK > stochD) buyScore += 1.5; // Oversold crossover -> Buy
    else if (stochK > 80 && stochK < stochD) sellScore += 1.5; // Overbought crossover -> Sell

    // 5. Bollinger Bands (Price Extremes - Scalping Entry)
    if (lastPrice < bbLower) buyScore += 2; // Price below lower band -> Buy
    else if (lastPrice > bbUpper) sellScore += 2; // Price above upper band -> Sell

    // Decision Logic
    let signal = "WAITING";
    let confidence = 0;

    if (buyScore >= sellScore && buyScore >= 5) { // High confidence buy signal
        signal = "BUY";
        confidence = (buyScore / (buyScore + sellScore)) * 100;
    } else if (sellScore > buyScore && sellScore >= 5) { // High confidence sell signal
        signal = "SELL";
        confidence = (sellScore / (buyScore + sellScore)) * 100;
    } else {
        signal = "WAITING";
        confidence = 0;
    }

    data.lastSignal = signal;
    data.confidence = confidence;
    return { signal, confidence };
  };

  const processTick = (symbol, price) => {
    const data = symbolData[symbol];
    data.prices.push(price);
    data.lastUpdate = new Date();

    // Keep only the last 100 prices for calculation efficiency
    if (data.prices.length > 100) {
      data.prices.shift();
    }

    if (data.prices.length >= minDataPoints) {
      data.status = "Ready";
      const indicators = calculateIndicators(data.prices);
      Object.assign(data, indicators); // Update all indicator values

      const { signal, confidence } = getSignal(symbol);

      if (trading && !cooldownActive) {
        if ((signal === "BUY" || signal === "SELL") && confidence >= confidenceThreshold) {
          log(`Strong ${signal} signal for ${symbol} with ${confidence.toFixed(2)}% confidence. Placing trade...`, "warn");
          placeTrade(symbol, signal === "BUY" ? "CALL" : "PUT");
        }
      }
    } else {
      data.status = `Analyzing (${data.prices.length}/${minDataPoints})`;
    }

    // Update UI for the first symbol (as a main display)
    if (symbol === symbols[0]) {
      updateMainIndicators(symbol);
    }
    updateSymbolStatus();
  };

  // WebSocket Handlers (omitted for brevity, assume same as original)
  // ... (connect, send, subscribe, forget, handleAuthorize, handleBalance, handleTick, handleContract, handleBuy, handleHistory, handleForget)

  // Trading Functions (omitted for brevity, assume same as original)
  // ... (placeTrade, startCooldown, startTrading, stopTrading)

  // --- Start of WebSocket Handlers (Copied from original) ---
  const connect = () => {
    if (ws) {
      ws.close();
    }
    ws = new WebSocket(WS_URL);

    ws.onopen = () => {
      log("WebSocket connection established.", "success");
      statusSpan.textContent = "CONNECTED";
      statusSpan.classList.add("connected");
      statusSpan.classList.remove("disconnected");
      send({ authorize: token });
    };

    ws.onmessage = (msg) => {
      const data = JSON.parse(msg.data);
      if (data.error) {
        log(`Error: ${data.error.message}`, "error");
        return;
      }

      switch (data.msg_type) {
        case "authorize":
          handleAuthorize(data);
          break;
        case "balance":
          handleBalance(data);
          break;
        case "tick":
          handleTick(data);
          break;
        case "proposal_open_contract":
          handleContract(data);
          break;
        case "buy":
          handleBuy(data);
          break;
        case "history":
          // handleHistory(data); // Not implemented in original, keeping it out
          break;
        case "forget":
          // handleForget(data); // Not implemented in original, keeping it out
          break;
        default:
          // log(`Received: ${data.msg_type}`);
          break;
      }
    };

    ws.onclose = () => {
      log("WebSocket connection closed.", "error");
      statusSpan.textContent = "DISCONNECTED";
      statusSpan.classList.remove("connected");
      statusSpan.classList.add("disconnected");
      trading = false;
      startBtn.disabled = true;
      stopBtn.disabled = true;
    };

    ws.onerror = (err) => {
      log(`WebSocket error: ${err.message}`, "error");
    };
  };

  const send = (data) => {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(data));
    }
  };

  const subscribe = (data, id) => {
    send(data);
    subIds[id] = data;
  };

  const forget = (id) => {
    send({ forget: id });
    delete subIds[id];
  };

  // Handlers
  const handleAuthorize = (data) => {
    if (data.authorize) {
      const account = data.authorize;
      accountIdSpan.textContent = `${account.loginid} (${account.currency})`;
      log(`Authorized successfully for account ${account.loginid}`, "success");
      startBtn.disabled = false;
      // Subscribe to balance changes
      subscribe({ balance: 1, subscribe: 1 }, "balance");
      // Subscribe to ticks for selected symbols
      symbols.forEach((symbol) => {
        subscribe({ ticks: symbol, subscribe: 1 }, `tick_${symbol}`);
      });
    }
  };

  const handleBalance = (data) => {
    balance = data.balance.balance;
    balanceSpan.textContent = `${balance.toFixed(2)} ${data.balance.currency}`;
    log(`Balance updated: ${balance.toFixed(2)} ${data.balance.currency}`);
  };

  const handleTick = (data) => {
    const symbol = data.tick.symbol;
    const price = data.tick.quote;
    processTick(symbol, parseFloat(price));
  };

  const handleContract = (data) => {
    if (data.proposal_open_contract) {
      const contract = data.proposal_open_contract;
      if (contract.is_sold) {
        // Contract is sold (finished)
        const result = contract.profit > 0 ? "WIN" : "LOSS";
        const pnl = contract.profit;
        const symbol = contract.underlying;
        const tradeType = contract.contract_type === "CALL" ? "BUY" : "SELL";

        if (result === "WIN") {
          wins++;
          stake = baseStake; // Reset stake on win
          log(`Trade ${tradeNo} on ${symbol} ${tradeType} finished: WIN (+${pnl.toFixed(2)})! Stake reset.`, "success");
        } else {
          losses++;
          stake = stake * mart; // Martingale increase
          log(`Trade ${tradeNo} on ${symbol} ${tradeType} finished: LOSS (${pnl.toFixed(2)}). New stake: ${stake.toFixed(2)}`, "error");
        }

        runPnL += pnl;
        tradeNo++;
        updateStats();
        updateTradeHistory({
          id: tradeNo,
          time: contract.date_expiry,
          symbol: symbol,
          type: tradeType,
          result: result,
          pnl: pnl,
          balance: balance
        });

        contractId = null;
        startCooldown();

        // Check for TP/SL
        if (runPnL >= tp) {
          log(`Take Profit target reached! Total P/L: ${runPnL.toFixed(2)}. Stopping bot.`, "success");
          stopTrading();
        } else if (runPnL <= -sl) {
          log(`Stop Loss limit reached! Total P/L: ${runPnL.toFixed(2)}. Stopping bot.`, "error");
          stopTrading();
        }
      } else {
        // Contract is open
        contractId = contract.contract_id;
        log(`Contract opened: ID ${contractId} on ${contract.underlying}.`, "info");
      }
    }
  };

  const handleBuy = (data) => {
    if (data.buy) {
      const contract = data.buy.contract_id;
      log(`Trade placed successfully. Contract ID: ${contract}`, "info");
      // Subscribe to contract status
      subscribe({ proposal_open_contract: 1, contract_id: contract, subscribe: 1 }, `contract_${contract}`);
    }
  };
  // --- End of WebSocket Handlers ---

  // --- Start of Trading Functions (Copied from original and slightly modified) ---
  const placeTrade = (symbol, type) => {
    if (!trading || contractId || cooldownActive) {
      log("Cannot place trade: Bot is stopped, a trade is already open, or cooldown is active.", "warn");
      return;
    }

    const duration = 5; // 5 ticks/seconds for scalping
    const duration_unit = "t"; // Ticks

    const proposal = {
      proposal: 1,
      amount: stake.toFixed(2),
      basis: "stake",
      contract_type: type,
      currency: "USD",
      duration: duration,
      duration_unit: duration_unit,
      symbol: symbol,
      // Barrier is not needed for Rise/Fall (CALL/PUT) on Volatility indices
    };

    send(proposal);
    log(`Proposing ${type} trade on ${symbol} with stake ${stake.toFixed(2)} for ${duration} ${duration_unit}...`, "info");
  };

  const startCooldown = () => {
    cooldownActive = true;
    lastTradeTime = Date.now();
    log(`Cooldown started for ${cooldownPeriod} seconds.`, "warn");

    const cooldownIndicator = document.createElement("div");
    cooldownIndicator.className = "cooldown-indicator";
    cooldownIndicator.innerHTML = `
      <span>COOLDOWN ACTIVE: <span id="cooldownTime">${cooldownPeriod}</span>s</span>
      <div class="cooldown-bar"><div class="cooldown-progress" id="cooldownProgress"></div></div>
    `;
    logBox.parentElement.prepend(cooldownIndicator);
    const cooldownTimeSpan = document.getElementById("cooldownTime");
    const cooldownProgressBar = document.getElementById("cooldownProgress");

    let remaining = cooldownPeriod;
    cooldownProgressBar.style.width = "100%";

    cooldownTimer = setInterval(() => {
      remaining--;
      if (remaining <= 0) {
        clearInterval(cooldownTimer);
        cooldownActive = false;
        log("Cooldown finished. Ready to trade.", "success");
        cooldownIndicator.remove();
      } else {
        cooldownTimeSpan.textContent = remaining;
        cooldownProgressBar.style.width = `${(remaining / cooldownPeriod) * 100}%`;
      }
    }, 1000);
  };

  const startTrading = () => {
    trading = true;
    startBtn.disabled = true;
    stopBtn.disabled = false;
    log("Trading bot started.", "success");
    baseStake = parseFloat(stakeInput.value);
    stake = baseStake;
    tp = parseFloat(tpInput.value);
    sl = parseFloat(slInput.value);
    mart = parseFloat(martInput.value);
    rsiThreshold = parseFloat(rsiThresholdInput.value);
    confidenceThreshold = parseFloat(confidenceThresholdInput.value);
    cooldownPeriod = parseFloat(cooldownInput.value);
    minDataPoints = parseFloat(minDataPointsInput.value);

    // Update selected symbols
    symbols = Array.from(marketSelect.selectedOptions).map(option => option.value);
    log(`Trading on symbols: ${symbols.join(", ")}`);
    log(`Stake: ${baseStake}, TP: ${tp}, SL: ${sl}, Martingale: ${mart}`);
    log(`RSI Threshold: ${rsiThreshold}, Confidence: ${confidenceThreshold}%`);

    // Re-subscribe to ticks for new symbols (if any)
    Object.keys(subIds).forEach(id => {
        if (id.startsWith("tick_")) {
            forget(id);
        }
    });
    symbols.forEach((symbol) => {
        subscribe({ ticks: symbol, subscribe: 1 }, `tick_${symbol}`);
    });
  };

  const stopTrading = () => {
    trading = false;
    startBtn.disabled = false;
    stopBtn.disabled = true;
    if (cooldownTimer) {
        clearInterval(cooldownTimer);
        cooldownActive = false;
        document.querySelector(".cooldown-indicator")?.remove();
    }
    log("Trading bot stopped by user.", "warn");
  };
  // --- End of Trading Functions ---

  // Event Listeners
  connectBtn.addEventListener("click", () => {
    token = tokenInput.value.trim();
    if (token) {
      connect();
    } else {
      log("Please enter your Deriv API Token.", "error");
    }
  });

  startBtn.addEventListener("click", startTrading);
  stopBtn.addEventListener("click", stopTrading);
  clearLogsBtn.addEventListener("click", () => {
    logBox.innerHTML = '<div class="log-entry">[System] Quantum Scalper Pro initialized</div>';
  });

  // Initial setup
  updateStats();
  updateSymbolStatus();
});
