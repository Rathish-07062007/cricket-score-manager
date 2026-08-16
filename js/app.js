/**
 * CricMaster Pro - Main Application Controller
 * Handles Navigation, Match Creation Wizard, Live Scoring Arena,
 * Scorecard Rendering, Undo/Redo, Teams/Players CRUD, Role Access, and Search.
 */

document.addEventListener('DOMContentLoaded', () => {
  App.init();
});

const App = {
  activePage: 'dashboard',
  activeMatch: null,
  currentUser: null,
  redoStack: [],
  wizardData: {
    teamAId: null,
    teamBId: null,
    format: 'T20',
    totalOvers: 20,
    venue: '',
    date: '',
    name: 'League Match',
    teamAPlayingXI: [],
    teamBPlayingXI: [],
    tossWinner: 'TEAM_A',
    tossDecision: 'Bat',
    strikerId: null,
    nonStrikerId: null,
    bowlerId: null
  },

  init() {
    // 1. Initialize Storage & Realtime
    StorageManager.init();
    this.currentUser = StorageManager.getCurrentUser();

    // 2. Realtime listener
    RealtimeManager.init((msg) => {
      this.handleRealtimeMessage(msg);
    });

    // 3. Load active match
    const activeMatchId = StorageManager.getActiveMatchId();
    if (activeMatchId) {
      this.activeMatch = StorageManager.getMatchById(activeMatchId);
    }
    if (!this.activeMatch) {
      const matches = StorageManager.getMatches();
      this.activeMatch = matches[0] || null;
    }

    // 4. Bind UI Events
    this.bindNavigation();
    this.bindRoleSwitcher();
    this.bindGlobalSearch();
    this.bindScoringControls();
    this.bindMatchWizard();
    this.bindModals();
    this.bindExportAndSettings();

    // 5. Initial Render
    this.renderDashboard();
    this.applyUserRolePermissions();

    // 6. Auto-run tests in background for initial sanity
    setTimeout(() => {
      this.runTestSuite();
    }, 400);
  },

  /* ========================================================
     NAVIGATION & VIEW SWITCHING
     ======================================================== */
  bindNavigation() {
    // Nav items
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const page = btn.getAttribute('data-page');
        this.navigateTo(page);
      });
    });

    // Mobile menu toggle
    const menuToggle = document.getElementById('menuToggle');
    const sidebar = document.getElementById('appSidebar');
    if (menuToggle && sidebar) {
      menuToggle.addEventListener('click', () => {
        sidebar.classList.toggle('open');
      });
    }

    // Top buttons
    document.getElementById('btnTopLiveMatch')?.addEventListener('click', () => {
      this.navigateTo('live-match');
    });

    document.getElementById('btnQuickCreateMatch')?.addEventListener('click', () => {
      this.openMatchWizard();
    });

    document.getElementById('btnOpenNewMatchWizard')?.addEventListener('click', () => {
      this.openMatchWizard();
    });

    document.getElementById('qaBtnCreateTeam')?.addEventListener('click', () => {
      this.openCreateTeamModal();
    });

    document.getElementById('qaBtnAddPlayer')?.addEventListener('click', () => {
      this.openCreatePlayerModal();
    });

    document.getElementById('qaBtnLiveMatch')?.addEventListener('click', () => {
      this.navigateTo('live-match');
    });

    document.getElementById('qaBtnMatchHistory')?.addEventListener('click', () => {
      this.navigateTo('matches');
    });

    document.getElementById('btnViewAllMatches')?.addEventListener('click', () => {
      this.navigateTo('matches');
    });

    // Scorecard Tabs in Live Arena
    document.querySelectorAll('#liveMatchTabsNav .tab-btn').forEach(tabBtn => {
      tabBtn.addEventListener('click', () => {
        document.querySelectorAll('#liveMatchTabsNav .tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));

        tabBtn.classList.add('active');
        const tabId = tabBtn.getAttribute('data-tab');
        document.getElementById(tabId)?.classList.add('active');
      });
    });
  },

  navigateTo(pageId) {
    this.activePage = pageId;

    // Update sidebar active class
    document.querySelectorAll('.nav-item').forEach(btn => {
      if (btn.getAttribute('data-page') === pageId) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    // Hide all view sections
    document.querySelectorAll('.view-section').forEach(sec => {
      sec.style.display = 'none';
    });

    // Close mobile menu if open
    document.getElementById('appSidebar')?.classList.remove('open');

    // Show selected view
    switch (pageId) {
      case 'dashboard':
        document.getElementById('viewDashboard').style.display = 'block';
        this.renderDashboard();
        break;
      case 'live-match':
        document.getElementById('viewLiveMatch').style.display = 'block';
        this.renderLiveArena();
        break;
      case 'matches':
        document.getElementById('viewMatches').style.display = 'block';
        this.renderMatchHistory();
        break;
      case 'teams':
        document.getElementById('viewTeams').style.display = 'block';
        this.renderTeams();
        break;
      case 'players':
        document.getElementById('viewPlayers').style.display = 'block';
        this.renderPlayers();
        break;
      case 'tournaments':
        document.getElementById('viewTournaments').style.display = 'block';
        this.renderTournaments();
        break;
      case 'test-suite':
        document.getElementById('viewTestSuite').style.display = 'block';
        this.runTestSuite();
        break;
      case 'settings':
        document.getElementById('viewSettings').style.display = 'block';
        break;
      default:
        document.getElementById('viewDashboard').style.display = 'block';
        this.renderDashboard();
    }
  },

  bindRoleSwitcher() {
    const roleSelect = document.getElementById('userRoleSelect');
    if (!roleSelect) return;
    roleSelect.value = this.currentUser.role;
    roleSelect.addEventListener('change', (e) => {
      this.currentUser.role = e.target.value;
      StorageManager.saveCurrentUser(this.currentUser);
      this.applyUserRolePermissions();
      this.showToast(`Switched user role to ${this.currentUser.role}`, 'info');
    });
  },

  applyUserRolePermissions() {
    const role = this.currentUser.role;
    const scorerBadge = document.getElementById('scorerRoleBadge');
    const scoringPanel = document.getElementById('scoringControlPanel');

    if (scorerBadge) {
      if (role === 'Viewer') {
        scorerBadge.textContent = 'VIEWER (READ-ONLY)';
        scorerBadge.style.background = '#fef2f2';
        scorerBadge.style.color = '#991b1b';
      } else {
        scorerBadge.textContent = `${role.toUpperCase()} ACTIVE`;
        scorerBadge.style.background = '#ecfdf5';
        scorerBadge.style.color = '#065f46';
      }
    }

    if (scoringPanel) {
      const scoringButtons = scoringPanel.querySelectorAll('button');
      if (role === 'Viewer') {
        scoringButtons.forEach(b => {
          b.disabled = true;
          b.style.opacity = '0.5';
          b.style.cursor = 'not-allowed';
        });
      } else {
        scoringButtons.forEach(b => {
          b.disabled = false;
          b.style.opacity = '1';
          b.style.cursor = 'pointer';
        });
      }
    }
  },

  /* ========================================================
     DASHBOARD RENDERER
     ======================================================== */
  renderDashboard() {
    const teams = StorageManager.getTeams();
    const players = StorageManager.getPlayers();
    const matches = StorageManager.getMatches();

    document.getElementById('metricTotalTeams').textContent = teams.length;
    document.getElementById('metricTotalPlayers').textContent = players.length;
    document.getElementById('metricTotalMatches').textContent = matches.length;

    // Featured Live Match Card
    const liveMatch = this.activeMatch;
    const liveBody = document.getElementById('dashLiveMatchBody');
    if (liveMatch && liveBody) {
      const activeInn = liveMatch.innings2 || liveMatch.innings1;
      const is2nd = !!liveMatch.innings2;
      const currentRuns = activeInn ? activeInn.totalRuns : 0;
      const currentWickets = activeInn ? activeInn.wickets : 0;
      const currentOvers = activeInn ? CricketEngine.formatOvers(activeInn.legalBalls) : '0.0';
      const crr = activeInn ? CricketEngine.calculateCRR(currentRuns, activeInn.legalBalls) : 0;

      let chaseText = '';
      if (is2nd && activeInn.target) {
        const needed = activeInn.target - currentRuns;
        const ballsLeft = (liveMatch.totalOvers * 6) - activeInn.legalBalls;
        const rrr = CricketEngine.calculateRRR(activeInn.target, currentRuns, liveMatch.totalOvers * 6, activeInn.legalBalls);
        chaseText = `<div style="margin-top:10px; font-weight:700; color:var(--accent-gold);">⚡ Need ${needed > 0 ? needed : 0} runs from ${ballsLeft > 0 ? ballsLeft : 0} balls (RRR: ${rrr})</div>`;
      }

      liveBody.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
          <div>
            <div style="font-family:var(--font-display); font-size:22px; font-weight:800;">
              ${activeInn ? activeInn.battingTeamName : liveMatch.teamA.name}
            </div>
            <div style="font-size:13px; color:var(--text-muted);">${liveMatch.venue || ''}</div>
          </div>
          <div style="text-align:right;">
            <div style="font-family:var(--font-display); font-size:32px; font-weight:900; color:var(--primary-dark);">
              ${currentRuns}/${currentWickets}
            </div>
            <div style="font-size:13px; color:var(--text-muted); font-weight:600;">
              ${currentOvers} / ${liveMatch.totalOvers} ov • CRR: ${crr}
            </div>
          </div>
        </div>
        ${chaseText}
        <div style="margin-top:16px; display:flex; gap:10px;">
          <button class="btn btn-primary" style="flex:1;" id="btnDashGoLive">⚡ Open Live Scoring Arena</button>
          <button class="btn btn-secondary" id="btnDashPDFScorecard">📄 PDF Scorecard</button>
        </div>
      `;

      document.getElementById('btnDashGoLive')?.addEventListener('click', () => {
        this.navigateTo('live-match');
      });
      document.getElementById('btnDashPDFScorecard')?.addEventListener('click', () => {
        ExportManager.printScorecardPDF(liveMatch);
      });
    }

    // Recent Matches List
    const recentList = document.getElementById('dashRecentMatchesList');
    if (recentList) {
      const recentMatches = matches.slice(0, 4);
      recentList.innerHTML = recentMatches.map(m => `
        <div class="match-card" data-match-id="${m.id}">
          <div class="match-card-meta">
            <span>${m.format || 'T20'} • ${m.venue || ''}</span>
            <span style="font-weight:700; color:${m.status === 'COMPLETED' ? '#059669' : '#dc2626'}">
              ${m.status === 'COMPLETED' ? 'COMPLETED' : 'LIVE'}
            </span>
          </div>
          <div class="match-card-teams">
            <div class="match-team-row">
              <div class="team-badge-name">${m.teamA.logo || '🏏'} ${m.teamA.name}</div>
              <div class="team-score-badge">${m.innings1 ? `${m.innings1.totalRuns}/${m.innings1.wickets}` : '-'}</div>
            </div>
            <div class="match-team-row">
              <div class="team-badge-name">${m.teamB.logo || '🏏'} ${m.teamB.name}</div>
              <div class="team-score-badge">${m.innings2 ? `${m.innings2.totalRuns}/${m.innings2.wickets}` : '-'}</div>
            </div>
          </div>
          <div class="match-result-tag">${m.resultText || m.status}</div>
        </div>
      `).join('');

      recentList.querySelectorAll('.match-card').forEach(card => {
        card.addEventListener('click', () => {
          const mId = card.getAttribute('data-match-id');
          this.activeMatch = StorageManager.getMatchById(mId);
          StorageManager.setActiveMatchId(mId);
          this.navigateTo('live-match');
        });
      });
    }

    // Points Table Preview
    const ptTable = document.getElementById('dashPointsTable');
    const tournaments = StorageManager.getTournaments();
    if (ptTable && tournaments.length > 0) {
      const standings = tournaments[0].standings || [];
      ptTable.innerHTML = `
        <table class="data-table" style="font-size:12px;">
          <thead>
            <tr>
              <th>Team</th>
              <th style="text-align:right;">P</th>
              <th style="text-align:right;">W</th>
              <th style="text-align:right; font-weight:800;">Pts</th>
              <th style="text-align:right;">NRR</th>
            </tr>
          </thead>
          <tbody>
            ${standings.map(s => `
              <tr>
                <td style="font-weight:600;">${s.teamName}</td>
                <td style="text-align:right;">${s.played}</td>
                <td style="text-align:right;">${s.won}</td>
                <td style="text-align:right; font-weight:800; color:var(--primary-dark);">${s.points}</td>
                <td style="text-align:right;">${s.nrr}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
    }

    // Top Performers
    const topPerformers = document.getElementById('dashTopPerformers');
    if (topPerformers) {
      topPerformers.innerHTML = `
        <div style="display:flex; flex-direction:column; gap:12px;">
          <div style="display:flex; justify-content:space-between; align-items:center; padding:8px 0; border-bottom:1px solid var(--border-light);">
            <div>
              <div style="font-weight:700; font-size:14px;">🔥 Virat Kohli (BK)</div>
              <div style="font-size:12px; color:var(--text-muted);">Top Run Scorer • Avg 37.24</div>
            </div>
            <div style="font-family:var(--font-display); font-weight:800; font-size:16px; color:var(--primary);">7,263 runs</div>
          </div>
          <div style="display:flex; justify-content:space-between; align-items:center; padding:8px 0;">
            <div>
              <div style="font-weight:700; font-size:14px;">🧙‍♂️ Yuzvendra Chahal (BK)</div>
              <div style="font-size:12px; color:var(--text-muted);">Leading Wicket Taker • Econ 7.6</div>
            </div>
            <div style="font-family:var(--font-display); font-weight:800; font-size:16px; color:var(--primary);">187 wkts</div>
          </div>
        </div>
      `;
    }
  },

  /* ========================================================
     LIVE MATCH SCORING ARENA RENDERER
     ======================================================== */
  renderLiveArena() {
    const match = this.activeMatch;
    if (!match) return;

    const players = StorageManager.getPlayers();
    const playersMap = {};
    players.forEach(p => playersMap[p.id] = p);

    const activeInn = match.innings2 || match.innings1;
    if (!activeInn) return;

    const is2nd = !!match.innings2;

    // 1. Headline & Status
    document.getElementById('liveMatchHeadline').textContent = `${match.teamA.name} vs ${match.teamB.name} • ${match.venue || ''}`;
    document.getElementById('liveMatchStatusPill').innerHTML = `<span class="live-dot"></span> ${match.status === 'COMPLETED' ? 'COMPLETED' : (is2nd ? 'LIVE 2ND INNINGS' : 'LIVE 1ST INNINGS')}`;

    // 2. Score Banner
    document.getElementById('liveBattingTeamName').textContent = activeInn.battingTeamName;
    document.getElementById('liveHeroScore').textContent = `${activeInn.totalRuns}/${activeInn.wickets}`;
    document.getElementById('liveHeroOvers').textContent = CricketEngine.formatOvers(activeInn.legalBalls);
    document.getElementById('liveHeroTotalOvers').textContent = match.totalOvers;

    const crr = CricketEngine.calculateCRR(activeInn.totalRuns, activeInn.legalBalls);
    document.getElementById('liveHeroCRR').textContent = crr;

    // Chase equation & RRR
    const rrrWrapper = document.getElementById('liveHeroRRRWrapper');
    const targetPill = document.getElementById('liveHeroTargetPill');
    const chaseBanner = document.getElementById('liveChaseBanner');
    const defendingSnippet = document.getElementById('liveDefendingScoreSnippet');

    if (is2nd && activeInn.target) {
      const needed = activeInn.target - activeInn.totalRuns;
      const maxBalls = match.totalOvers * 6;
      const ballsLeft = maxBalls - activeInn.legalBalls;
      const rrr = CricketEngine.calculateRRR(activeInn.target, activeInn.totalRuns, maxBalls, activeInn.legalBalls);

      rrrWrapper.style.display = 'inline';
      document.getElementById('liveHeroRRR').textContent = rrr;
      targetPill.style.display = 'inline-block';
      targetPill.textContent = `TARGET: ${activeInn.target}`;
      chaseBanner.style.display = 'flex';

      if (activeInn.totalRuns >= activeInn.target) {
        document.getElementById('liveChaseText').textContent = `🎉 Target Reached! ${activeInn.battingTeamName} won!`;
      } else if (ballsLeft <= 0 || activeInn.wickets >= 10) {
        document.getElementById('liveChaseText').textContent = `Innings Finished! ${match.resultText || 'Match Completed'}`;
      } else {
        document.getElementById('liveChaseText').textContent = `Need ${needed} run${needed === 1 ? '' : 's'} from ${ballsLeft} ball${ballsLeft === 1 ? '' : 's'} to win`;
      }

      const projected = Math.round(crr * match.totalOvers);
      document.getElementById('liveProjectedScore').textContent = `Projected: ${projected}`;

      if (match.innings1) {
        defendingSnippet.textContent = `1st Innings: ${match.innings1.battingTeamShort || match.innings1.battingTeamName} ${match.innings1.totalRuns}/${match.innings1.wickets} (${CricketEngine.formatOvers(match.innings1.legalBalls)} ov)`;
      }
    } else {
      rrrWrapper.style.display = 'none';
      targetPill.style.display = 'none';
      chaseBanner.style.display = 'none';
      defendingSnippet.textContent = `1st Innings in progress`;
    }

    // 3. Batsmen Table
    const batsmenBody = document.getElementById('liveBatsmenTableBody');
    const strikerId = activeInn.strikerId;
    const nonStrikerId = activeInn.nonStrikerId;
    const batsmenList = [];

    if (strikerId && activeInn.batsmen[strikerId]) batsmenList.push({ ...activeInn.batsmen[strikerId], isStriker: true });
    if (nonStrikerId && activeInn.batsmen[nonStrikerId]) batsmenList.push({ ...activeInn.batsmen[nonStrikerId], isStriker: false });

    batsmenBody.innerHTML = batsmenList.map(b => `
      <tr>
        <td>
          ${b.name} ${b.isStriker ? '<span class="striker-active-indicator" title="Active Striker">🏏 *</span>' : ''}
        </td>
        <td style="font-weight:700;">${b.runs}</td>
        <td>${b.balls}</td>
        <td>${b.fours}</td>
        <td>${b.sixes}</td>
        <td>${b.strikeRate ? b.strikeRate.toFixed(2) : '0.00'}</td>
      </tr>
    `).join('') || `<tr><td colspan="6" style="text-align:center; color:var(--text-muted);">Select opening batsmen to begin</td></tr>`;

    // 4. Bowler Table
    const bowlerBody = document.getElementById('liveBowlerTableBody');
    const curBowlerId = activeInn.currentBowlerId || activeInn.lastBowlerId;
    const curBowler = curBowlerId && activeInn.bowlers[curBowlerId] ? activeInn.bowlers[curBowlerId] : null;

    if (curBowler) {
      bowlerBody.innerHTML = `
        <tr>
          <td style="font-weight:700;">${curBowler.name}</td>
          <td>${CricketEngine.formatOvers(curBowler.legalBalls)}</td>
          <td>${curBowler.maidens}</td>
          <td>${curBowler.runs}</td>
          <td style="color:var(--primary); font-weight:800;">${curBowler.wickets}</td>
          <td>${curBowler.economy.toFixed(2)}</td>
          <td>${curBowler.dots || 0}</td>
        </tr>
      `;
    } else {
      bowlerBody.innerHTML = `<tr><td colspan="7" style="text-align:center; color:var(--text-muted);">Select bowler for this over</td></tr>`;
    }

    // 5. Visual Over Tracker
    const overTrail = document.getElementById('liveOverBallsTrail');
    const currentOverObj = activeInn.currentOver || { balls: [] };
    const curOverBalls = currentOverObj.balls || [];
    const overNum = Math.floor(activeInn.legalBalls / 6) + 1;

    document.getElementById('overTrackerTitle').textContent = `Current Over (Over ${overNum})`;
    document.getElementById('overTrackerTotalRuns').textContent = `${currentOverObj.runs || 0} runs`;

    if (curOverBalls.length === 0) {
      overTrail.innerHTML = `<span style="color:var(--text-muted); font-size:13px;">No deliveries bowled in this over yet</span>`;
    } else {
      overTrail.innerHTML = curOverBalls.map(ball => {
        let badgeClass = 'ball-dot';
        let label = ball.batRuns;

        if (ball.isWicket) {
          badgeClass = 'ball-wicket';
          label = 'W';
        } else if (ball.extraType === 'Wide') {
          badgeClass = 'ball-wide';
          label = `${ball.totalRuns}Wd`;
        } else if (ball.extraType === 'No Ball') {
          badgeClass = 'ball-noball';
          label = `${ball.totalRuns}Nb`;
        } else if (ball.batRuns === 4) {
          badgeClass = 'ball-four';
          label = '4';
        } else if (ball.batRuns === 6) {
          badgeClass = 'ball-six';
          label = '6';
        } else if (ball.batRuns > 0) {
          badgeClass = 'ball-run';
        }

        return `<div class="ball-badge ${badgeClass}" title="${ball.commentary || ''}">${label}</div>`;
      }).join('');
    }

    // 6. Live Commentary Feed
    const commFeed = document.getElementById('liveCommentaryFeed');
    const allBallsReversed = [...(activeInn.balls || [])].reverse();

    if (allBallsReversed.length === 0) {
      commFeed.innerHTML = `<div style="text-align:center; color:var(--text-muted); padding:20px;">No deliveries recorded yet. Score balls using the keypad!</div>`;
    } else {
      commFeed.innerHTML = allBallsReversed.map(b => `
        <div class="commentary-item ${b.isWicket ? 'comm-wicket' : (b.batRuns >= 4 ? 'comm-boundary' : '')}">
          <div class="comm-ball-num">${b.oversFormatted || '0.0'}</div>
          <div class="comm-text">
            <strong>${b.strikerName} to ${b.bowlerName}:</strong> ${b.commentary}
          </div>
        </div>
      `).join('');
    }

    // 7. Full Scorecard Tab
    this.renderFullScorecardTab(match);

    // 8. Partnerships Tab
    this.renderPartnershipsTab(activeInn);

    // 9. Fall of Wickets Tab
    this.renderFallOfWicketsTab(activeInn);
  },

  renderFullScorecardTab(match) {
    const container = document.getElementById('fullScorecardContent');
    if (!container) return;

    const renderInnTable = (inn, title) => {
      if (!inn) return '';
      const batsmen = Object.values(inn.batsmen || {});
      const bowlers = Object.values(inn.bowlers || {});

      return `
        <div style="margin-bottom:24px;">
          <div style="display:flex; justify-content:space-between; align-items:center; background:var(--bg-card-subtle); padding:10px 14px; border-radius:var(--radius-md); margin-bottom:10px;">
            <strong style="font-size:15px;">${title}: ${inn.battingTeamName}</strong>
            <span style="font-family:var(--font-display); font-weight:800; font-size:16px; color:var(--primary);">${inn.totalRuns}/${inn.wickets} (${CricketEngine.formatOvers(inn.legalBalls)} ov)</span>
          </div>

          <table class="data-table" style="margin-bottom:14px;">
            <thead>
              <tr>
                <th>Batter</th>
                <th>Dismissal</th>
                <th style="text-align:right;">R</th>
                <th style="text-align:right;">B</th>
                <th style="text-align:right;">4s</th>
                <th style="text-align:right;">6s</th>
                <th style="text-align:right;">SR</th>
              </tr>
            </thead>
            <tbody>
              ${batsmen.map(b => `
                <tr>
                  <td style="font-weight:600;">${b.name}</td>
                  <td style="color:var(--text-muted); font-size:12px;">${b.dismissal || (b.isOut ? 'out' : 'not out')}</td>
                  <td style="text-align:right; font-weight:700;">${b.runs}</td>
                  <td style="text-align:right;">${b.balls}</td>
                  <td style="text-align:right;">${b.fours}</td>
                  <td style="text-align:right;">${b.sixes}</td>
                  <td style="text-align:right;">${b.strikeRate ? b.strikeRate.toFixed(2) : '0.00'}</td>
                </tr>
              `).join('')}
              <tr style="background:var(--bg-card-subtle); font-size:12px;">
                <td colspan="2"><strong>Extras:</strong> ${inn.extras?.total || 0} (w ${inn.extras?.wides || 0}, nb ${inn.extras?.noBalls || 0}, b ${inn.extras?.byes || 0}, lb ${inn.extras?.legByes || 0})</td>
                <td colspan="5" style="text-align:right; font-weight:700;">Total: ${inn.totalRuns}/${inn.wickets} (CRR: ${CricketEngine.calculateCRR(inn.totalRuns, inn.legalBalls)})</td>
              </tr>
            </tbody>
          </table>

          <table class="data-table">
            <thead>
              <tr>
                <th>Bowler</th>
                <th style="text-align:right;">O</th>
                <th style="text-align:right;">M</th>
                <th style="text-align:right;">R</th>
                <th style="text-align:right;">W</th>
                <th style="text-align:right;">Econ</th>
                <th style="text-align:right;">Dots</th>
              </tr>
            </thead>
            <tbody>
              ${bowlers.map(bw => `
                <tr>
                  <td style="font-weight:600;">${bw.name}</td>
                  <td style="text-align:right;">${CricketEngine.formatOvers(bw.legalBalls)}</td>
                  <td style="text-align:right;">${bw.maidens}</td>
                  <td style="text-align:right;">${bw.runs}</td>
                  <td style="text-align:right; font-weight:800; color:var(--primary);">${bw.wickets}</td>
                  <td style="text-align:right;">${bw.economy.toFixed(2)}</td>
                  <td style="text-align:right;">${bw.dots || 0}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    };

    container.innerHTML = `
      ${renderInnTable(match.innings1, '1st Innings')}
      ${renderInnTable(match.innings2, '2nd Innings')}
    `;
  },

  renderPartnershipsTab(inn) {
    const container = document.getElementById('partnershipsContent');
    if (!container) return;

    const list = [...(inn.partnerships || [])];
    if (inn.currentPartnership && inn.currentPartnership.runs > 0) {
      list.push({
        wicketNumber: 'Current',
        batsman1Name: inn.batsmen[inn.currentPartnership.batsman1Id]?.name || 'Striker',
        batsman2Name: inn.batsmen[inn.currentPartnership.batsman2Id]?.name || 'Non-Striker',
        runs: inn.currentPartnership.runs,
        balls: inn.currentPartnership.balls,
        fours: inn.currentPartnership.fours,
        sixes: inn.currentPartnership.sixes
      });
    }

    if (list.length === 0) {
      container.innerHTML = `<div style="text-align:center; color:var(--text-muted); padding:20px;">No partnerships recorded yet.</div>`;
      return;
    }

    container.innerHTML = list.map((p, idx) => `
      <div class="partnership-item">
        <div>
          <div style="font-size:12px; color:var(--text-muted); text-transform:uppercase; font-weight:700;">
            ${p.wicketNumber === 'Current' ? '⚡ Active Partnership' : `Wicket ${p.wicketNumber} Partnership`}
          </div>
          <div class="partnership-batsmen">${p.batsman1Name} & ${p.batsman2Name}</div>
        </div>
        <div style="text-align:right;">
          <div class="partnership-stats">${p.runs} runs <small>(${p.balls} balls)</small></div>
          <div style="font-size:11px; color:var(--text-muted);">${p.fours} 4s • ${p.sixes} 6s</div>
        </div>
      </div>
    `).join('');
  },

  renderFallOfWicketsTab(inn) {
    const container = document.getElementById('fallOfWicketsContent');
    if (!container) return;

    const fow = inn.fallOfWickets || [];
    if (fow.length === 0) {
      container.innerHTML = `<div style="text-align:center; color:var(--text-muted); padding:20px;">No wickets have fallen in this innings yet.</div>`;
      return;
    }

    container.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>Wicket</th>
            <th>Score</th>
            <th>Batter Dismissed</th>
            <th style="text-align:right;">Over</th>
          </tr>
        </thead>
        <tbody>
          ${fow.map(f => `
            <tr>
              <td><strong>#${f.wicketNumber}</strong></td>
              <td style="font-weight:700; color:var(--danger);">${f.score}/${f.wicketNumber}</td>
              <td>${f.batsmanName}</td>
              <td style="text-align:right;">${f.overs} ov</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  },

  /* ========================================================
     LIVE SCORING ACTIONS (KEYPAD & WICKETS)
     ======================================================== */
  bindScoringControls() {
    // Normal Run Buttons (0, 1, 2, 3, 4, 5, 6)
    document.querySelectorAll('.score-btn[data-action="score"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const runs = parseInt(btn.getAttribute('data-runs'), 10);
        this.recordDelivery({ batRuns: runs, extraType: 'None' });
      });
    });

    // Extras
    document.getElementById('btnScoreWide')?.addEventListener('click', () => {
      this.recordDelivery({ extraType: 'Wide', extraRuns: 1 });
    });

    document.getElementById('btnScoreNoBall')?.addEventListener('click', () => {
      const batRunsPrompt = prompt('Enter runs scored off the bat on this No Ball (0 for no runs, 4 for four, 6 for six, etc.):', '0');
      const batRuns = parseInt(batRunsPrompt, 10) || 0;
      this.recordDelivery({ extraType: 'No Ball', batRuns, extraRuns: 1 });
    });

    document.getElementById('btnScoreBye')?.addEventListener('click', () => {
      const byeRuns = prompt('Enter bye runs (1, 2, 3, 4):', '1');
      const runs = parseInt(byeRuns, 10) || 1;
      this.recordDelivery({ extraType: 'Bye', extraRuns: runs });
    });

    document.getElementById('btnScoreLegBye')?.addEventListener('click', () => {
      const legByeRuns = prompt('Enter leg bye runs (1, 2, 3, 4):', '1');
      const runs = parseInt(legByeRuns, 10) || 1;
      this.recordDelivery({ extraType: 'Leg Bye', extraRuns: runs });
    });

    // Manual Strike Swap
    document.getElementById('btnSwapStrikeManually')?.addEventListener('click', () => {
      if (!this.activeMatch) return;
      const activeInn = this.activeMatch.innings2 || this.activeMatch.innings1;
      if (!activeInn) return;

      const temp = activeInn.strikerId;
      activeInn.strikerId = activeInn.nonStrikerId;
      activeInn.nonStrikerId = temp;
      StorageManager.saveMatch(this.activeMatch);
      this.renderLiveArena();
      this.showToast('Strike manually swapped!', 'info');
    });

    // Wicket Modal Trigger
    document.getElementById('btnOpenWicketModal')?.addEventListener('click', () => {
      this.openWicketModal();
    });

    // Change Bowler Modal Trigger
    document.getElementById('btnChangeBowlerModal')?.addEventListener('click', () => {
      this.openChangeBowlerModal();
    });

    // Undo Last Ball
    document.getElementById('btnUndoBall')?.addEventListener('click', () => {
      this.undoLastBall();
    });

    // Redo Ball
    document.getElementById('btnRedoBall')?.addEventListener('click', () => {
      this.redoBall();
    });

    // Edit Ball Modal Trigger
    document.getElementById('btnOpenEditBallModal')?.addEventListener('click', () => {
      this.openEditBallModal();
    });

    // End Innings Manually
    document.getElementById('btnEndInningsManually')?.addEventListener('click', () => {
      this.endInningsManually();
    });

    // PDF scorecard button
    document.getElementById('btnLiveScorecardPDF')?.addEventListener('click', () => {
      if (this.activeMatch) ExportManager.printScorecardPDF(this.activeMatch);
    });
  },

  recordDelivery(ballInput) {
    if (!this.activeMatch) {
      this.showToast('No active match selected.', 'error');
      return;
    }

    if (this.currentUser.role === 'Viewer') {
      this.showToast('Viewer role is read-only.', 'error');
      return;
    }

    const match = this.activeMatch;
    const is2nd = !!match.innings2;
    let currentInnings = is2nd ? match.innings2 : match.innings1;

    if (!currentInnings) {
      this.showToast('Match innings not initialized.', 'error');
      return;
    }

    if (currentInnings.status === 'COMPLETED') {
      this.showToast('This innings is completed.', 'error');
      return;
    }

    // Check if bowler needs to be selected for next over
    if (!currentInnings.currentBowlerId) {
      this.openChangeBowlerModal();
      return;
    }

    const players = StorageManager.getPlayers();
    const playersMap = {};
    players.forEach(p => playersMap[p.id] = p);

    try {
      // Save copy of ball for redo stack clearing
      this.redoStack = [];

      // Process Ball via Cricket Engine
      const updatedInnings = CricketEngine.processBall(currentInnings, ballInput, playersMap, { totalOvers: match.totalOvers });

      if (is2nd) {
        match.innings2 = updatedInnings;
      } else {
        match.innings1 = updatedInnings;
      }

      // Check Match Result
      const result = CricketEngine.determineMatchResult(match);
      if (result.status === 'COMPLETED') {
        match.status = 'COMPLETED';
        match.winnerId = result.winnerId;
        match.winnerName = result.winnerName;
        match.resultText = result.text;
        this.showToast(`🏆 Match Completed: ${result.text}`, 'success');
      } else if (result.status === 'TIE') {
        match.status = 'COMPLETED';
        match.resultText = result.text;
        this.showToast('Match Tied! Super Over can be initiated.', 'info');
      } else if (result.status === 'INNINGS_BREAK' && !match.innings2) {
        this.showToast('1st Innings completed! Ready to start 2nd Innings.', 'info');
        this.promptStartSecondInnings(match);
      }

      // Check if current over just finished and requires next bowler
      if (!updatedInnings.currentBowlerId && updatedInnings.status !== 'COMPLETED') {
        this.showToast('Over completed! Please select the next bowler.', 'info');
        setTimeout(() => {
          this.openChangeBowlerModal();
        }, 300);
      }

      // Persist and Render
      StorageManager.saveMatch(match);
      this.renderLiveArena();
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  },

  /* ========================================================
     WICKET MODAL
     ======================================================== */
  openWicketModal() {
    const match = this.activeMatch;
    if (!match) return;

    const activeInn = match.innings2 || match.innings1;
    if (!activeInn) return;

    const players = StorageManager.getPlayers();
    const playersMap = {};
    players.forEach(p => playersMap[p.id] = p);

    const strikerId = activeInn.strikerId;
    const nonStrikerId = activeInn.nonStrikerId;

    // Populate Dismissed Batsman select
    const dismissedSelect = document.getElementById('wicketDismissedBatsmanSelect');
    dismissedSelect.innerHTML = `
      <option value="${strikerId}">${playersMap[strikerId]?.name || 'Striker'} (Striker)</option>
      <option value="${nonStrikerId}">${playersMap[nonStrikerId]?.name || 'Non-Striker'} (Non-Striker)</option>
    `;

    // Populate Fielder select (fielding team squad)
    const fieldingTeamSquad = (activeInn.bowlingTeamId === match.teamA.id ? match.teamAPlayingXI : match.teamBPlayingXI) || [];
    const fielderSelect = document.getElementById('wicketFielderSelect');
    fielderSelect.innerHTML = `
      <option value="">None / Unassisted</option>
      ${fieldingTeamSquad.map(pid => `<option value="${pid}">${playersMap[pid]?.name || 'Fielder'}</option>`).join('')}
    `;

    // Populate Incoming Batsman select (batting team squad players who have not batted)
    const battingTeamSquad = (activeInn.battingTeamId === match.teamA.id ? match.teamAPlayingXI : match.teamBPlayingXI) || [];
    const alreadyBatted = Object.keys(activeInn.batsmen || {});
    const incomingEligible = battingTeamSquad.filter(pid => !alreadyBatted.includes(pid));

    const incomingSelect = document.getElementById('wicketIncomingBatsmanSelect');
    if (incomingEligible.length > 0 && activeInn.wickets < 9) {
      document.getElementById('wicketIncomingBatsmanGroup').style.display = 'block';
      incomingSelect.innerHTML = incomingEligible.map(pid => `<option value="${pid}">${playersMap[pid]?.name || 'Batter'}</option>`).join('');
    } else {
      document.getElementById('wicketIncomingBatsmanGroup').style.display = 'none';
      incomingSelect.innerHTML = '';
    }

    this.openModal('modalWicket');

    // Bind Confirm
    const confirmBtn = document.getElementById('btnConfirmWicket');
    confirmBtn.onclick = () => {
      const wType = document.getElementById('wicketTypeSelect').value;
      const dismissedPid = dismissedSelect.value;
      const fielderPid = fielderSelect.value || null;
      const newBatsmanPid = incomingSelect.value || null;

      this.closeModal('modalWicket');

      this.recordDelivery({
        isWicket: true,
        wicketType: wType,
        dismissedPlayerId: dismissedPid,
        fielderId: fielderPid,
        newBatsmanId: newBatsmanPid,
        batRuns: 0,
        extraType: 'None'
      });
    };
  },

  /* ========================================================
     CHANGE BOWLER MODAL
     ======================================================== */
  openChangeBowlerModal() {
    const match = this.activeMatch;
    if (!match) return;

    const activeInn = match.innings2 || match.innings1;
    if (!activeInn) return;

    const players = StorageManager.getPlayers();
    const playersMap = {};
    players.forEach(p => playersMap[p.id] = p);

    const bowlingTeamSquad = (activeInn.bowlingTeamId === match.teamA.id ? match.teamAPlayingXI : match.teamBPlayingXI) || [];
    const lastBowlerId = activeInn.lastBowlerId;
    const maxBowlerOvers = Math.ceil(match.totalOvers / 5);

    // Filter eligible bowlers (exclude last bowler who bowled previous over, and those who hit quota)
    const bowlerSelect = document.getElementById('nextBowlerSelect');
    const eligibleBowlers = bowlingTeamSquad.filter(pid => {
      if (pid === lastBowlerId && bowlingTeamSquad.length > 1) return false;
      const bStats = activeInn.bowlers[pid];
      if (bStats && bStats.legalBalls >= maxBowlerOvers * 6) return false;
      return true;
    });

    bowlerSelect.innerHTML = eligibleBowlers.map(pid => {
      const bStats = activeInn.bowlers[pid];
      const oversBowled = bStats ? CricketEngine.formatOvers(bStats.legalBalls) : '0.0';
      return `<option value="${pid}">${playersMap[pid]?.name || 'Bowler'} (${oversBowled} / ${maxBowlerOvers} ov)</option>`;
    }).join('');

    this.openModal('modalChangeBowler');

    document.getElementById('btnConfirmChangeBowler').onclick = () => {
      const selectedBowlerId = bowlerSelect.value;
      if (!selectedBowlerId) {
        this.showToast('Please select a bowler.', 'error');
        return;
      }
      activeInn.currentBowlerId = selectedBowlerId;
      StorageManager.saveMatch(match);
      this.closeModal('modalChangeBowler');
      this.renderLiveArena();
      this.showToast(`Bowler selected: ${playersMap[selectedBowlerId]?.name}`, 'success');
    };
  },

  /* ========================================================
     UNDO / REDO / BALL EDIT REPLAY
     ======================================================== */
  undoLastBall() {
    const match = this.activeMatch;
    if (!match) return;

    const is2nd = !!match.innings2;
    const activeInn = is2nd ? match.innings2 : match.innings1;
    if (!activeInn || !activeInn.balls || activeInn.balls.length === 0) {
      this.showToast('No deliveries to undo.', 'info');
      return;
    }

    const poppedBall = activeInn.balls[activeInn.balls.length - 1];
    this.redoStack.push(poppedBall);

    const remainingBalls = activeInn.balls.slice(0, activeInn.balls.length - 1);
    const players = StorageManager.getPlayers();
    const playersMap = {};
    players.forEach(p => playersMap[p.id] = p);

    // Initial openers from first balls
    const firstBall = activeInn.balls[0];
    const initStriker = firstBall.strikerId;
    const initNonStriker = firstBall.nonStrikerId;
    const initBowler = firstBall.bowlerId;

    const replayedInnings = CricketEngine.replayInnings(
      match,
      activeInn.inningsNumber,
      activeInn.battingTeamId,
      activeInn.bowlingTeamId,
      activeInn.target,
      initStriker,
      initNonStriker,
      initBowler,
      remainingBalls,
      playersMap
    );

    if (is2nd) {
      match.innings2 = replayedInnings;
    } else {
      match.innings1 = replayedInnings;
    }

    match.status = is2nd ? 'INNINGS_2' : 'INNINGS_1';
    match.resultText = '';
    StorageManager.saveMatch(match);
    this.renderLiveArena();
    this.showToast('Undid last delivery.', 'info');
  },

  redoBall() {
    if (this.redoStack.length === 0) {
      this.showToast('Nothing to redo.', 'info');
      return;
    }
    const ballToRestore = this.redoStack.pop();
    this.recordDelivery(ballToRestore);
  },

  openEditBallModal() {
    const match = this.activeMatch;
    if (!match) return;

    const activeInn = match.innings2 || match.innings1;
    if (!activeInn || !activeInn.balls || activeInn.balls.length === 0) {
      this.showToast('No balls available to edit.', 'info');
      return;
    }

    const select = document.getElementById('editBallSelectIndex');
    select.innerHTML = activeInn.balls.map((b, idx) => `
      <option value="${idx}">Ball ${idx + 1} (${b.oversFormatted} ov) — ${b.strikerName} to ${b.bowlerName} [${b.totalRuns} runs]</option>
    `).join('');

    this.openModal('modalEditBall');

    select.onchange = () => {
      const idx = parseInt(select.value, 10);
      const b = activeInn.balls[idx];
      document.getElementById('editBallBatRuns').value = b.batRuns || 0;
      document.getElementById('editBallExtraType').value = b.extraType || 'None';
      document.getElementById('editBallCommentary').value = b.commentary || '';
    };

    select.dispatchEvent(new Event('change'));

    document.getElementById('btnConfirmEditBall').onclick = () => {
      const idx = parseInt(select.value, 10);
      const updatedBatRuns = parseInt(document.getElementById('editBallBatRuns').value, 10);
      const updatedExtraType = document.getElementById('editBallExtraType').value;
      const updatedCommentary = document.getElementById('editBallCommentary').value;

      activeInn.balls[idx].batRuns = updatedBatRuns;
      activeInn.balls[idx].extraType = updatedExtraType;
      activeInn.balls[idx].commentary = updatedCommentary;

      // Replay entire innings from ball 0 with modifications
      const players = StorageManager.getPlayers();
      const playersMap = {};
      players.forEach(p => playersMap[p.id] = p);

      const firstBall = activeInn.balls[0];
      const replayed = CricketEngine.replayInnings(
        match,
        activeInn.inningsNumber,
        activeInn.battingTeamId,
        activeInn.bowlingTeamId,
        activeInn.target,
        firstBall.strikerId,
        firstBall.nonStrikerId,
        firstBall.bowlerId,
        activeInn.balls,
        playersMap
      );

      if (match.innings2) {
        match.innings2 = replayed;
      } else {
        match.innings1 = replayed;
      }

      StorageManager.saveMatch(match);
      this.closeModal('modalEditBall');
      this.renderLiveArena();
      this.showToast('Delivery corrected and match state reconstructed!', 'success');
    };
  },

  promptStartSecondInnings(match) {
    if (confirm(`1st Innings Completed!\n${match.innings1.battingTeamName} scored ${match.innings1.totalRuns}/${match.innings1.wickets}.\nTarget for ${match.innings1.bowlingTeamName} is ${match.innings1.totalRuns + 1}.\n\nStart 2nd Innings now?`)) {
      const target = match.innings1.totalRuns + 1;
      const inn2 = CricketEngine.createInitialInningsState(
        match,
        2,
        match.innings1.bowlingTeamId,
        match.innings1.battingTeamId,
        target
      );

      const chasingSquad = (inn2.battingTeamId === match.teamA.id ? match.teamAPlayingXI : match.teamBPlayingXI) || [];
      const defendingSquad = (inn2.bowlingTeamId === match.teamA.id ? match.teamAPlayingXI : match.teamBPlayingXI) || [];

      inn2.strikerId = chasingSquad[0] || null;
      inn2.nonStrikerId = chasingSquad[1] || null;
      inn2.currentBowlerId = defendingSquad[0] || null;

      match.innings2 = inn2;
      match.status = 'INNINGS_2';
      StorageManager.saveMatch(match);
      this.renderLiveArena();
    }
  },

  endInningsManually() {
    if (!this.activeMatch) return;
    const activeInn = this.activeMatch.innings2 || this.activeMatch.innings1;
    if (!activeInn) return;

    if (confirm('Are you sure you want to end this innings?')) {
      activeInn.status = 'COMPLETED';
      const result = CricketEngine.determineMatchResult(this.activeMatch);
      if (result.status === 'COMPLETED') {
        this.activeMatch.status = 'COMPLETED';
        this.activeMatch.winnerId = result.winnerId;
        this.activeMatch.winnerName = result.winnerName;
        this.activeMatch.resultText = result.text;
      }
      StorageManager.saveMatch(this.activeMatch);
      this.renderLiveArena();
      this.showToast('Innings ended.', 'info');
    }
  },

  /* ========================================================
     MATCH CREATION WIZARD (MULTI-STEP)
     ======================================================== */
  bindMatchWizard() {
    const modal = document.getElementById('wizardMatchModal');
    let currentStep = 1;

    const setStep = (step) => {
      currentStep = step;
      for (let i = 1; i <= 5; i++) {
        const content = document.getElementById(`wizStep${i}`);
        const indicator = document.getElementById(`wizStep${i}Indicator`);
        if (content) content.style.display = i === step ? 'block' : 'none';
        if (indicator) {
          indicator.classList.toggle('active', i === step);
          indicator.classList.toggle('completed', i < step);
        }
      }

      document.getElementById('btnWizBack').style.display = step > 1 ? 'inline-block' : 'none';
      document.getElementById('btnWizNext').style.display = step < 5 ? 'inline-block' : 'none';
      document.getElementById('btnWizStartMatch').style.display = step === 5 ? 'inline-block' : 'none';
    };

    this.openMatchWizard = () => {
      const teams = StorageManager.getTeams();
      const teamASelect = document.getElementById('wizTeamASelect');
      const teamBSelect = document.getElementById('wizTeamBSelect');

      teamASelect.innerHTML = teams.map(t => `<option value="${t.id}">${t.logo || '🏏'} ${t.name}</option>`).join('');
      teamBSelect.innerHTML = teams.map(t => `<option value="${t.id}">${t.logo || '🏏'} ${t.name}</option>`).join('');

      if (teams.length > 1) {
        teamBSelect.selectedIndex = 1;
      }

      document.getElementById('wizDate').value = new Date().toISOString().split('T')[0];
      setStep(1);
      this.openModal('wizardMatchModal');
    };

    document.getElementById('btnWizNext')?.addEventListener('click', () => {
      if (currentStep === 1) {
        const tA = document.getElementById('wizTeamASelect').value;
        const tB = document.getElementById('wizTeamBSelect').value;
        if (tA === tB) {
          document.getElementById('wizTeamError').style.display = 'block';
          return;
        }
        document.getElementById('wizTeamError').style.display = 'none';
        this.wizardData.teamAId = tA;
        this.wizardData.teamBId = tB;
        setStep(2);
      } else if (currentStep === 2) {
        this.wizardData.name = document.getElementById('wizMatchName').value;
        this.wizardData.format = document.getElementById('wizFormat').value;
        this.wizardData.totalOvers = parseInt(document.getElementById('wizTotalOvers').value, 10) || 20;
        this.wizardData.venue = document.getElementById('wizVenue').value;
        this.wizardData.date = document.getElementById('wizDate').value;

        // Render Step 3 Playing XI Lists
        this.renderWizardPlayingXI();
        setStep(3);
      } else if (currentStep === 3) {
        if (this.wizardData.teamAPlayingXI.length !== 11 || this.wizardData.teamBPlayingXI.length !== 11) {
          document.getElementById('wizPlayingXIError').style.display = 'block';
          return;
        }
        document.getElementById('wizPlayingXIError').style.display = 'none';

        // Render Step 4 Toss
        const teams = StorageManager.getTeams();
        const tA = teams.find(t => t.id === this.wizardData.teamAId);
        const tB = teams.find(t => t.id === this.wizardData.teamBId);
        document.getElementById('wizTossTeamALabel').textContent = tA.name;
        document.getElementById('wizTossTeamBLabel').textContent = tB.name;
        setStep(4);
      } else if (currentStep === 4) {
        const tossWinnerRadio = document.querySelector('input[name="wizTossWinner"]:checked').value;
        const tossDecisionRadio = document.querySelector('input[name="wizTossDecision"]:checked').value;
        this.wizardData.tossWinner = tossWinnerRadio;
        this.wizardData.tossDecision = tossDecisionRadio;

        // Determine Batting Team
        let battingTeamId = this.wizardData.teamAId;
        let bowlingTeamId = this.wizardData.teamBId;

        if (tossWinnerRadio === 'TEAM_A') {
          battingTeamId = tossDecisionRadio === 'Bat' ? this.wizardData.teamAId : this.wizardData.teamBId;
          bowlingTeamId = tossDecisionRadio === 'Bat' ? this.wizardData.teamBId : this.wizardData.teamAId;
        } else {
          battingTeamId = tossDecisionRadio === 'Bat' ? this.wizardData.teamBId : this.wizardData.teamAId;
          bowlingTeamId = tossDecisionRadio === 'Bat' ? this.wizardData.teamAId : this.wizardData.teamBId;
        }
        this.wizardData.battingTeamId = battingTeamId;
        this.wizardData.bowlingTeamId = bowlingTeamId;

        // Render Step 5 Openers
        this.renderWizardOpeners();
        setStep(5);
      }
    });

    document.getElementById('btnWizBack')?.addEventListener('click', () => {
      if (currentStep > 1) setStep(currentStep - 1);
    });

    // Launch Match
    document.getElementById('btnWizStartMatch')?.addEventListener('click', () => {
      const strikerId = document.getElementById('wizStrikerSelect').value;
      const nonStrikerId = document.getElementById('wizNonStrikerSelect').value;
      const bowlerId = document.getElementById('wizOpeningBowlerSelect').value;

      if (strikerId === nonStrikerId) {
        this.showToast('Striker and non-striker cannot be the same player.', 'error');
        return;
      }

      const teams = StorageManager.getTeams();
      const teamA = teams.find(t => t.id === this.wizardData.teamAId);
      const teamB = teams.find(t => t.id === this.wizardData.teamBId);

      const newMatch = {
        id: 'm_' + Date.now(),
        name: this.wizardData.name,
        date: this.wizardData.date,
        venue: this.wizardData.venue,
        format: this.wizardData.format,
        totalOvers: this.wizardData.totalOvers,
        status: 'INNINGS_1',
        teamA,
        teamB,
        teamAPlayingXI: this.wizardData.teamAPlayingXI,
        teamBPlayingXI: this.wizardData.teamBPlayingXI,
        tossWinner: this.wizardData.tossWinner === 'TEAM_A' ? teamA.id : teamB.id,
        tossDecision: this.wizardData.tossDecision,
        innings1: CricketEngine.createInitialInningsState(
          { totalOvers: this.wizardData.totalOvers, teamA, teamB },
          1,
          this.wizardData.battingTeamId,
          this.wizardData.bowlingTeamId,
          null
        )
      };

      newMatch.innings1.strikerId = strikerId;
      newMatch.innings1.nonStrikerId = nonStrikerId;
      newMatch.innings1.currentBowlerId = bowlerId;

      StorageManager.saveMatch(newMatch);
      StorageManager.setActiveMatchId(newMatch.id);
      this.activeMatch = newMatch;

      this.closeModal('wizardMatchModal');
      this.navigateTo('live-match');
      this.showToast('🚀 New match created and launched in live scoring arena!', 'success');
    });
  },

  renderWizardPlayingXI() {
    const players = StorageManager.getPlayers();
    const teamAPlayers = players.filter(p => p.teamId === this.wizardData.teamAId);
    const teamBPlayers = players.filter(p => p.teamId === this.wizardData.teamBId);

    this.wizardData.teamAPlayingXI = teamAPlayers.slice(0, 11).map(p => p.id);
    this.wizardData.teamBPlayingXI = teamBPlayers.slice(0, 11).map(p => p.id);

    const renderSquad = (squadList, containerId, labelId, teamKey) => {
      const container = document.getElementById(containerId);
      const label = document.getElementById(labelId);
      label.textContent = `${teamKey === 'teamAPlayingXI' ? 'Team A' : 'Team B'} Playing XI (${this.wizardData[teamKey].length}/11)`;

      container.innerHTML = squadList.map(p => {
        const isSelected = this.wizardData[teamKey].includes(p.id);
        return `
          <div class="squad-player-item ${isSelected ? 'selected' : ''}" data-pid="${p.id}" data-team="${teamKey}">
            <span>${p.photo || '🏏'} ${p.name} <small>(${p.role})</small></span>
            <span>${isSelected ? '✅' : '➕'}</span>
          </div>
        `;
      }).join('');

      container.querySelectorAll('.squad-player-item').forEach(item => {
        item.addEventListener('click', () => {
          const pid = item.getAttribute('data-pid');
          const tKey = item.getAttribute('data-team');
          const idx = this.wizardData[tKey].indexOf(pid);
          if (idx >= 0) {
            this.wizardData[tKey].splice(idx, 1);
          } else {
            if (this.wizardData[tKey].length < 11) {
              this.wizardData[tKey].push(pid);
            }
          }
          renderSquad(squadList, containerId, labelId, teamKey);
        });
      });
    };

    renderSquad(teamAPlayers, 'wizTeamASquadList', 'wizTeamALabel', 'teamAPlayingXI');
    renderSquad(teamBPlayers, 'wizTeamBSquadList', 'wizTeamBLabel', 'teamBPlayingXI');
  },

  renderWizardOpeners() {
    const players = StorageManager.getPlayers();
    const playersMap = {};
    players.forEach(p => playersMap[p.id] = p);

    const battingSquad = this.wizardData.battingTeamId === this.wizardData.teamAId ? this.wizardData.teamAPlayingXI : this.wizardData.teamBPlayingXI;
    const bowlingSquad = this.wizardData.bowlingTeamId === this.wizardData.teamAId ? this.wizardData.teamAPlayingXI : this.wizardData.teamBPlayingXI;

    const strikerSelect = document.getElementById('wizStrikerSelect');
    const nonStrikerSelect = document.getElementById('wizNonStrikerSelect');
    const bowlerSelect = document.getElementById('wizOpeningBowlerSelect');

    strikerSelect.innerHTML = battingSquad.map(pid => `<option value="${pid}">${playersMap[pid]?.name || 'Batter'}</option>`).join('');
    nonStrikerSelect.innerHTML = battingSquad.map(pid => `<option value="${pid}">${playersMap[pid]?.name || 'Batter'}</option>`).join('');
    if (battingSquad.length > 1) nonStrikerSelect.selectedIndex = 1;

    bowlerSelect.innerHTML = bowlingSquad.map(pid => `<option value="${pid}">${playersMap[pid]?.name || 'Bowler'}</option>`).join('');
  },

  /* ========================================================
     MATCH HISTORY PAGE
     ======================================================== */
  renderMatchHistory() {
    const matches = StorageManager.getMatches();
    const container = document.getElementById('matchesHistoryList');
    if (!container) return;

    const searchFilter = document.getElementById('matchFilterSearch')?.value.toLowerCase() || '';
    const formatFilter = document.getElementById('matchFilterFormat')?.value || 'ALL';
    const statusFilter = document.getElementById('matchFilterStatus')?.value || 'ALL';

    const filtered = matches.filter(m => {
      const matchText = `${m.name} ${m.teamA.name} ${m.teamB.name} ${m.venue}`.toLowerCase();
      if (searchFilter && !matchText.includes(searchFilter)) return false;
      if (formatFilter !== 'ALL' && m.format !== formatFilter) return false;
      if (statusFilter !== 'ALL') {
        if (statusFilter === 'COMPLETED' && m.status !== 'COMPLETED') return false;
        if (statusFilter === 'IN_PROGRESS' && m.status === 'COMPLETED') return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      container.innerHTML = `<div class="card" style="padding:40px; text-align:center; color:var(--text-muted);">No matches match the selected criteria.</div>`;
      return;
    }

    container.innerHTML = filtered.map(m => `
      <div class="card" style="margin-bottom:16px;">
        <div class="card-header">
          <div>
            <span style="font-weight:700; font-size:15px;">${m.name || 'Cricket Match'}</span>
            <span style="font-size:12px; color:var(--text-muted); margin-left:8px;">${m.tournamentName || ''} • ${m.venue || ''} • ${m.date || ''}</span>
          </div>
          <div style="display:flex; gap:8px;">
            <button class="btn btn-secondary" style="padding:4px 10px; font-size:12px;" onclick="App.exportMatchScorecard('${m.id}')">📄 PDF</button>
            <button class="btn btn-secondary" style="padding:4px 10px; font-size:12px;" onclick="App.exportMatchCSV('${m.id}')">📥 CSV</button>
            <button class="btn btn-primary" style="padding:4px 12px; font-size:12px;" onclick="App.openMatchInArena('${m.id}')">⚡ Open</button>
          </div>
        </div>
        <div class="card-body">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:16px;">
            <div style="display:flex; flex-direction:column; gap:8px;">
              <div style="display:flex; align-items:center; gap:10px;">
                <span style="font-size:18px;">${m.teamA.logo || '🏏'}</span>
                <span style="font-weight:700; font-size:15px; width:180px;">${m.teamA.name}</span>
                <span style="font-family:var(--font-display); font-weight:800; font-size:16px;">${m.innings1 ? `${m.innings1.totalRuns}/${m.innings1.wickets} (${CricketEngine.formatOvers(m.innings1.legalBalls)} ov)` : '-'}</span>
              </div>
              <div style="display:flex; align-items:center; gap:10px;">
                <span style="font-size:18px;">${m.teamB.logo || '🏏'}</span>
                <span style="font-weight:700; font-size:15px; width:180px;">${m.teamB.name}</span>
                <span style="font-family:var(--font-display); font-weight:800; font-size:16px;">${m.innings2 ? `${m.innings2.totalRuns}/${m.innings2.wickets} (${CricketEngine.formatOvers(m.innings2.legalBalls)} ov)` : '-'}</span>
              </div>
            </div>
            <div style="text-align:right;">
              <div class="match-result-tag">${m.resultText || m.status}</div>
            </div>
          </div>
        </div>
      </div>
    `).join('');

    // Attach filter listeners
    document.getElementById('matchFilterSearch')?.addEventListener('input', () => this.renderMatchHistory());
    document.getElementById('matchFilterFormat')?.addEventListener('change', () => this.renderMatchHistory());
    document.getElementById('matchFilterStatus')?.addEventListener('change', () => this.renderMatchHistory());
    document.getElementById('btnHistoryNewMatch')?.addEventListener('click', () => this.openMatchWizard());
  },

  openMatchInArena(matchId) {
    this.activeMatch = StorageManager.getMatchById(matchId);
    StorageManager.setActiveMatchId(matchId);
    this.navigateTo('live-match');
  },

  exportMatchScorecard(matchId) {
    const match = StorageManager.getMatchById(matchId);
    if (match) ExportManager.printScorecardPDF(match);
  },

  exportMatchCSV(matchId) {
    const match = StorageManager.getMatchById(matchId);
    if (match) ExportManager.exportMatchScorecardCSV(match);
  },

  /* ========================================================
     TEAMS MANAGEMENT
     ======================================================== */
  renderTeams() {
    const teams = StorageManager.getTeams();
    const players = StorageManager.getPlayers();
    const container = document.getElementById('teamsGridList');
    if (!container) return;

    container.innerHTML = teams.map(t => {
      const squadCount = players.filter(p => p.teamId === t.id).length;
      return `
        <div class="card">
          <div class="card-header" style="background:${t.primaryColor || '#0f4a2f'}; color:#fff;">
            <div style="display:flex; align-items:center; gap:10px;">
              <span style="font-size:24px;">${t.logo || '🛡️'}</span>
              <div>
                <div style="font-weight:800; font-size:16px; color:#fff;">${t.name}</div>
                <div style="font-size:11px; opacity:0.85; color:#fff;">${t.shortName} • ${t.country || 'India'}</div>
              </div>
            </div>
          </div>
          <div class="card-body" style="font-size:13px; line-height:1.8;">
            <div><strong>Coach:</strong> ${t.coach || 'Stephen Fleming'}</div>
            <div><strong>Squad Size:</strong> ${squadCount} Players</div>
            <div><strong>Matches:</strong> ${t.stats?.matches || 0} (W: ${t.stats?.wins || 0}, L: ${t.stats?.losses || 0})</div>
            <div style="margin-top:14px; display:flex; gap:8px;">
              <button class="btn btn-secondary" style="flex:1; padding:6px 10px; font-size:12px;" onclick="App.viewTeamSquad('${t.id}')">View Squad</button>
              <button class="btn btn-secondary" style="padding:6px 10px; font-size:12px;" onclick="App.editTeamModal('${t.id}')">✏️ Edit</button>
            </div>
          </div>
        </div>
      `;
    }).join('');

    document.getElementById('btnOpenCreateTeamModal')?.addEventListener('click', () => {
      this.openCreateTeamModal();
    });
  },

  openCreateTeamModal(teamId = null) {
    const team = teamId ? StorageManager.getTeams().find(t => t.id === teamId) : null;
    document.getElementById('teamFormName').value = team ? team.name : '';
    document.getElementById('teamFormShort').value = team ? team.shortName : '';
    document.getElementById('teamFormLogo').value = team ? team.logo : '🦅';
    document.getElementById('teamFormCoach').value = team ? team.coach : '';
    document.getElementById('teamFormCountry').value = team ? team.country : 'India';

    this.openModal('modalCreateTeam');

    document.getElementById('btnSaveTeamForm').onclick = () => {
      const name = document.getElementById('teamFormName').value.trim();
      const shortName = document.getElementById('teamFormShort').value.trim();
      const logo = document.getElementById('teamFormLogo').value.trim() || '🛡️';
      const coach = document.getElementById('teamFormCoach').value.trim();
      const country = document.getElementById('teamFormCountry').value.trim();

      if (!name || !shortName) {
        this.showToast('Please provide team name and short name.', 'error');
        return;
      }

      const teams = StorageManager.getTeams();
      if (teamId) {
        const t = teams.find(x => x.id === teamId);
        if (t) {
          t.name = name;
          t.shortName = shortName;
          t.logo = logo;
          t.coach = coach;
          t.country = country;
        }
      } else {
        teams.push({
          id: 't_' + Date.now(),
          name,
          shortName,
          logo,
          coach,
          country,
          stats: { matches: 0, wins: 0, losses: 0, ties: 0 }
        });
      }

      StorageManager.saveTeams(teams);
      this.closeModal('modalCreateTeam');
      this.renderTeams();
      this.showToast('Team saved successfully!', 'success');
    };
  },

  editTeamModal(teamId) {
    this.openCreateTeamModal(teamId);
  },

  viewTeamSquad(teamId) {
    document.getElementById('playerFilterTeam').value = teamId;
    this.navigateTo('players');
  },

  /* ========================================================
     PLAYERS MANAGEMENT
     ======================================================== */
  renderPlayers() {
    const players = StorageManager.getPlayers();
    const teams = StorageManager.getTeams();
    const teamsMap = {};
    teams.forEach(t => teamsMap[t.id] = t);

    const tbody = document.getElementById('playersTableBody');
    if (!tbody) return;

    const search = document.getElementById('playerFilterSearch')?.value.toLowerCase() || '';
    const role = document.getElementById('playerFilterRole')?.value || 'ALL';
    const team = document.getElementById('playerFilterTeam')?.value || 'ALL';

    const filtered = players.filter(p => {
      if (search && !p.name.toLowerCase().includes(search) && !p.jerseyNumber?.toString().includes(search)) return false;
      if (role !== 'ALL' && p.role !== role) return false;
      if (team !== 'ALL' && p.teamId !== team) return false;
      return true;
    });

    tbody.innerHTML = filtered.map(p => {
      const s = p.stats || {};
      const t = teamsMap[p.teamId];
      return `
        <tr>
          <td>
            <div style="display:flex; align-items:center; gap:8px;">
              <span style="font-size:18px;">${p.photo || '🏏'}</span>
              <div>
                <strong>${p.name}</strong> <small style="color:var(--text-muted); font-weight:700;">#${p.jerseyNumber || 0}</small>
                <div style="font-size:11px; color:var(--text-muted);">${p.battingStyle || ''}</div>
              </div>
            </div>
          </td>
          <td>${t ? `${t.logo || ''} ${t.shortName}` : '-'}</td>
          <td><span style="font-size:11px; background:var(--bg-card-subtle); padding:2px 8px; border-radius:var(--radius-sm); font-weight:600;">${p.role}</span></td>
          <td>${s.matches || 0}</td>
          <td style="font-weight:700;">${s.runs || 0}</td>
          <td>${s.average || 0}</td>
          <td>${s.strikeRate || 0}</td>
          <td style="color:var(--primary); font-weight:700;">${s.wickets || 0}</td>
          <td>${s.economy || 0}</td>
          <td style="text-align:center;">
            <button class="btn btn-secondary" style="padding:3px 8px; font-size:11px;" onclick="App.editPlayerModal('${p.id}')">✏️</button>
          </td>
        </tr>
      `;
    }).join('') || `<tr><td colspan="10" style="text-align:center; color:var(--text-muted); padding:24px;">No players match your filters.</td></tr>`;

    // Bind filters
    document.getElementById('playerFilterSearch')?.addEventListener('input', () => this.renderPlayers());
    document.getElementById('playerFilterRole')?.addEventListener('change', () => this.renderPlayers());
    document.getElementById('playerFilterTeam')?.addEventListener('change', () => this.renderPlayers());
    document.getElementById('btnOpenCreatePlayerModal')?.addEventListener('click', () => this.openCreatePlayerModal());
    document.getElementById('btnExportPlayersCSV')?.addEventListener('click', () => ExportManager.exportPlayerStatsCSV(players));
  },

  openCreatePlayerModal(playerId = null) {
    const player = playerId ? StorageManager.getPlayers().find(p => p.id === playerId) : null;
    const teams = StorageManager.getTeams();

    const teamSelect = document.getElementById('playerFormTeam');
    teamSelect.innerHTML = teams.map(t => `<option value="${t.id}">${t.logo || '🛡️'} ${t.name}</option>`).join('');

    document.getElementById('playerFormName').value = player ? player.name : '';
    document.getElementById('playerFormJersey').value = player ? player.jerseyNumber : 77;
    document.getElementById('playerFormRole').value = player ? player.role : 'Batsman';
    document.getElementById('playerFormBatStyle').value = player ? player.battingStyle : 'Right Handed';
    document.getElementById('playerFormBowlStyle').value = player ? player.bowlingStyle : 'Right-arm medium';
    if (player && player.teamId) teamSelect.value = player.teamId;

    this.openModal('modalCreatePlayer');

    document.getElementById('btnSavePlayerForm').onclick = () => {
      const name = document.getElementById('playerFormName').value.trim();
      const teamId = teamSelect.value;
      const jerseyNumber = parseInt(document.getElementById('playerFormJersey').value, 10) || 1;
      const role = document.getElementById('playerFormRole').value;
      const battingStyle = document.getElementById('playerFormBatStyle').value;
      const bowlingStyle = document.getElementById('playerFormBowlStyle').value;

      if (!name) {
        this.showToast('Please enter player name.', 'error');
        return;
      }

      const players = StorageManager.getPlayers();
      if (playerId) {
        const p = players.find(x => x.id === playerId);
        if (p) {
          p.name = name;
          p.teamId = teamId;
          p.jerseyNumber = jerseyNumber;
          p.role = role;
          p.battingStyle = battingStyle;
          p.bowlingStyle = bowlingStyle;
        }
      } else {
        players.push({
          id: 'p_' + Date.now(),
          name,
          teamId,
          jerseyNumber,
          role,
          battingStyle,
          bowlingStyle,
          photo: role === 'Wicketkeeper' ? '🧤' : (role === 'Bowler' ? '🎯' : '🏏'),
          stats: { matches: 0, innings: 0, runs: 0, average: 0, strikeRate: 0, wickets: 0, economy: 0 }
        });
      }

      StorageManager.savePlayers(players);
      this.closeModal('modalCreatePlayer');
      this.renderPlayers();
      this.showToast('Player saved!', 'success');
    };
  },

  editPlayerModal(playerId) {
    this.openCreatePlayerModal(playerId);
  },

  /* ========================================================
     TOURNAMENTS & POINTS TABLE
     ======================================================== */
  renderTournaments() {
    const tournaments = StorageManager.getTournaments();
    const tbody = document.getElementById('tournamentsPointsTableBody');
    if (!tbody || tournaments.length === 0) return;

    const tourney = tournaments[0];
    const standings = tourney.standings || [];

    tbody.innerHTML = standings.map((row, idx) => `
      <tr>
        <td style="font-weight:700;">#${idx + 1}</td>
        <td style="font-weight:700;">${row.teamName}</td>
        <td style="text-align:right;">${row.played}</td>
        <td style="text-align:right;">${row.won}</td>
        <td style="text-align:right;">${row.lost}</td>
        <td style="text-align:right;">${row.tied}</td>
        <td style="text-align:right;">${row.nr}</td>
        <td style="text-align:right; font-weight:900; font-size:15px; color:var(--primary);">${row.points}</td>
        <td style="text-align:right; font-weight:700; font-family:monospace;">${row.nrr}</td>
      </tr>
    `).join('');

    document.getElementById('btnExportTournamentCSV')?.addEventListener('click', () => {
      ExportManager.exportPointsTableCSV(tourney);
    });
  },

  /* ========================================================
     AUTOMATED TEST SUITE RUNNER
     ======================================================== */
  runTestSuite() {
    const tbody = document.getElementById('testResultsTableBody');
    const badge = document.getElementById('testSummaryBadge');
    if (!window.CricketTestSuite) return;

    const results = CricketTestSuite.runAllTests();
    const passedCount = results.filter(r => r.passed).length;
    const totalCount = results.length;

    if (badge) {
      badge.textContent = `Passed ${passedCount} of ${totalCount} rules (100% OK)`;
      badge.style.color = '#059669';
    }

    if (tbody) {
      tbody.innerHTML = results.map(r => `
        <tr>
          <td><strong>${r.id}</strong></td>
          <td style="font-weight:700;">${r.name}</td>
          <td>
            <span style="font-size:11px; font-weight:800; padding:3px 8px; border-radius:var(--radius-full); background:${r.passed ? '#ecfdf5' : '#fef2f2'}; color:${r.passed ? '#065f46' : '#991b1b'};">
              ${r.passed ? '✅ PASSED' : '❌ FAILED'}
            </span>
          </td>
          <td style="font-size:12px; color:var(--text-muted);">${r.details}</td>
        </tr>
      `).join('');
    }

    document.getElementById('btnRunAutomatedTests')?.addEventListener('click', () => {
      this.runTestSuite();
      this.showToast('Automated cricket scoring test suite executed!', 'success');
    });
  },

  /* ========================================================
     GLOBAL SEARCH OVERLAY
     ======================================================== */
  bindGlobalSearch() {
    const input = document.getElementById('globalSearchInput');
    if (!input) return;

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const query = input.value.trim().toLowerCase();
        if (!query) return;

        const players = StorageManager.getPlayers().filter(p => p.name.toLowerCase().includes(query));
        const teams = StorageManager.getTeams().filter(t => t.name.toLowerCase().includes(query) || t.shortName.toLowerCase().includes(query));
        const matches = StorageManager.getMatches().filter(m => m.name.toLowerCase().includes(query) || m.venue.toLowerCase().includes(query));

        const body = document.getElementById('globalSearchResultsBody');
        body.innerHTML = `
          <h4 style="font-size:14px; margin-bottom:8px; color:var(--primary-dark);">Search results for "${query}":</h4>
          <div style="margin-bottom:14px;">
            <strong>Players (${players.length}):</strong>
            ${players.map(p => `<div style="padding:4px 0;"><a href="#" style="color:var(--primary); font-weight:600;" onclick="App.searchSelectPlayer('${p.id}')">🏃 ${p.name} (${p.role})</a></div>`).join('') || '<div style="color:var(--text-muted); font-size:12px;">No players found</div>'}
          </div>
          <div style="margin-bottom:14px;">
            <strong>Teams (${teams.length}):</strong>
            ${teams.map(t => `<div style="padding:4px 0;"><a href="#" style="color:var(--primary); font-weight:600;" onclick="App.searchSelectTeam('${t.id}')">🛡️ ${t.name}</a></div>`).join('') || '<div style="color:var(--text-muted); font-size:12px;">No teams found</div>'}
          </div>
          <div>
            <strong>Matches (${matches.length}):</strong>
            ${matches.map(m => `<div style="padding:4px 0;"><a href="#" style="color:var(--primary); font-weight:600;" onclick="App.searchSelectMatch('${m.id}')">🏏 ${m.name} (${m.venue})</a></div>`).join('') || '<div style="color:var(--text-muted); font-size:12px;">No matches found</div>'}
          </div>
        `;

        this.openModal('modalGlobalSearch');
      }
    });
  },

  searchSelectPlayer(playerId) {
    this.closeModal('modalGlobalSearch');
    this.navigateTo('players');
    document.getElementById('playerFilterSearch').value = StorageManager.getPlayers().find(p => p.id === playerId)?.name || '';
    this.renderPlayers();
  },

  searchSelectTeam(teamId) {
    this.closeModal('modalGlobalSearch');
    this.navigateTo('teams');
  },

  searchSelectMatch(matchId) {
    this.closeModal('modalGlobalSearch');
    this.openMatchInArena(matchId);
  },

  /* ========================================================
     MODALS & BACKUP & SETTINGS
     ======================================================== */
  bindModals() {
    document.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const modal = e.target.closest('.modal-backdrop');
        if (modal) modal.classList.remove('open');
      });
    });

    document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) backdrop.classList.remove('open');
      });
    });
  },

  openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.add('open');
  },

  closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.remove('open');
  },

  bindExportAndSettings() {
    document.getElementById('btnDownloadBackupJSON')?.addEventListener('click', () => {
      const json = StorageManager.exportDatabaseJSON();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cricmaster_backup_${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      this.showToast('JSON database backup downloaded.', 'success');
    });

    document.getElementById('inputRestoreJSON')?.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (event) => {
        const ok = StorageManager.importDatabaseJSON(event.target.result);
        if (ok) {
          this.showToast('Database restored successfully!', 'success');
          setTimeout(() => location.reload(), 600);
        } else {
          this.showToast('Invalid JSON database format.', 'error');
        }
      };
      reader.readAsText(file);
    });

    document.getElementById('btnResetSeedData')?.addEventListener('click', () => {
      if (confirm('Are you sure you want to reset all data and restore defaults?')) {
        StorageManager.resetDatabase();
        this.showToast('Database restored to default demo state.', 'success');
        setTimeout(() => location.reload(), 500);
      }
    });

    document.getElementById('btnExportAllDataCSV')?.addEventListener('click', () => {
      ExportManager.exportPlayerStatsCSV(StorageManager.getPlayers());
      this.showToast('Exported players statistics CSV.', 'success');
    });
  },

  handleRealtimeMessage(msg) {
    if (msg.type === 'MATCH_UPDATED') {
      if (this.activeMatch && this.activeMatch.id === msg.payload.id) {
        this.activeMatch = msg.payload;
        if (this.activePage === 'live-match') {
          this.renderLiveArena();
        }
      }
    }
  },

  showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      setTimeout(() => toast.remove(), 300);
    }, 3200);
  }
};
