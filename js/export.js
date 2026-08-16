/**
 * CricMaster Pro - Export & Reporting Engine
 * Provides printable PDF Scorecard generator and CSV data export
 * for Match Scorecards, Player Statistics, Team Statistics, and Points Tables.
 */

class ExportManager {
  /**
   * Generates a downloadable CSV string and triggers browser download
   */
  static downloadCSV(filename, csvContent) {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  /**
   * Exports Match Scorecard to CSV
   */
  static exportMatchScorecardCSV(match) {
    let csv = `CRICMASTER PRO - MATCH SCORECARD\n`;
    csv += `Match,"${match.name || 'Cricket Match'}"\n`;
    csv += `Tournament,"${match.tournamentName || 'Friendly Series'}"\n`;
    csv += `Venue,"${match.venue || 'Cricket Ground'}"\n`;
    csv += `Date,"${match.date || ''}"\n`;
    csv += `Format,"${match.format || 'T20'} (${match.totalOvers} Overs)"\n`;
    csv += `Result,"${match.resultText || match.status}"\n\n`;

    const renderInningsCSV = (inn, title) => {
      if (!inn) return '';
      let text = `--- ${title} (${inn.battingTeamName}) ---\n`;
      text += `Total Score,${inn.totalRuns}/${inn.wickets} (${CricketEngine.formatOvers(inn.legalBalls)} Overs)\n`;
      text += `Extras,${inn.extras ? inn.extras.total : 0} (w ${inn.extras?.wides || 0}, nb ${inn.extras?.noBalls || 0}, b ${inn.extras?.byes || 0}, lb ${inn.extras?.legByes || 0})\n\n`;

      text += `BATTING\nBatter,Dismissal,Runs,Balls,4s,6s,SR\n`;
      const batsmen = Object.values(inn.batsmen || {});
      batsmen.forEach(b => {
        text += `"${b.name}","${b.dismissal || (b.isOut ? 'out' : 'not out')}",${b.runs},${b.balls},${b.fours},${b.sixes},${b.strikeRate}\n`;
      });
      text += `\nBOWLING\nBowler,Overs,Maidens,Runs,Wickets,Economy,Dots\n`;
      const bowlers = Object.values(inn.bowlers || {});
      bowlers.forEach(bw => {
        text += `"${bw.name}",${CricketEngine.formatOvers(bw.legalBalls)},${bw.maidens},${bw.runs},${bw.wickets},${bw.economy},${bw.dots || 0}\n`;
      });
      text += `\n`;
      return text;
    };

    csv += renderInningsCSV(match.innings1, '1st Innings');
    csv += renderInningsCSV(match.innings2, '2nd Innings');

    const sanitizedName = (match.name || 'match').replace(/[^a-z0-9]/gi, '_').toLowerCase();
    this.downloadCSV(`scorecard_${sanitizedName}.csv`, csv);
  }

  /**
   * Exports Player Statistics to CSV
   */
  static exportPlayerStatsCSV(players) {
    let csv = `Player Name,Team,Role,Batting Style,Bowling Style,Matches,Innings,Runs,Highest,Average,SR,50s,100s,Wickets,BBI,Economy,Catches,Run Outs\n`;
    players.forEach(p => {
      const s = p.stats || {};
      csv += `"${p.name}","${p.teamId}","${p.role}","${p.battingStyle}","${p.bowlingStyle}",${s.matches || 0},${s.innings || 0},${s.runs || 0},"${s.highest || '-'}",${s.average || 0},${s.strikeRate || 0},${s.fifties || 0},${s.hundreds || 0},${s.wickets || 0},"${s.bestBowling || '-'}",${s.economy || 0},${s.catches || 0},${s.runOuts || 0}\n`;
    });
    this.downloadCSV(`cricket_players_statistics.csv`, csv);
  }

  /**
   * Exports Team Statistics to CSV
   */
  static exportTeamStatsCSV(teams) {
    let csv = `Team Name,Short Name,Coach,Matches,Wins,Losses,Ties,Win %,Total Runs,Highest Score,Lowest Score\n`;
    teams.forEach(t => {
      const s = t.stats || {};
      const winPct = s.matches ? ((s.wins / s.matches) * 100).toFixed(1) + '%' : '0%';
      csv += `"${t.name}","${t.shortName}","${t.coach || '-'}",${s.matches || 0},${s.wins || 0},${s.losses || 0},${s.ties || 0},"${winPct}",${s.totalRuns || 0},${s.highestScore || 0},${s.lowestScore || 0}\n`;
    });
    this.downloadCSV(`cricket_teams_statistics.csv`, csv);
  }

  /**
   * Exports Tournament Points Table to CSV
   */
  static exportPointsTableCSV(tournament) {
    let csv = `TOURNAMENT POINTS TABLE: ${tournament.name}\n`;
    csv += `Team,Played,Won,Lost,Tied,No Result,Points,NRR\n`;
    (tournament.standings || []).forEach(row => {
      csv += `"${row.teamName}",${row.played},${row.won},${row.lost},${row.tied},${row.nr},${row.points},"${row.nrr}"\n`;
    });
    this.downloadCSV(`${tournament.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_points_table.csv`, csv);
  }

  /**
   * Generates a printable High-Definition Scorecard in a popup window for instant PDF saving / printing
   */
  static printScorecardPDF(match) {
    const printWindow = window.open('', '_blank', 'width=950,height=800');
    if (!printWindow) {
      alert('Please allow popups to generate the print-ready PDF scorecard.');
      return;
    }

    const renderInningsHTML = (inn, title) => {
      if (!inn) return '';
      const batsmen = Object.values(inn.batsmen || {});
      const bowlers = Object.values(inn.bowlers || {});
      const fow = inn.fallOfWickets || [];

      return `
        <div class="innings-section">
          <div class="innings-header">
            <h3>${title}: ${inn.battingTeamName}</h3>
            <span class="innings-total">${inn.totalRuns}/${inn.wickets} <small>(${CricketEngine.formatOvers(inn.legalBalls)} ov)</small></span>
          </div>

          <table class="report-table">
            <thead>
              <tr>
                <th style="text-align:left">Batter</th>
                <th style="text-align:left">Dismissal</th>
                <th style="text-align:right">R</th>
                <th style="text-align:right">B</th>
                <th style="text-align:right">4s</th>
                <th style="text-align:right">6s</th>
                <th style="text-align:right">SR</th>
              </tr>
            </thead>
            <tbody>
              ${batsmen.map(b => `
                <tr>
                  <td style="font-weight:600">${b.name}</td>
                  <td class="dismissal-col">${b.dismissal || (b.isOut ? 'out' : 'not out')}</td>
                  <td style="text-align:right; font-weight:700">${b.runs}</td>
                  <td style="text-align:right">${b.balls}</td>
                  <td style="text-align:right">${b.fours}</td>
                  <td style="text-align:right">${b.sixes}</td>
                  <td style="text-align:right">${b.strikeRate.toFixed(2)}</td>
                </tr>
              `).join('')}
              <tr class="extras-row">
                <td colspan="2"><strong>Extras:</strong> ${inn.extras ? inn.extras.total : 0} (b ${inn.extras?.byes || 0}, lb ${inn.extras?.legByes || 0}, w ${inn.extras?.wides || 0}, nb ${inn.extras?.noBalls || 0})</td>
                <td colspan="5" style="text-align:right"><strong>Total:</strong> ${inn.totalRuns}/${inn.wickets} (${CricketEngine.formatOvers(inn.legalBalls)} Overs, CRR: ${CricketEngine.calculateCRR(inn.totalRuns, inn.legalBalls)})</td>
              </tr>
            </tbody>
          </table>

          <div style="margin-top:16px;">
            <table class="report-table">
              <thead>
                <tr>
                  <th style="text-align:left">Bowler</th>
                  <th style="text-align:right">O</th>
                  <th style="text-align:right">M</th>
                  <th style="text-align:right">R</th>
                  <th style="text-align:right">W</th>
                  <th style="text-align:right">Econ</th>
                  <th style="text-align:right">Dots</th>
                </tr>
              </thead>
              <tbody>
                ${bowlers.map(bw => `
                  <tr>
                    <td style="font-weight:600">${bw.name}</td>
                    <td style="text-align:right">${CricketEngine.formatOvers(bw.legalBalls)}</td>
                    <td style="text-align:right">${bw.maidens}</td>
                    <td style="text-align:right">${bw.runs}</td>
                    <td style="text-align:right; font-weight:700; color:#0a7c42">${bw.wickets}</td>
                    <td style="text-align:right">${bw.economy.toFixed(2)}</td>
                    <td style="text-align:right">${bw.dots || 0}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>

          ${fow.length > 0 ? `
            <div class="fow-box">
              <strong>Fall of Wickets:</strong>
              ${fow.map(f => `${f.score}/${f.wicketNumber} (${f.batsmanName}, ${f.overs} ov)`).join(' • ')}
            </div>
          ` : ''}
        </div>
      `;
    };

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Match Scorecard - ${match.name || 'Cricket Match'}</title>
        <style>
          body { font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; color: #1e293b; padding: 24px; max-width: 900px; margin: 0 auto; background: #fff; }
          .header { text-align: center; border-bottom: 2px solid #0f4a2f; padding-bottom: 16px; margin-bottom: 20px; }
          .header h1 { margin: 0 0 6px 0; color: #0f4a2f; font-size: 24px; }
          .match-meta { color: #64748b; font-size: 13px; margin-bottom: 8px; }
          .result-banner { background: #f0fdf4; border: 1px solid #86efac; color: #166534; padding: 10px 16px; border-radius: 6px; font-weight: 700; font-size: 15px; margin-top: 10px; display: inline-block; }
          .innings-section { margin-bottom: 28px; page-break-inside: avoid; }
          .innings-header { display: flex; justify-content: space-between; align-items: center; background: #f1f5f9; padding: 8px 12px; border-radius: 6px; margin-bottom: 10px; }
          .innings-header h3 { margin: 0; font-size: 16px; color: #0f172a; }
          .innings-total { font-size: 18px; font-weight: 700; color: #0f4a2f; }
          .report-table { width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 8px; }
          .report-table th { background: #f8fafc; border-bottom: 2px solid #cbd5e1; padding: 6px 8px; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px; color: #475569; }
          .report-table td { border-bottom: 1px solid #e2e8f0; padding: 6px 8px; }
          .extras-row { background: #f8fafc; font-size: 12px; }
          .dismissal-col { color: #64748b; font-size: 12px; }
          .fow-box { font-size: 12px; color: #475569; background: #fafafa; border: 1px dashed #cbd5e1; padding: 8px 12px; border-radius: 6px; margin-top: 10px; }
          .footer { text-align: center; font-size: 11px; color: #94a3b8; margin-top: 30px; border-top: 1px solid #e2e8f0; padding-top: 12px; }
          @media print {
            body { padding: 0; }
            .no-print { display: none; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>${match.name || 'Cricket Match'}</h1>
          <div class="match-meta">
            ${match.tournamentName ? `<strong>${match.tournamentName}</strong> | ` : ''}
            ${match.venue || 'Cricket Stadium'} | ${match.date || ''} | ${match.format || 'T20'} (${match.totalOvers} Overs)
          </div>
          <div class="result-banner">${match.resultText || match.status}</div>
        </div>

        ${renderInningsHTML(match.innings1, '1st Innings')}
        ${renderInningsHTML(match.innings2, '2nd Innings')}

        <div class="footer">
          Generated with CricMaster Pro Cricket Scoring System • ${new Date().toLocaleString()}
        </div>

        <div class="no-print" style="text-align: center; margin-top: 24px;">
          <button onclick="window.print()" style="background:#0f4a2f; color:#fff; border:none; padding:10px 24px; border-radius:6px; font-weight:600; cursor:pointer; font-size:14px;">Print / Save as PDF</button>
        </div>
      </body>
      </html>
    `;

    printWindow.document.write(html);
    printWindow.document.close();
  }
}

if (typeof window !== 'undefined') {
  window.ExportManager = ExportManager;
}
