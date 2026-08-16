# 🏏 CricMaster Pro — Cricket Score Management & Live Scoring OS

A modern, responsive, full-featured **Cricket Score Management Web Application** designed to manage cricket teams, players, tournaments, matches, ball-by-ball live scoring, overs, batting/bowling statistics, and match results.

![Cricket Scoring](https://img.shields.io/badge/Cricket-Scoring%20Engine-10b981?style=for-the-badge&logo=target)
![ICC / MCC Laws](https://img.shields.io/badge/ICC%20%2F%20MCC-Law%20Compliant-0f4a2f?style=for-the-badge)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6%2B-f59e0b?style=for-the-badge&logo=javascript)
![HTML5 / CSS3](https://img.shields.io/badge/HTML5%2FCSS3-Responsive-3b82f6?style=for-the-badge&logo=html5)

---

## 🌟 Key Features

### 1. ⚙️ Deterministic Cricket Scoring Engine (`js/cricket-engine.js`)
* **Accurate Legal Ball Accounting**: Overs are calculated internally as total legal deliveries (`18.4 ov` = 112 legal balls).
* **Automatic Strike Rotation**:
  * Swaps striker and non-striker on odd physical runs (1, 3, 5).
  * Automatically rotates strike at the end of each over (6 legal deliveries).
  * Manages strike on boundaries, extras, and wicket dismissals.
* **Extras & Non-Legal Balls**:
  * **Wides**: Adds +1 or more extra runs, keeps over active, charges bowler.
  * **No Balls**: Adds +1 extra run + bat runs, maintains over ball count, free hit trigger.
  * **Byes & Leg Byes**: Credited strictly to team extras without charging bowler or batsman.
* **10 Wicket Dismissal Types**:
  * Bowled, Caught (with fielder credit), LBW, Stumped, Run Out (striker or non-striker), Hit Wicket, Retired Hurt, Retired Out, and Obstructing the Field.
  * Prompts for incoming batsman from the playing XI roster.
* **Fall of Wickets & Partnerships Ledger**: Logs fall of wickets (`score/wicket`, dismissed batsman, exact over fraction) and batting partnerships.
* **Bowler Quota & Over Restrictions**: Enforces bowler over quota (`ceil(totalOvers / 5)`) and blocks consecutive overs by the same bowler.
* **Chronological History Replay**: Instant **Undo**, **Redo**, and **Historical Ball Editing** by reconstructing the match scorecard deterministically from ball 0.

### 2. ⚡ Live Scoring Arena & Touch-Ready Keypad
* **Broadcast Scoreboard**: Live runs, wickets, overs, CRR, RRR, Target, and real-time chase equation (*"Need 34 runs from 15 balls"*).
* **Live Batsmen & Bowler Cards**: Real-time runs, balls faced, 4s, 6s, strike rates (with active striker indicator `🏏 *`), bowler overs, maidens, runs, wickets, and economy.
* **Visual Over Tracker**: Color-coded delivery badges:
  * `0` (Dot) = Gray
  * `1, 2, 3` = Blue
  * `4` = Green
  * `6` = Purple
  * `W` = Crimson Red
  * `Wd` = Orange
  * `Nb` = Yellow
* **Scoring Controls**: Tactile buttons for `0`, `1`, `2`, `3`, `4`, `5`, `6`, `WICKET`, `WIDE`, `NO BALL`, `BYE`, `LEG BYE`, `Undo`, `Redo`, and `Edit Ball`.
* **Tabbed Scorecards**: Switch between Live Commentary, Full Scorecard, Active Partnerships, and Fall of Wickets.

### 3. 🪄 Multi-Step Match Creation Wizard
1. **Step 1**: Select Team A vs Team B (prevents selecting the same team).
2. **Step 2**: Match details (Format: T10, T20, T20I, ODI, Custom Overs, Venue, Date).
3. **Step 3**: Interactive 11-player Playing XI selection from each squad.
4. **Step 4**: Toss winner and decision (Bat/Bowl -> automatic batting team determination).
5. **Step 5**: Select opening striker, non-striker, and opening bowler.

### 4. 🛡️ Teams & 🏃 Players Management
* **Teams**: Configure team name, logo/avatar, coach, captain, vice-captain, wicketkeeper, and squad list.
* **Players**: Track career stats (Matches, Innings, Runs, Average, Strike Rate, 50s, 100s, Wickets, Economy, Catches, Run Outs).

### 5. 🏆 Tournament Management & Net Run Rate (NRR)
* Live Points Table with Played (P), Won (W), Lost (L), Tied (T), No Result (NR), Points (Pts), and exact Net Run Rate formula:
  $$\text{NRR} = \left(\frac{\text{Total Runs Scored}}{\text{Total Overs Faced}}\right) - \left(\frac{\text{Total Runs Conceded}}{\text{Total Overs Bowled}}\right)$$

### 6. 📄 PDF & CSV Exports + Real-Time Sync
* **PDF Scorecard**: Print-ready, high-definition match scorecard.
* **CSV Exports**: Export Match Scorecards, Player Stats, Team Stats, and Points Tables.
* **Multi-Tab Sync**: Synchronizes live matches in real-time across tabs using `BroadcastChannel` and `StorageEvent` listeners.

### 7. 🧪 Automated 16-Test Suite (`js/tests.js`)
Embedded test runner validating all cricket rules and calculations directly in the browser.

---

## 📁 Project Structure

```text
cricket-score-manager/
├── index.html              # Main Single-Page Application Shell
├── css/
│   └── style.css           # Responsive Cricket Design System
├── js/
│   ├── cricket-engine.js   # Deterministic Cricket Scoring Engine
│   ├── storage.js          # Persistence & Demo Seed Data
│   ├── export.js           # PDF & CSV Export Engine
│   ├── realtime.js         # Multi-Tab Live Sync
│   ├── tests.js            # Automated Test Suite (16 Rules)
│   └── app.js              # UI Application Controller
├── .gitignore
└── README.md
```

---

## 🚀 How to Run

1. Clone or download the repository:
   ```bash
   git clone https://github.com/Rathish-07062007/cricket-score-manager.git
   cd cricket-score-manager
   ```
2. Open `index.html` in any web browser:
   * **Chrome, Edge, Firefox, Safari** — No installation or external server required!

---

## 🧑‍💻 Author & License

* Developed for **Rathish** ([@Rathish-07062007](https://github.com/Rathish-07062007))
* Open-source under the MIT License.
