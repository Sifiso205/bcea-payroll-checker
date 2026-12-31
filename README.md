# BCEA Shift & Overtime Payroll Compliance Checker

A client-side HR and operations web tool designed for South African SMEs to calculate shift wages, validate overtime rules under the **Basic Conditions of Employment Act (BCEA)**, and export compliant payroll summaries.

## 🔗 Live Demo
**[Launch Live Application](https://github.io)**

## 📌 Business Problem
Small and medium businesses in retail, security, hospitality, and manufacturing frequently rely on manual spreadsheets to calculate hourly wages. Misapplying **1.5x overtime rates**, **2.0x Sunday/Public Holiday multipliers**, or exceeding the **10-hour weekly BCEA overtime cap** exposes companies to costly CCMA disputes and payroll errors.

## ✨ Key Features
* **Automated BCEA Rate Engine:** Dynamically splits standard hours, 1.5x weekday/Saturday overtime, and 2.0x Sunday/Public Holiday shifts.
* **Compliance Guardrails:** Automatically flags shifts exceeding statutory daily or weekly overtime limits.
* **Persistent Shift Log:** Uses browser `localStorage` so payroll managers never lose unsaved shift entries.
* **One-Click CSV Export:** Generates a clean payroll breakdown ready for Excel or accounting software import.

## 🛠️ Tech Stack
* **Frontend:** HTML5, CSS3 (Responsive Grid/Flexbox), Vanilla JavaScript (ES6+)
* **Storage & Export:** Web Storage API (`localStorage`), Blob CSV Generator
* **Hosting:** GitHub Pages

## 🚀 How to Run Locally
1. Clone the repository:
   ```bash
   git clone https://github.com
   ```
2. Open `index.html` in any modern web browser.
