# Quantum Scalper Pro - Enhanced (v2.0)

**A high-intelligence, multi-indicator scalping bot for Deriv/Binary.com, featuring a futuristic, robotic interface.**

This project is an enhanced version of the original Quantum Scalper Pro, focusing on improving trading intelligence, decision-making accuracy, and providing a visually striking, "robotic" user experience. It is designed for easy deployment and use directly in a web browser.

## ✨ Key Enhancements in v2.0

### 🧠 Enhanced Intelligence and Accuracy
The core trading logic has been upgraded from a simple EMA/RSI strategy to a **Multi-Indicator Decision Engine**. This engine combines signals from five key technical indicators for higher-confidence trades:

1.  **EMA Crossover (20/50):** For trend confirmation.
2.  **RSI (14):** For overbought/oversold conditions.
3.  **MACD Histogram (12/26/9):** For momentum confirmation.
4.  **Stochastic Oscillator (5/3/3):** For short-term reversal signals.
5.  **Bollinger Bands (13, 3 SD):** For identifying price extremes and scalping entry points.

A **Confidence Threshold** parameter allows the user to control the minimum required consensus among indicators before a trade is executed, significantly improving decision-making accuracy.

### 🤖 Robotic Aesthetic (UI/UX)
The user interface has been completely redesigned to meet the request for a more "robotic" look:
*   **Neon Glow:** A dark theme with vibrant neon cyan and green accents.
*   **Tech Font:** Use of the `Orbitron` font for a futuristic, high-tech feel.
*   **Terminal Logs:** The trading log panel mimics a classic terminal interface with monospaced font and colored output for system messages, wins, and losses.
*   **Real-time Feedback:** Clear, immediate visual feedback on connection status, trade signals, and cooldown periods.

### ⚙️ Robust and Deployable Code
*   **Modular Structure:** Code is separated into `index.html`, `styles.css`, and `script.js` for maintainability.
*   **External Library:** Utilizes the `technicalindicators` library via CDN for robust and accurate technical analysis calculations.
*   **GitHub Ready:** Includes a standard MIT License and this comprehensive `README.md`.

## 🚀 Getting Started

### Prerequisites
*   A modern web browser (Chrome, Firefox, Edge).
*   A Deriv/Binary.com account and a valid **API Token**.

### Deployment (GitHub Pages Ready)

1.  **Clone the Repository:**
    ```bash
    git clone https://github.com/your-username/quantum-scalper-pro-enhanced.git
    cd quantum-scalper-pro-enhanced
    ```
2.  **Open in Browser:**
    Simply open the `index.html` file in your web browser. No local server is required.
3.  **Connect:**
    Enter your Deriv API Token in the **API CONNECTION** panel and click **CONNECT**.
4.  **Configure:**
    Adjust the **TRADING CONTROLS** parameters, including the new `Confidence Threshold`, to fine-tune the bot's strategy.
5.  **Start Trading:**
    Click **START TRADING** to activate the bot.

## ⚠️ Disclaimer

Trading is risky. This bot is provided for educational and informational purposes only. Use at your own risk. Always test on a demo account first.

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
