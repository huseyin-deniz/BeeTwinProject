# BeeTwin — IoT & Digital Twin Beekeeping Management System

BeeTwin is a full-stack **Digital Twin & IoT management platform** for modern beekeeping operations. It combines real-time Arduino/hardware hive telemetry, interactive geospatial maps (Leaflet), 3D hive visualization (React Three Fiber / Three.js), and a Node.js + MongoDB backend with Socket.IO live streaming.

**Live Demo:** [https://beetwinproject.netlify.app/](https://beetwinproject.netlify.app/)

---

## Key Features

- **Digital Twin & 3D Hive Visualization:** Interactive 3D hive representation built with React Three Fiber (`@react-three/fiber`, `@react-three/drei`, `three`) synchronized with live sensor states.
- **Geospatial Apiary Mapping:** Multi-apiary location tracking and management via `react-leaflet` & `leaflet`.
- **Real-Time IoT Telemetry:** Live streaming of temperature, humidity, hive weight, and air quality data over SerialPort / Arduino coordinator (`pc_coordinator_text.py`) and Socket.IO.
- **Apiary, Colony & Harvest Management:** Hive inventory, queen bee & colony health tracking, honey production, harvest logs, and anomaly alerts.
- **Modern Dashboard UI:** React 19, Vite 6, Tailwind CSS 4, Chart.js analytics, and dark mode support.

---

## System Architecture

```mermaid
flowchart LR
    subgraph Hardware["Edge / Apiary Hardware"]
        A["Arduino Hive Sensors\n(Temp · Humidity · Weight · Air)"] --> B["Python Coordinator\n(pc_coordinator_text.py)"]
    end

    subgraph Backend["Backend API (Node.js / Express)"]
        B -->|Serial / HTTP| C["Express REST API\n& SerialPort Bridge"]
        C --> D[("MongoDB\n(Mongoose)")]
        C <--> E["Socket.IO\nReal-Time Stream"]
    end

    subgraph Frontend["Digital Twin Dashboard (React 19 + Vite)"]
        E --> F["3D Hive Digital Twin\n(React Three Fiber)"]
        E --> G["Geospatial Apiary Map\n(React-Leaflet)"]
        C --> H["Analytics & Harvest UI\n(Chart.js + Tailwind)"]
    end
```

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend (`beeTwinproject/`)** | React 19, Vite 6, Tailwind CSS 4, Three.js, React Three Fiber, React-Leaflet, Chart.js, Socket.IO Client |
| **Backend (`backend/`)** | Node.js, Express, MongoDB (Mongoose), Socket.IO, JWT Auth, SerialPort |
| **Hardware & Coordinator** | Arduino (see [ARDUINO_PIN_CONFIG.md](ARDUINO_PIN_CONFIG.md) & [RGB_LCD_PIN_CONFIG.md](RGB_LCD_PIN_CONFIG.md)), Python Coordinator ([pc_coordinator_text.py](pc_coordinator_text.py)) |

---

## Project Structure

```text
BeeTwinProject/
├── beeTwinproject/          # React 19 + Vite + Three.js + Leaflet frontend
│   ├── src/                 # Components, pages, charts, 3D scenes, styles
│   └── package.json
├── backend/                 # Express + MongoDB + Socket.IO + SerialPort API
│   ├── config/
│   ├── middleware/
│   ├── ml/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── .env.example
│   └── server.js
├── pc_coordinator_text.py   # Python serial coordinator for Arduino telemetry
├── ARDUINO_PIN_CONFIG.md    # Arduino wiring & pin mapping
└── RGB_LCD_PIN_CONFIG.md    # RGB LCD module wiring & configuration
```

---

## Getting Started

### Prerequisites
- **Node.js** `>= 18.0` and **npm**
- **MongoDB** (local or Atlas)
- **Python 3** *(optional, for hardware serial coordinator)*

### 1. Clone the repository
```bash
git clone https://github.com/huseyin-deniz/BeeTwinProject.git
cd BeeTwinProject
```

### 2. Configure & run the Backend
```bash
cd backend
cp .env.example .env
# Fill in your MongoDB URI, JWT secret, and Weather/Maps API keys in .env
npm install
npm run dev
```

### 3. Run the Frontend
```bash
cd ../beeTwinproject
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Author

- **Hüseyin Deniz** — [huseyindeniz.me](https://huseyindeniz.me/) · [GitHub (@huseyin-deniz)](https://github.com/huseyin-deniz) · `huseyinn.dnz@gmail.com`

## License

This project is licensed under the MIT License.
