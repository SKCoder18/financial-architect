<div align="center">
  <img src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" alt="Financial Architect Banner" width="1000">
  <br />
  <h1>🏦 Financial Architect</h1>
  <p><b>Precision-Engineered Personal Finance Insight & Automation</b></p>
  
  <p>
    <img src="https://img.shields.io/badge/Stack-React%20%2B%20Node.js-blue?style=for-the-badge" alt="Stack">
    <img src="https://img.shields.io/badge/UI-Vibrant%20Glass-f39c12?style=for-the-badge" alt="UI">
    <img src="https://img.shields.io/badge/Auth-Demo%20OTP-2ecc71?style=for-the-badge" alt="Auth">
  </p>
</div>

---

## 🌟 The Vision

**Financial Architect** is more than just an expense tracker. It’s a dynamic, "Bank-Aware" engine that automatically maps your digital world to your financial reality. Designed as a full-stack platform, it leverages intelligent regex parsing to turn raw bank SMS data (HDFC, ICICI, SBI) into actionable wealth insights.

### 🚀 Key Features

*   **🪄 Magic Sync (Clipboard Ingestion):** Simply copy a bank SMS! The AI-powered parser extracts merchant, amount, and bank ID instantly.
*   **📊 Dynamic Bank Discovery:** No manual account creation. The system detects new banks in real-time as you spend and populates your profile.
*   **📈 Automated Net Worth:** Real-time balance tracking across multiple accounts with high-resolution activity logging.
*   **📲 Mobile First Experience:** Production-grade OTP login flow and "Name Persistence" for high-visibility user identity.

---

## 🛠️ Technical Architecture

### **The "Automated Ingestion" Engine**
The system is built on a "Push" architecture. We designed and prototyped an **Android SMS Bridge (Kotlin)** that acts as an edge-node parser. It intercepts financial alerts, localizes the parsing to ensure privacy, and pushes structured JSON to the central Node/Express server.

### **The "Persistence & Accuracy" Layer**
*   **Backend:** Node.js/Express with robust cascade-deletion for bank connectivity.
*   **Frontend:** React/TypeScript with a centralized `FinanceContext` state engine.
*   **Parsing:** Reusable regex-based SMS logic supporting 10+ major Indian banks.

---

## 🚦 Getting Started

### **Prerequisites**
- Node.js (v18+)

### **Installation**

1.  **Clone the Repo:**
    ```bash
    git clone https://github.com/SKCoder18/financial-architect.git
    cd financial-architect
    ```

2.  **Install Dependencies:**
    ```bash
    npm install
    ```

3.  **Run the App:**
    ```bash
    npm run dev
    ```

---

## 🔮 Roadmap

- [ ] **Android Bridge V2**: Production Room DB for offline queuing.
- [ ] **AI Wealth Advisor**: Using LLMs to provide spending habit summaries.
- [ ] **Plaid/Account Aggregator Integration**: Real-world API bank connectivity.

---

<div align="center">
  <p>Designed and Developed with ❤️ by <b>SKCoder18</b></p>
</div>
