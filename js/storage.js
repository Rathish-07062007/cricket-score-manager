/**
 * CricMaster Pro - Storage & Database Layer
 * Provides persistent LocalStorage + JSON Export/Import, Autosave,
 * and realistic Seed Data for Teams, Players, Matches, and Tournaments.
 */

const STORAGE_KEYS = {
  TEAMS: 'cricmaster_teams',
  PLAYERS: 'cricmaster_players',
  MATCHES: 'cricmaster_matches',
  ACTIVE_MATCH_ID: 'cricmaster_active_match_id',
  TOURNAMENTS: 'cricmaster_tournaments',
  CURRENT_USER: 'cricmaster_current_user',
  SETTINGS: 'cricmaster_settings'
};

class StorageManager {
  static init() {
    if (!localStorage.getItem(STORAGE_KEYS.TEAMS)) {
      this.seedDatabase();
    }
  }

  static getTeams() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.TEAMS)) || [];
    } catch (e) {
      return [];
    }
  }

  static saveTeams(teams) {
    localStorage.setItem(STORAGE_KEYS.TEAMS, JSON.stringify(teams));
    if (window.RealtimeManager) window.RealtimeManager.broadcast('TEAMS_UPDATED', teams);
  }

  static getPlayers() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.PLAYERS)) || [];
    } catch (e) {
      return [];
    }
  }

  static savePlayers(players) {
    localStorage.setItem(STORAGE_KEYS.PLAYERS, JSON.stringify(players));
    if (window.RealtimeManager) window.RealtimeManager.broadcast('PLAYERS_UPDATED', players);
  }

  static getMatches() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.MATCHES)) || [];
    } catch (e) {
      return [];
    }
  }

  static saveMatches(matches) {
    localStorage.setItem(STORAGE_KEYS.MATCHES, JSON.stringify(matches));
    if (window.RealtimeManager) window.RealtimeManager.broadcast('MATCHES_UPDATED', matches);
  }

  static getMatchById(id) {
    const matches = this.getMatches();
    return matches.find(m => m.id === id) || null;
  }

  static saveMatch(match) {
    const matches = this.getMatches();
    const index = matches.findIndex(m => m.id === match.id);
    if (index >= 0) {
      matches[index] = match;
    } else {
      matches.unshift(match);
    }
    this.saveMatches(matches);
    if (window.RealtimeManager) window.RealtimeManager.broadcast('MATCH_UPDATED', match);
  }

  static getActiveMatchId() {
    return localStorage.getItem(STORAGE_KEYS.ACTIVE_MATCH_ID);
  }

  static setActiveMatchId(id) {
    if (id) {
      localStorage.setItem(STORAGE_KEYS.ACTIVE_MATCH_ID, id);
    } else {
      localStorage.removeItem(STORAGE_KEYS.ACTIVE_MATCH_ID);
    }
  }

  static getTournaments() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.TOURNAMENTS)) || [];
    } catch (e) {
      return [];
    }
  }

  static saveTournaments(tournaments) {
    localStorage.setItem(STORAGE_KEYS.TOURNAMENTS, JSON.stringify(tournaments));
  }

  static getCurrentUser() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.CURRENT_USER)) || {
        id: 'user_admin',
        name: 'Scorer Admin',
        email: 'scorer@cricmaster.pro',
        role: 'Admin' // 'Admin', 'Scorer', 'Viewer'
      };
    } catch (e) {
      return { id: 'user_admin', name: 'Scorer Admin', email: 'scorer@cricmaster.pro', role: 'Admin' };
    }
  }

  static saveCurrentUser(user) {
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
  }

  static exportDatabaseJSON() {
    return JSON.stringify({
      teams: this.getTeams(),
      players: this.getPlayers(),
      matches: this.getMatches(),
      tournaments: this.getTournaments(),
      exportedAt: new Date().toISOString()
    }, null, 2);
  }

  static importDatabaseJSON(jsonString) {
    try {
      const data = JSON.parse(jsonString);
      if (data.teams) this.saveTeams(data.teams);
      if (data.players) this.savePlayers(data.players);
      if (data.matches) this.saveMatches(data.matches);
      if (data.tournaments) this.saveTournaments(data.tournaments);
      return true;
    } catch (e) {
      console.error('Import failed', e);
      return false;
    }
  }

  static resetDatabase() {
    localStorage.clear();
    this.seedDatabase();
  }

  /**
   * Generates realistic initial seed data
   */
  static seedDatabase() {
    const players = [
      // Chennai Warriors (cw_)
      { id: 'p_cw_1', name: 'Ruturaj Gaikwad', teamId: 't_cw', jerseyNumber: 31, role: 'Batsman', battingStyle: 'Right Handed', bowlingStyle: 'Right-arm off break', photo: '🏏', stats: { matches: 45, innings: 45, runs: 1797, highest: '108*', average: 42.78, strikeRate: 137.9, fours: 170, sixes: 73, fifties: 14, hundreds: 2, wickets: 0, bestBowling: '-', economy: 0, catches: 22, runOuts: 4 } },
      { id: 'p_cw_2', name: 'Devon Conway', teamId: 't_cw', jerseyNumber: 88, role: 'Wicketkeeper-batsman', battingStyle: 'Left Handed', bowlingStyle: 'Right-arm medium', photo: '🧤', stats: { matches: 23, innings: 23, runs: 924, highest: '92*', average: 48.63, strikeRate: 141.28, fours: 99, sixes: 34, fifties: 9, hundreds: 0, wickets: 0, bestBowling: '-', economy: 0, catches: 14, runOuts: 2 } },
      { id: 'p_cw_3', name: 'Ajinkya Rahane', teamId: 't_cw', jerseyNumber: 27, role: 'Batsman', battingStyle: 'Right Handed', bowlingStyle: 'Right-arm off break', photo: '🏏', stats: { matches: 165, innings: 154, runs: 4400, highest: '105*', average: 30.55, strikeRate: 123.4, fours: 450, sixes: 98, fifties: 30, hundreds: 2, wickets: 1, bestBowling: '1/5', economy: 7.2, catches: 68, runOuts: 9 } },
      { id: 'p_cw_4', name: 'Shivam Dube', teamId: 't_cw', jerseyNumber: 25, role: 'All-rounder', battingStyle: 'Left Handed', bowlingStyle: 'Right-arm medium', photo: '⚡', stats: { matches: 51, innings: 47, runs: 1106, highest: '95*', average: 29.89, strikeRate: 158.45, fours: 72, sixes: 79, fifties: 6, hundreds: 0, wickets: 5, bestBowling: '2/15', economy: 8.9, catches: 18, runOuts: 1 } },
      { id: 'p_cw_5', name: 'MS Dhoni', teamId: 't_cw', jerseyNumber: 7, role: 'Wicketkeeper', battingStyle: 'Right Handed', bowlingStyle: 'Right-arm medium', photo: '👑', stats: { matches: 250, innings: 218, runs: 5082, highest: '84*', average: 39.09, strikeRate: 135.9, fours: 349, sixes: 239, fifties: 24, hundreds: 0, wickets: 0, bestBowling: '-', economy: 0, catches: 142, runOuts: 41 } },
      { id: 'p_cw_6', name: 'Ravindra Jadeja', teamId: 't_cw', jerseyNumber: 8, role: 'All-rounder', battingStyle: 'Left Handed', bowlingStyle: 'Slow left-arm orthodox', photo: '⚔️', stats: { matches: 226, innings: 171, runs: 2692, highest: '62*', average: 26.39, strikeRate: 128.6, fours: 193, sixes: 98, fifties: 3, hundreds: 0, wickets: 152, bestBowling: '5/16', economy: 7.6, catches: 98, runOuts: 24 } },
      { id: 'p_cw_7', name: 'Moeen Ali', teamId: 't_cw', jerseyNumber: 18, role: 'All-rounder', battingStyle: 'Left Handed', bowlingStyle: 'Right-arm off break', photo: '🎯', stats: { matches: 59, innings: 53, runs: 1034, highest: '93', average: 22.97, strikeRate: 143.0, fours: 90, sixes: 55, fifties: 5, hundreds: 0, wickets: 33, bestBowling: '3/13', economy: 6.9, catches: 21, runOuts: 3 } },
      { id: 'p_cw_8', name: 'Deepak Chahar', teamId: 't_cw', jerseyNumber: 90, role: 'Bowler', battingStyle: 'Right Handed', bowlingStyle: 'Right-arm medium-fast', photo: '🎯', stats: { matches: 73, innings: 20, runs: 80, highest: '39', average: 11.4, strikeRate: 135.5, fours: 4, sixes: 6, fifties: 0, hundreds: 0, wickets: 72, bestBowling: '4/13', economy: 7.9, catches: 15, runOuts: 2 } },
      { id: 'p_cw_9', name: 'Shardul Thakur', teamId: 't_cw', jerseyNumber: 54, role: 'Bowler', battingStyle: 'Right Handed', bowlingStyle: 'Right-arm fast-medium', photo: '🔥', stats: { matches: 86, innings: 38, runs: 286, highest: '68', average: 12.4, strikeRate: 140.1, fours: 25, sixes: 14, fifties: 1, hundreds: 0, wickets: 89, bestBowling: '4/36', economy: 9.1, catches: 27, runOuts: 3 } },
      { id: 'p_cw_10', name: 'Matheesha Pathirana', teamId: 't_cw', jerseyNumber: 99, role: 'Bowler', battingStyle: 'Right Handed', bowlingStyle: 'Right-arm fast (slinger)', photo: '⚡', stats: { matches: 14, innings: 1, runs: 4, highest: '4*', average: 0, strikeRate: 100, fours: 0, sixes: 0, fifties: 0, hundreds: 0, wickets: 21, bestBowling: '3/15', economy: 7.8, catches: 3, runOuts: 0 } },
      { id: 'p_cw_11', name: 'Arjun Deshpande', teamId: 't_cw', jerseyNumber: 42, role: 'Bowler', battingStyle: 'Left Handed', bowlingStyle: 'Left-arm fast-medium', photo: '🎯', stats: { matches: 12, innings: 3, runs: 15, highest: '8*', average: 7.5, strikeRate: 90, fours: 1, sixes: 0, fifties: 0, hundreds: 0, wickets: 16, bestBowling: '3/24', economy: 8.2, catches: 4, runOuts: 1 } },

      // Bengaluru Kings (bk_)
      { id: 'p_bk_1', name: 'Faf du Plessis', teamId: 't_bk', jerseyNumber: 13, role: 'Batsman', battingStyle: 'Right Handed', bowlingStyle: 'Right-arm leg break', photo: '🏏', stats: { matches: 130, innings: 123, runs: 4133, highest: '96', average: 36.9, strikeRate: 134.1, fours: 374, sixes: 145, fifties: 33, hundreds: 0, wickets: 0, bestBowling: '-', economy: 0, catches: 72, runOuts: 8 } },
      { id: 'p_bk_2', name: 'Virat Kohli', teamId: 't_bk', jerseyNumber: 18, role: 'Batsman', battingStyle: 'Right Handed', bowlingStyle: 'Right-arm medium', photo: '🔥', stats: { matches: 237, innings: 229, runs: 7263, highest: '113', average: 37.24, strikeRate: 130.0, fours: 643, sixes: 234, fifties: 50, hundreds: 7, wickets: 4, bestBowling: '2/25', economy: 8.8, catches: 106, runOuts: 19 } },
      { id: 'p_bk_3', name: 'Rajat Patidar', teamId: 't_bk', jerseyNumber: 87, role: 'Batsman', battingStyle: 'Right Handed', bowlingStyle: 'Right-arm off break', photo: '🏏', stats: { matches: 24, innings: 23, runs: 799, highest: '112*', average: 39.95, strikeRate: 154.2, fours: 65, sixes: 46, fifties: 5, hundreds: 1, wickets: 0, bestBowling: '-', economy: 0, catches: 11, runOuts: 1 } },
      { id: 'p_bk_4', name: 'Glenn Maxwell', teamId: 't_bk', jerseyNumber: 32, role: 'All-rounder', battingStyle: 'Right Handed', bowlingStyle: 'Right-arm off break', photo: '💥', stats: { matches: 124, innings: 120, runs: 2719, highest: '95', average: 26.14, strikeRate: 157.6, fours: 226, sixes: 158, fifties: 18, hundreds: 0, wickets: 31, bestBowling: '2/15', economy: 8.3, catches: 44, runOuts: 7 } },
      { id: 'p_bk_5', name: 'KL Rahul', teamId: 't_bk', jerseyNumber: 1, role: 'Wicketkeeper-batsman', battingStyle: 'Right Handed', bowlingStyle: 'Right-arm medium', photo: '🧤', stats: { matches: 118, innings: 109, runs: 4163, highest: '132*', average: 46.77, strikeRate: 134.4, fours: 355, sixes: 168, fifties: 33, hundreds: 4, wickets: 0, bestBowling: '-', economy: 0, catches: 60, runOuts: 12 } },
      { id: 'p_bk_6', name: 'Dinesh Karthik', teamId: 't_bk', jerseyNumber: 19, role: 'Wicketkeeper', battingStyle: 'Right Handed', bowlingStyle: 'Right-arm off break', photo: '⚡', stats: { matches: 242, innings: 221, runs: 4516, highest: '97*', average: 25.8, strikeRate: 132.7, fours: 439, sixes: 139, fifties: 20, hundreds: 0, wickets: 0, bestBowling: '-', economy: 0, catches: 133, runOuts: 34 } },
      { id: 'p_bk_7', name: 'Cameron Green', teamId: 't_bk', jerseyNumber: 45, role: 'All-rounder', battingStyle: 'Right Handed', bowlingStyle: 'Right-arm fast', photo: '⚡', stats: { matches: 29, innings: 28, runs: 707, highest: '100*', average: 35.35, strikeRate: 152.0, fours: 62, sixes: 34, fifties: 3, hundreds: 1, wickets: 16, bestBowling: '2/12', economy: 8.7, catches: 15, runOuts: 2 } },
      { id: 'p_bk_8', name: 'Mohammed Siraj', teamId: 't_bk', jerseyNumber: 73, role: 'Bowler', battingStyle: 'Right Handed', bowlingStyle: 'Right-arm fast', photo: '🎯', stats: { matches: 79, innings: 21, runs: 85, highest: '14*', average: 7.0, strikeRate: 88.5, fours: 7, sixes: 3, fifties: 0, hundreds: 0, wickets: 78, bestBowling: '4/21', economy: 8.5, catches: 18, runOuts: 1 } },
      { id: 'p_bk_9', name: 'Lockie Ferguson', teamId: 't_bk', jerseyNumber: 69, role: 'Bowler', battingStyle: 'Right Handed', bowlingStyle: 'Right-arm fast', photo: '🔥', stats: { matches: 38, innings: 8, runs: 48, highest: '19', average: 12.0, strikeRate: 126.3, fours: 3, sixes: 2, fifties: 0, hundreds: 0, wickets: 46, bestBowling: '4/28', economy: 8.6, catches: 9, runOuts: 0 } },
      { id: 'p_bk_10', name: 'Yuzvendra Chahal', teamId: 't_bk', jerseyNumber: 3, role: 'Bowler', battingStyle: 'Right Handed', bowlingStyle: 'Right-arm leg break', photo: '🧙‍♂️', stats: { matches: 145, innings: 24, runs: 37, highest: '8*', average: 4.6, strikeRate: 48.0, fours: 1, sixes: 0, fifties: 0, hundreds: 0, wickets: 187, bestBowling: '5/40', economy: 7.6, catches: 30, runOuts: 5 } },
      { id: 'p_bk_11', name: 'Yash Dayal', teamId: 't_bk', jerseyNumber: 48, role: 'Bowler', battingStyle: 'Left Handed', bowlingStyle: 'Left-arm fast-medium', photo: '🎯', stats: { matches: 28, innings: 4, runs: 12, highest: '6*', average: 6.0, strikeRate: 75.0, fours: 0, sixes: 0, fifties: 0, hundreds: 0, wickets: 28, bestBowling: '3/20', economy: 8.9, catches: 6, runOuts: 1 } },

      // Mumbai Titans (mt_)
      { id: 'p_mt_1', name: 'Rohit Sharma', teamId: 't_mt', jerseyNumber: 45, role: 'Batsman', battingStyle: 'Right Handed', bowlingStyle: 'Right-arm off break', photo: '🏏', stats: { matches: 243, innings: 238, runs: 6211, highest: '109*', average: 29.57, strikeRate: 130.0, fours: 554, sixes: 257, fifties: 42, hundreds: 1, wickets: 15, bestBowling: '4/6', economy: 7.9, catches: 98, runOuts: 14 } },
      { id: 'p_mt_2', name: 'Ishan Kishan', teamId: 't_mt', jerseyNumber: 23, role: 'Wicketkeeper-batsman', battingStyle: 'Left Handed', bowlingStyle: 'Right-arm leg break', photo: '🧤', stats: { matches: 91, innings: 85, runs: 2324, highest: '99', average: 29.41, strikeRate: 134.2, fours: 220, sixes: 103, fifties: 15, hundreds: 0, wickets: 0, bestBowling: '-', economy: 0, catches: 48, runOuts: 11 } },
      { id: 'p_mt_3', name: 'Suryakumar Yadav', teamId: 't_mt', jerseyNumber: 63, role: 'Batsman', battingStyle: 'Right Handed', bowlingStyle: 'Right-arm medium', photo: '🔥', stats: { matches: 139, innings: 124, runs: 3249, highest: '103*', average: 32.16, strikeRate: 143.3, fours: 349, sixes: 112, fifties: 21, hundreds: 1, wickets: 0, bestBowling: '-', economy: 0, catches: 68, runOuts: 7 } },
      { id: 'p_mt_4', name: 'Tilak Varma', teamId: 't_mt', jerseyNumber: 9, role: 'Batsman', battingStyle: 'Left Handed', bowlingStyle: 'Right-arm off break', photo: '🏏', stats: { matches: 25, innings: 25, runs: 740, highest: '84*', average: 38.94, strikeRate: 144.5, fours: 55, sixes: 39, fifties: 3, hundreds: 0, wickets: 0, bestBowling: '-', economy: 0, catches: 14, runOuts: 1 } },
      { id: 'p_mt_5', name: 'Hardik Pandya', teamId: 't_mt', jerseyNumber: 33, role: 'All-rounder', battingStyle: 'Right Handed', bowlingStyle: 'Right-arm fast-medium', photo: '⚡', stats: { matches: 123, innings: 115, runs: 2309, highest: '91', average: 30.38, strikeRate: 145.8, fours: 172, sixes: 125, fifties: 10, hundreds: 0, wickets: 53, bestBowling: '3/17', economy: 8.8, catches: 63, runOuts: 10 } },
      { id: 'p_mt_6', name: 'Tim David', teamId: 't_mt', jerseyNumber: 8, role: 'Batsman', battingStyle: 'Right Handed', bowlingStyle: 'Right-arm off break', photo: '💥', stats: { matches: 25, innings: 23, runs: 418, highest: '46', average: 32.15, strikeRate: 177.8, fours: 25, sixes: 34, fifties: 0, hundreds: 0, wickets: 0, bestBowling: '-', economy: 0, catches: 16, runOuts: 2 } },
      { id: 'p_mt_7', name: 'Romario Shepherd', teamId: 't_mt', jerseyNumber: 17, role: 'All-rounder', battingStyle: 'Right Handed', bowlingStyle: 'Right-arm fast-medium', photo: '⚡', stats: { matches: 10, innings: 8, runs: 115, highest: '39*', average: 28.75, strikeRate: 212.9, fours: 7, sixes: 11, fifties: 0, hundreds: 0, wickets: 7, bestBowling: '2/22', economy: 9.4, catches: 5, runOuts: 0 } },
      { id: 'p_mt_8', name: 'Jasprit Bumrah', teamId: 't_mt', jerseyNumber: 93, role: 'Bowler', battingStyle: 'Right Handed', bowlingStyle: 'Right-arm fast', photo: '🎯', stats: { matches: 120, innings: 25, runs: 56, highest: '16*', average: 8.0, strikeRate: 101.8, fours: 4, sixes: 1, fifties: 0, hundreds: 0, wickets: 145, bestBowling: '5/10', economy: 7.3, catches: 22, runOuts: 3 } },
      { id: 'p_mt_9', name: 'Gerald Coetzee', teamId: 't_mt', jerseyNumber: 62, role: 'Bowler', battingStyle: 'Right Handed', bowlingStyle: 'Right-arm fast', photo: '🔥', stats: { matches: 10, innings: 4, runs: 32, highest: '14', average: 10.6, strikeRate: 133.3, fours: 3, sixes: 2, fifties: 0, hundreds: 0, wickets: 13, bestBowling: '4/34', economy: 9.8, catches: 4, runOuts: 0 } },
      { id: 'p_mt_10', name: 'Piyush Chawla', teamId: 't_mt', jerseyNumber: 11, role: 'Bowler', battingStyle: 'Left Handed', bowlingStyle: 'Right-arm leg break', photo: '🧙‍♂️', stats: { matches: 181, innings: 87, runs: 609, highest: '24*', average: 11.7, strikeRate: 111.9, fours: 54, sixes: 18, fifties: 0, hundreds: 0, wickets: 179, bestBowling: '4/17', economy: 7.9, catches: 40, runOuts: 7 } },
      { id: 'p_mt_11', name: 'Nuwan Thushara', teamId: 't_mt', jerseyNumber: 5, role: 'Bowler', battingStyle: 'Right Handed', bowlingStyle: 'Right-arm fast (slinger)', photo: '⚡', stats: { matches: 7, innings: 1, runs: 0, highest: '0*', average: 0, strikeRate: 0, fours: 0, sixes: 0, fifties: 0, hundreds: 0, wickets: 8, bestBowling: '3/13', economy: 8.5, catches: 1, runOuts: 0 } },

      // Delhi Royals (dr_)
      { id: 'p_dr_1', name: 'David Warner', teamId: 't_dr', jerseyNumber: 31, role: 'Batsman', battingStyle: 'Left Handed', bowlingStyle: 'Right-arm leg break', photo: '🏏', stats: { matches: 176, innings: 176, runs: 6397, highest: '126', average: 41.53, strikeRate: 139.9, fours: 646, sixes: 226, fifties: 61, hundreds: 4, wickets: 0, bestBowling: '-', economy: 0, catches: 81, runOuts: 11 } },
      { id: 'p_dr_2', name: 'Prithvi Shaw', teamId: 't_dr', jerseyNumber: 100, role: 'Batsman', battingStyle: 'Right Handed', bowlingStyle: 'Right-arm off break', photo: '🏏', stats: { matches: 71, innings: 71, runs: 1892, highest: '99', average: 26.64, strikeRate: 147.4, fours: 228, sixes: 58, fifties: 14, hundreds: 0, wickets: 0, bestBowling: '-', economy: 0, catches: 19, runOuts: 3 } },
      { id: 'p_dr_3', name: 'Rishabh Pant', teamId: 't_dr', jerseyNumber: 17, role: 'Wicketkeeper', battingStyle: 'Left Handed', bowlingStyle: 'Right-arm medium', photo: '🧤', stats: { matches: 98, innings: 97, runs: 2838, highest: '128*', average: 34.6, strikeRate: 147.9, fours: 260, sixes: 129, fifties: 15, hundreds: 1, wickets: 0, bestBowling: '-', economy: 0, catches: 64, runOuts: 18 } },
      { id: 'p_dr_4', name: 'Tristan Stubbs', teamId: 't_dr', jerseyNumber: 84, role: 'Batsman', battingStyle: 'Right Handed', bowlingStyle: 'Right-arm off break', photo: '💥', stats: { matches: 16, innings: 14, runs: 378, highest: '71*', average: 54.0, strikeRate: 190.9, fours: 24, sixes: 26, fifties: 3, hundreds: 0, wickets: 3, bestBowling: '2/11', economy: 7.2, catches: 9, runOuts: 1 } },
      { id: 'p_dr_5', name: 'Axar Patel', teamId: 't_dr', jerseyNumber: 20, role: 'All-rounder', battingStyle: 'Left Handed', bowlingStyle: 'Slow left-arm orthodox', photo: '⚔️', stats: { matches: 136, innings: 98, runs: 1418, highest: '54', average: 20.85, strikeRate: 130.8, fours: 95, sixes: 67, fifties: 2, hundreds: 0, wickets: 112, bestBowling: '4/21', economy: 7.2, catches: 51, runOuts: 8 } },
      { id: 'p_dr_6', name: 'Abishek Porel', teamId: 't_dr', jerseyNumber: 4, role: 'Wicketkeeper-batsman', battingStyle: 'Left Handed', bowlingStyle: 'Right-arm off break', photo: '🏏', stats: { matches: 18, innings: 14, runs: 360, highest: '65', average: 32.72, strikeRate: 159.2, fours: 41, sixes: 14, fifties: 2, hundreds: 0, wickets: 0, bestBowling: '-', economy: 0, catches: 7, runOuts: 0 } },
      { id: 'p_dr_7', name: 'Mitchell Marsh', teamId: 't_dr', jerseyNumber: 8, role: 'All-rounder', battingStyle: 'Right Handed', bowlingStyle: 'Right-arm fast-medium', photo: '⚡', stats: { matches: 42, innings: 38, runs: 666, highest: '89', average: 20.18, strikeRate: 125.1, fours: 51, sixes: 34, fifties: 3, hundreds: 0, wickets: 37, bestBowling: '4/25', economy: 8.5, catches: 14, runOuts: 2 } },
      { id: 'p_dr_8', name: 'Kuldeep Yadav', teamId: 't_dr', jerseyNumber: 23, role: 'Bowler', battingStyle: 'Left Handed', bowlingStyle: 'Left-arm wrist spin', photo: '🧙‍♂️', stats: { matches: 73, innings: 26, runs: 125, highest: '16*', average: 8.92, strikeRate: 75.0, fours: 7, sixes: 3, fifties: 0, hundreds: 0, wickets: 87, bestBowling: '4/14', economy: 8.1, catches: 18, runOuts: 2 } },
      { id: 'p_dr_9', name: 'Khaleel Ahmed', teamId: 't_dr', jerseyNumber: 71, role: 'Bowler', battingStyle: 'Right Handed', bowlingStyle: 'Left-arm fast-medium', photo: '🎯', stats: { matches: 43, innings: 5, runs: 4, highest: '3*', average: 2.0, strikeRate: 44.4, fours: 0, sixes: 0, fifties: 0, hundreds: 0, wickets: 57, bestBowling: '3/21', economy: 8.8, catches: 9, runOuts: 1 } },
      { id: 'p_dr_10', name: 'Anrich Nortje', teamId: 't_dr', jerseyNumber: 2, role: 'Bowler', battingStyle: 'Right Handed', bowlingStyle: 'Right-arm fast', photo: '🔥', stats: { matches: 40, innings: 12, runs: 45, highest: '23*', average: 7.5, strikeRate: 112.5, fours: 4, sixes: 1, fifties: 0, hundreds: 0, wickets: 53, bestBowling: '3/33', economy: 8.9, catches: 11, runOuts: 1 } },
      { id: 'p_dr_11', name: 'Mukesh Kumar', teamId: 't_dr', jerseyNumber: 49, role: 'Bowler', battingStyle: 'Right Handed', bowlingStyle: 'Right-arm fast-medium', photo: '🎯', stats: { matches: 20, innings: 3, runs: 10, highest: '7*', average: 10.0, strikeRate: 125.0, fours: 1, sixes: 0, fifties: 0, hundreds: 0, wickets: 24, bestBowling: '3/14', economy: 10.2, catches: 5, runOuts: 0 } }
    ];

    const teams = [
      {
        id: 't_cw',
        name: 'Chennai Warriors',
        shortName: 'CW',
        logo: '🦁',
        primaryColor: '#f59e0b',
        coach: 'Stephen Fleming',
        country: 'India',
        captainId: 'p_cw_1',
        viceCaptainId: 'p_cw_6',
        wicketkeeperId: 'p_cw_5',
        playerIds: players.filter(p => p.teamId === 't_cw').map(p => p.id),
        stats: { matches: 14, wins: 9, losses: 5, ties: 0, totalRuns: 2450, highestScore: 226, lowestScore: 133 }
      },
      {
        id: 't_bk',
        name: 'Bengaluru Kings',
        shortName: 'BK',
        logo: '👑',
        primaryColor: '#ef4444',
        coach: 'Andy Flower',
        country: 'India',
        captainId: 'p_bk_1',
        viceCaptainId: 'p_bk_2',
        wicketkeeperId: 'p_bk_6',
        playerIds: players.filter(p => p.teamId === 't_bk').map(p => p.id),
        stats: { matches: 14, wins: 8, losses: 6, ties: 0, totalRuns: 2510, highestScore: 241, lowestScore: 120 }
      },
      {
        id: 't_mt',
        name: 'Mumbai Titans',
        shortName: 'MT',
        logo: '⚡',
        primaryColor: '#3b82f6',
        coach: 'Mark Boucher',
        country: 'India',
        captainId: 'p_mt_1',
        viceCaptainId: 'p_mt_5',
        wicketkeeperId: 'p_mt_2',
        playerIds: players.filter(p => p.teamId === 't_mt').map(p => p.id),
        stats: { matches: 14, wins: 7, losses: 7, ties: 0, totalRuns: 2390, highestScore: 234, lowestScore: 125 }
      },
      {
        id: 't_dr',
        name: 'Delhi Royals',
        shortName: 'DR',
        logo: '🐅',
        primaryColor: '#10b981',
        coach: 'Ricky Ponting',
        country: 'India',
        captainId: 'p_dr_3',
        viceCaptainId: 'p_dr_5',
        wicketkeeperId: 'p_dr_3',
        playerIds: players.filter(p => p.teamId === 't_dr').map(p => p.id),
        stats: { matches: 14, wins: 6, losses: 8, ties: 0, totalRuns: 2310, highestScore: 221, lowestScore: 110 }
      }
    ];

    // Build Live Match: CW vs BK, 20 overs, CW scored 175/6, BK is 142/4 at 17.3 overs chasing 176
    const liveMatch = {
      id: 'm_live_101',
      name: 'Premier League Match 18',
      tournamentId: 'tourn_2026_1',
      tournamentName: 'Premier Cricket League 2026',
      date: '2026-08-16',
      venue: 'M. Chinnaswamy Stadium, Bengaluru',
      format: 'T20',
      totalOvers: 20,
      ballType: 'White Kookaburra',
      status: 'INNINGS_2', // live in progress
      teamA: teams[0], // Chennai Warriors
      teamB: teams[1], // Bengaluru Kings
      teamAPlayingXI: players.filter(p => p.teamId === 't_cw').map(p => p.id),
      teamBPlayingXI: players.filter(p => p.teamId === 't_bk').map(p => p.id),
      teamACaptainId: 'p_cw_1',
      teamAViceCaptainId: 'p_cw_6',
      teamAWicketkeeperId: 'p_cw_5',
      teamBCaptainId: 'p_bk_1',
      teamBViceCaptainId: 'p_bk_2',
      teamBWicketkeeperId: 'p_bk_6',
      tossWinner: 't_bk',
      tossDecision: 'Bowl', // BK chose to bowl -> CW batted first
      innings1: {
        inningsNumber: 1,
        battingTeamId: 't_cw',
        battingTeamName: 'Chennai Warriors',
        battingTeamShort: 'CW',
        bowlingTeamId: 't_bk',
        bowlingTeamName: 'Bengaluru Kings',
        bowlingTeamShort: 'BK',
        target: null,
        totalRuns: 175,
        wickets: 6,
        legalBalls: 120,
        totalOvers: 20,
        maxLegalBalls: 120,
        status: 'COMPLETED',
        batsmen: {
          'p_cw_1': { playerId: 'p_cw_1', name: 'Ruturaj Gaikwad', runs: 62, balls: 44, fours: 7, sixes: 2, dismissal: 'c Kohli b Siraj', isOut: true, strikeRate: 140.91, battingOrder: 1 },
          'p_cw_2': { playerId: 'p_cw_2', name: 'Devon Conway', runs: 38, balls: 28, fours: 4, sixes: 1, dismissal: 'c Karthik b Ferguson', isOut: true, strikeRate: 135.71, battingOrder: 2 },
          'p_cw_3': { playerId: 'p_cw_3', name: 'Ajinkya Rahane', runs: 15, balls: 11, fours: 2, sixes: 0, dismissal: 'lbw b Chahal', isOut: true, strikeRate: 136.36, battingOrder: 3 },
          'p_cw_4': { playerId: 'p_cw_4', name: 'Shivam Dube', runs: 34, balls: 20, fours: 1, sixes: 3, dismissal: 'c Maxwell b Dayal', isOut: true, strikeRate: 170.0, battingOrder: 4 },
          'p_cw_5': { playerId: 'p_cw_5', name: 'MS Dhoni', runs: 16, balls: 9, fours: 1, sixes: 1, dismissal: 'not out', isOut: false, strikeRate: 177.78, battingOrder: 5 },
          'p_cw_6': { playerId: 'p_cw_6', name: 'Ravindra Jadeja', runs: 4, balls: 5, fours: 0, sixes: 0, dismissal: 'run out (Siraj)', isOut: true, strikeRate: 80.0, battingOrder: 6 },
          'p_cw_7': { playerId: 'p_cw_7', name: 'Moeen Ali', runs: 2, balls: 3, fours: 0, sixes: 0, dismissal: 'b Siraj', isOut: true, strikeRate: 66.67, battingOrder: 7 }
        },
        bowlers: {
          'p_bk_8': { playerId: 'p_bk_8', name: 'Mohammed Siraj', legalBalls: 24, maidens: 0, runs: 34, wickets: 2, wides: 1, noBalls: 0, economy: 8.50, dots: 10 },
          'p_bk_11': { playerId: 'p_bk_11', name: 'Yash Dayal', legalBalls: 24, maidens: 0, runs: 38, wickets: 1, wides: 2, noBalls: 1, economy: 9.50, dots: 8 },
          'p_bk_9': { playerId: 'p_bk_9', name: 'Lockie Ferguson', legalBalls: 24, maidens: 0, runs: 39, wickets: 1, wides: 0, noBalls: 0, economy: 9.75, dots: 7 },
          'p_bk_10': { playerId: 'p_bk_10', name: 'Yuzvendra Chahal', legalBalls: 24, maidens: 0, runs: 29, wickets: 1, wides: 0, noBalls: 0, economy: 7.25, dots: 11 },
          'p_bk_4': { playerId: 'p_bk_4', name: 'Glenn Maxwell', legalBalls: 24, maidens: 0, runs: 31, wickets: 0, wides: 1, noBalls: 0, economy: 7.75, dots: 9 }
        },
        extras: { wides: 4, noBalls: 1, byes: 0, legByes: 2, penalties: 0, total: 7 },
        fallOfWickets: [
          { wicketNumber: 1, score: 72, batsmanId: 'p_cw_2', batsmanName: 'Devon Conway', overs: '8.2', legalBalls: 50 },
          { wicketNumber: 2, score: 98, batsmanId: 'p_cw_3', batsmanName: 'Ajinkya Rahane', overs: '11.4', legalBalls: 70 },
          { wicketNumber: 3, score: 125, batsmanId: 'p_cw_1', batsmanName: 'Ruturaj Gaikwad', overs: '14.5', legalBalls: 89 },
          { wicketNumber: 4, score: 148, batsmanId: 'p_cw_4', batsmanName: 'Shivam Dube', overs: '17.2', legalBalls: 104 },
          { wicketNumber: 5, score: 161, batsmanId: 'p_cw_6', batsmanName: 'Ravindra Jadeja', overs: '18.4', legalBalls: 112 },
          { wicketNumber: 6, score: 168, batsmanId: 'p_cw_7', batsmanName: 'Moeen Ali', overs: '19.2', legalBalls: 116 }
        ],
        partnerships: [
          { wicketNumber: 1, batsman1Name: 'Ruturaj Gaikwad', batsman2Name: 'Devon Conway', runs: 72, balls: 50, fours: 8, sixes: 2 },
          { wicketNumber: 2, batsman1Name: 'Ruturaj Gaikwad', batsman2Name: 'Ajinkya Rahane', runs: 26, balls: 20, fours: 3, sixes: 0 },
          { wicketNumber: 3, batsman1Name: 'Ruturaj Gaikwad', batsman2Name: 'Shivam Dube', runs: 27, balls: 19, fours: 2, sixes: 1 },
          { wicketNumber: 4, batsman1Name: 'Shivam Dube', batsman2Name: 'MS Dhoni', runs: 23, balls: 15, fours: 1, sixes: 2 }
        ],
        overs: []
      },
      innings2: {
        inningsNumber: 2,
        battingTeamId: 't_bk',
        battingTeamName: 'Bengaluru Kings',
        battingTeamShort: 'BK',
        bowlingTeamId: 't_cw',
        bowlingTeamName: 'Chennai Warriors',
        bowlingTeamShort: 'CW',
        target: 176,
        totalRuns: 142,
        wickets: 4,
        legalBalls: 105, // 17.3 overs = 17 * 6 + 3 = 105 legal balls
        totalOvers: 20,
        maxLegalBalls: 120,
        status: 'IN_PROGRESS',
        strikerId: 'p_bk_5', // KL Rahul
        nonStrikerId: 'p_bk_6', // Dinesh Karthik
        currentBowlerId: 'p_cw_11', // Arjun Deshpande
        lastBowlerId: 'p_cw_10', // Matheesha Pathirana
        batsmen: {
          'p_bk_1': { playerId: 'p_bk_1', name: 'Faf du Plessis', runs: 21, balls: 16, fours: 3, sixes: 0, dismissal: 'c Gaikwad b Chahar', isOut: true, strikeRate: 131.25, battingOrder: 1 },
          'p_bk_2': { playerId: 'p_bk_2', name: 'Virat Kohli', runs: 32, balls: 25, fours: 3, sixes: 1, dismissal: 'c Dhoni b Jadeja', isOut: true, strikeRate: 128.00, battingOrder: 2 },
          'p_bk_3': { playerId: 'p_bk_3', name: 'Rajat Patidar', runs: 5, balls: 6, fours: 0, sixes: 0, dismissal: 'b Pathirana', isOut: true, strikeRate: 83.33, battingOrder: 3 },
          'p_bk_4': { playerId: 'p_bk_4', name: 'Glenn Maxwell', runs: 2, balls: 4, fours: 0, sixes: 0, dismissal: 'c & b Arjun Deshpande', isOut: true, strikeRate: 50.00, battingOrder: 4 },
          'p_bk_5': { playerId: 'p_bk_5', name: 'KL Rahul', runs: 58, balls: 39, fours: 5, sixes: 3, dismissal: 'not out', isOut: false, strikeRate: 148.72, battingOrder: 5 },
          'p_bk_6': { playerId: 'p_bk_6', name: 'Dinesh Karthik', runs: 24, balls: 17, fours: 2, sixes: 1, dismissal: 'not out', isOut: false, strikeRate: 141.18, battingOrder: 6 }
        },
        bowlers: {
          'p_cw_8': { playerId: 'p_cw_8', name: 'Deepak Chahar', legalBalls: 24, maidens: 0, runs: 28, wickets: 1, wides: 1, noBalls: 0, economy: 7.00, dots: 11 },
          'p_cw_6': { playerId: 'p_cw_6', name: 'Ravindra Jadeja', legalBalls: 24, maidens: 0, runs: 30, wickets: 1, wides: 0, noBalls: 0, economy: 7.50, dots: 9 },
          'p_cw_7': { playerId: 'p_cw_7', name: 'Moeen Ali', legalBalls: 18, maidens: 0, runs: 24, wickets: 0, wides: 0, noBalls: 0, economy: 8.00, dots: 6 },
          'p_cw_10': { playerId: 'p_cw_10', name: 'Matheesha Pathirana', legalBalls: 18, maidens: 0, runs: 27, wickets: 1, wides: 1, noBalls: 0, economy: 9.00, dots: 7 },
          'p_cw_11': { playerId: 'p_cw_11', name: 'Arjun Deshpande', legalBalls: 21, maidens: 0, runs: 31, wickets: 2, wides: 1, noBalls: 0, economy: 8.86, dots: 8 }
        },
        extras: { wides: 3, noBalls: 0, byes: 0, legByes: 2, penalties: 0, total: 5 },
        currentPartnership: {
          batsman1Id: 'p_bk_5',
          batsman2Id: 'p_bk_6',
          runs: 54,
          balls: 36,
          fours: 4,
          sixes: 2,
          startTime: Date.now() - 1000 * 60 * 20
        },
        fallOfWickets: [
          { wicketNumber: 1, score: 32, batsmanId: 'p_bk_1', batsmanName: 'Faf du Plessis', overs: '3.5', legalBalls: 23 },
          { wicketNumber: 2, score: 68, batsmanId: 'p_bk_2', batsmanName: 'Virat Kohli', overs: '8.2', legalBalls: 50 },
          { wicketNumber: 3, score: 79, batsmanId: 'p_bk_3', batsmanName: 'Rajat Patidar', overs: '10.1', legalBalls: 61 },
          { wicketNumber: 4, score: 88, batsmanId: 'p_bk_4', batsmanName: 'Glenn Maxwell', overs: '11.3', legalBalls: 69 }
        ],
        partnerships: [
          { wicketNumber: 1, batsman1Name: 'Faf du Plessis', batsman2Name: 'Virat Kohli', runs: 32, balls: 23, fours: 4, sixes: 0 },
          { wicketNumber: 2, batsman1Name: 'Virat Kohli', batsman2Name: 'KL Rahul', runs: 36, balls: 27, fours: 3, sixes: 1 },
          { wicketNumber: 3, batsman1Name: 'KL Rahul', batsman2Name: 'Rajat Patidar', runs: 11, balls: 11, fours: 1, sixes: 0 },
          { wicketNumber: 4, batsman1Name: 'KL Rahul', batsman2Name: 'Glenn Maxwell', runs: 9, balls: 8, fours: 0, sixes: 1 }
        ],
        currentOver: {
          overNumber: 17,
          bowlerId: 'p_cw_11',
          balls: [
            { id: 'b_103', isLegal: true, batRuns: 1, extraType: 'None', totalRuns: 1, isWicket: false, commentary: '1 run. Rahul pushes gently down to long-on for a single.' },
            { id: 'b_104', isLegal: true, batRuns: 0, extraType: 'None', totalRuns: 0, isWicket: false, commentary: 'Dot ball. Good bouncer outside off, Karthik lets it pass.' },
            { id: 'b_105', isLegal: true, batRuns: 1, extraType: 'None', totalRuns: 1, isWicket: false, commentary: '1 run. Karthik steers it backward of point.' }
          ],
          runs: 2,
          wickets: 0,
          legalBalls: 3,
          isMaiden: false,
          isComplete: false
        },
        overs: [
          {
            overNumber: 16,
            bowlerId: 'p_cw_10',
            balls: [
              { id: 'b_97', isLegal: true, batRuns: 1, extraType: 'None', totalRuns: 1, isWicket: false, commentary: '1 run to mid-off.' },
              { id: 'b_98', isLegal: true, batRuns: 4, extraType: 'None', totalRuns: 4, isWicket: false, commentary: 'FOUR! Smashed past extra cover!' },
              { id: 'b_99', isLegal: true, batRuns: 0, extraType: 'None', totalRuns: 0, isWicket: false, commentary: 'Dot ball. Yorker dug out.' },
              { id: 'b_100', isLegal: true, batRuns: 0, extraType: 'None', totalRuns: 0, isWicket: true, wicketType: 'Caught', commentary: 'OUT! Caught in deep.' },
              { id: 'b_101', isLegal: true, batRuns: 2, extraType: 'None', totalRuns: 2, isWicket: false, commentary: '2 runs. Quick double.' },
              { id: 'b_102', isLegal: true, batRuns: 6, extraType: 'None', totalRuns: 6, isWicket: false, commentary: 'SIX! Pulled over deep square leg!' }
            ],
            runs: 13,
            wickets: 1,
            legalBalls: 6,
            isMaiden: false,
            isComplete: true
          }
        ],
        balls: [
          { id: 'b_103', timestamp: Date.now() - 45000, overNumber: 17, ballInOver: 1, strikerName: 'KL Rahul', bowlerName: 'Arjun Deshpande', batRuns: 1, extraRuns: 0, extraType: 'None', totalRuns: 1, isLegal: true, isWicket: false, commentary: '1 run. Rahul pushes gently down to long-on for a single.', scoreAfterBall: 141, wicketsAfterBall: 4 },
          { id: 'b_104', timestamp: Date.now() - 30000, overNumber: 17, ballInOver: 2, strikerName: 'Dinesh Karthik', bowlerName: 'Arjun Deshpande', batRuns: 0, extraRuns: 0, extraType: 'None', totalRuns: 0, isLegal: true, isWicket: false, commentary: 'Dot ball. Good bouncer outside off, Karthik lets it pass.', scoreAfterBall: 141, wicketsAfterBall: 4 },
          { id: 'b_105', timestamp: Date.now() - 15000, overNumber: 17, ballInOver: 3, strikerName: 'Dinesh Karthik', bowlerName: 'Arjun Deshpande', batRuns: 1, extraRuns: 0, extraType: 'None', totalRuns: 1, isLegal: true, isWicket: false, commentary: '1 run. Karthik steers it backward of point.', scoreAfterBall: 142, wicketsAfterBall: 4 }
        ]
      }
    };

    // 5 Completed Matches
    const completedMatches = [
      {
        id: 'm_hist_1',
        name: 'League Match 15',
        tournamentId: 'tourn_2026_1',
        tournamentName: 'Premier Cricket League 2026',
        date: '2026-08-14',
        venue: 'Wankhede Stadium, Mumbai',
        format: 'T20',
        totalOvers: 20,
        ballType: 'White Kookaburra',
        status: 'COMPLETED',
        teamA: teams[2], // Mumbai Titans
        teamB: teams[3], // Delhi Royals
        teamAPlayingXI: players.filter(p => p.teamId === 't_mt').map(p => p.id),
        teamBPlayingXI: players.filter(p => p.teamId === 't_dr').map(p => p.id),
        tossWinner: 't_mt',
        tossDecision: 'Bat',
        winnerId: 't_mt',
        winnerName: 'Mumbai Titans',
        resultText: 'Mumbai Titans won by 24 runs',
        innings1: {
          battingTeamName: 'Mumbai Titans',
          totalRuns: 198,
          wickets: 5,
          legalBalls: 120,
          batsmen: {
            'p_mt_1': { playerId: 'p_mt_1', name: 'Rohit Sharma', runs: 68, balls: 42, fours: 8, sixes: 3, dismissal: 'c Warner b Kuldeep', strikeRate: 161.9 },
            'p_mt_3': { playerId: 'p_mt_3', name: 'Suryakumar Yadav', runs: 73, balls: 38, fours: 7, sixes: 4, dismissal: 'c Pant b Nortje', strikeRate: 192.1 }
          },
          bowlers: {
            'p_dr_8': { playerId: 'p_dr_8', name: 'Kuldeep Yadav', legalBalls: 24, maidens: 0, runs: 32, wickets: 2, economy: 8.00 }
          },
          extras: { total: 8 }
        },
        innings2: {
          battingTeamName: 'Delhi Royals',
          target: 199,
          totalRuns: 174,
          wickets: 8,
          legalBalls: 120,
          batsmen: {
            'p_dr_3': { playerId: 'p_dr_3', name: 'Rishabh Pant', runs: 56, balls: 34, fours: 5, sixes: 3, dismissal: 'c David b Bumrah', strikeRate: 164.71 }
          },
          bowlers: {
            'p_mt_8': { playerId: 'p_mt_8', name: 'Jasprit Bumrah', legalBalls: 24, maidens: 1, runs: 18, wickets: 3, economy: 4.50 }
          },
          extras: { total: 6 }
        }
      },
      {
        id: 'm_hist_2',
        name: 'League Match 14',
        tournamentId: 'tourn_2026_1',
        tournamentName: 'Premier Cricket League 2026',
        date: '2026-08-12',
        venue: 'MA Chidambaram Stadium, Chennai',
        format: 'T20',
        totalOvers: 20,
        ballType: 'White Kookaburra',
        status: 'COMPLETED',
        teamA: teams[0], // Chennai Warriors
        teamB: teams[2], // Mumbai Titans
        teamAPlayingXI: players.filter(p => p.teamId === 't_cw').map(p => p.id),
        teamBPlayingXI: players.filter(p => p.teamId === 't_mt').map(p => p.id),
        tossWinner: 't_cw',
        tossDecision: 'Bowl',
        winnerId: 't_cw',
        winnerName: 'Chennai Warriors',
        resultText: 'Chennai Warriors won by 6 wickets (8 balls remaining)',
        innings1: {
          battingTeamName: 'Mumbai Titans',
          totalRuns: 162,
          wickets: 8,
          legalBalls: 120,
          batsmen: {
            'p_mt_5': { playerId: 'p_mt_5', name: 'Hardik Pandya', runs: 45, balls: 28, fours: 3, sixes: 2, dismissal: 'c Dhoni b Jadeja', strikeRate: 160.71 }
          },
          bowlers: {
            'p_cw_6': { playerId: 'p_cw_6', name: 'Ravindra Jadeja', legalBalls: 24, maidens: 0, runs: 22, wickets: 3, economy: 5.50 }
          },
          extras: { total: 5 }
        },
        innings2: {
          battingTeamName: 'Chennai Warriors',
          target: 163,
          totalRuns: 163,
          wickets: 4,
          legalBalls: 112,
          batsmen: {
            'p_cw_1': { playerId: 'p_cw_1', name: 'Ruturaj Gaikwad', runs: 71, balls: 49, fours: 8, sixes: 2, dismissal: 'not out', strikeRate: 144.89 }
          },
          bowlers: {
            'p_mt_8': { playerId: 'p_mt_8', name: 'Jasprit Bumrah', legalBalls: 24, maidens: 0, runs: 24, wickets: 2, economy: 6.00 }
          },
          extras: { total: 4 }
        }
      },
      {
        id: 'm_hist_3',
        name: 'League Match 12',
        tournamentId: 'tourn_2026_1',
        tournamentName: 'Premier Cricket League 2026',
        date: '2026-08-10',
        venue: 'Arun Jaitley Stadium, Delhi',
        format: 'T20',
        totalOvers: 20,
        ballType: 'White Kookaburra',
        status: 'COMPLETED',
        teamA: teams[3], // Delhi Royals
        teamB: teams[1], // Bengaluru Kings
        teamAPlayingXI: players.filter(p => p.teamId === 't_dr').map(p => p.id),
        teamBPlayingXI: players.filter(p => p.teamId === 't_bk').map(p => p.id),
        tossWinner: 't_dr',
        tossDecision: 'Bat',
        winnerId: 't_bk',
        winnerName: 'Bengaluru Kings',
        resultText: 'Bengaluru Kings won by 5 wickets (4 balls remaining)',
        innings1: {
          battingTeamName: 'Delhi Royals',
          totalRuns: 184,
          wickets: 7,
          legalBalls: 120,
          batsmen: {
            'p_dr_1': { playerId: 'p_dr_1', name: 'David Warner', runs: 82, balls: 54, fours: 9, sixes: 3, dismissal: 'c Kohli b Siraj', strikeRate: 151.85 }
          },
          bowlers: {
            'p_bk_8': { playerId: 'p_bk_8', name: 'Mohammed Siraj', legalBalls: 24, maidens: 0, runs: 30, wickets: 3, economy: 7.50 }
          },
          extras: { total: 7 }
        },
        innings2: {
          battingTeamName: 'Bengaluru Kings',
          target: 185,
          totalRuns: 188,
          wickets: 5,
          legalBalls: 116,
          batsmen: {
            'p_bk_2': { playerId: 'p_bk_2', name: 'Virat Kohli', runs: 86, balls: 52, fours: 9, sixes: 3, dismissal: 'not out', strikeRate: 165.38 }
          },
          bowlers: {
            'p_dr_5': { playerId: 'p_dr_5', name: 'Axar Patel', legalBalls: 24, maidens: 0, runs: 28, wickets: 2, economy: 7.00 }
          },
          extras: { total: 6 }
        }
      },
      {
        id: 'm_hist_4',
        name: 'Super Over Thriller Match 9',
        tournamentId: 'tourn_2026_1',
        tournamentName: 'Premier Cricket League 2026',
        date: '2026-08-06',
        venue: 'M. Chinnaswamy Stadium, Bengaluru',
        format: 'T20',
        totalOvers: 20,
        ballType: 'White Kookaburra',
        status: 'COMPLETED',
        teamA: teams[1], // Bengaluru Kings
        teamB: teams[2], // Mumbai Titans
        teamAPlayingXI: players.filter(p => p.teamId === 't_bk').map(p => p.id),
        teamBPlayingXI: players.filter(p => p.teamId === 't_mt').map(p => p.id),
        tossWinner: 't_mt',
        tossDecision: 'Bowl',
        winnerId: 't_bk',
        winnerName: 'Bengaluru Kings',
        resultText: 'Bengaluru Kings won via Super Over (BK 18/0 vs MT 12/1)',
        innings1: {
          battingTeamName: 'Bengaluru Kings',
          totalRuns: 172,
          wickets: 6,
          legalBalls: 120,
          batsmen: {},
          bowlers: {},
          extras: { total: 4 }
        },
        innings2: {
          battingTeamName: 'Mumbai Titans',
          target: 173,
          totalRuns: 172,
          wickets: 7,
          legalBalls: 120,
          batsmen: {},
          bowlers: {},
          extras: { total: 6 }
        }
      },
      {
        id: 'm_hist_5',
        name: 'League Match 6',
        tournamentId: 'tourn_2026_1',
        tournamentName: 'Premier Cricket League 2026',
        date: '2026-08-03',
        venue: 'MA Chidambaram Stadium, Chennai',
        format: 'T20',
        totalOvers: 20,
        ballType: 'White Kookaburra',
        status: 'COMPLETED',
        teamA: teams[0], // Chennai Warriors
        teamB: teams[3], // Delhi Royals
        teamAPlayingXI: players.filter(p => p.teamId === 't_cw').map(p => p.id),
        teamBPlayingXI: players.filter(p => p.teamId === 't_dr').map(p => p.id),
        tossWinner: 't_cw',
        tossDecision: 'Bat',
        winnerId: 't_cw',
        winnerName: 'Chennai Warriors',
        resultText: 'Chennai Warriors won by 42 runs',
        innings1: {
          battingTeamName: 'Chennai Warriors',
          totalRuns: 204,
          wickets: 4,
          legalBalls: 120,
          batsmen: {},
          bowlers: {},
          extras: { total: 8 }
        },
        innings2: {
          battingTeamName: 'Delhi Royals',
          target: 205,
          totalRuns: 162,
          wickets: 9,
          legalBalls: 120,
          batsmen: {},
          bowlers: {},
          extras: { total: 5 }
        }
      }
    ];

    const allMatches = [liveMatch, ...completedMatches];

    const tournaments = [
      {
        id: 'tourn_2026_1',
        name: 'Premier Cricket League 2026',
        format: 'T20',
        overs: 20,
        startDate: '2026-08-01',
        endDate: '2026-08-30',
        teamIds: ['t_cw', 't_bk', 't_mt', 't_dr'],
        standings: [
          { teamId: 't_cw', teamName: 'Chennai Warriors', played: 4, won: 3, lost: 1, tied: 0, nr: 0, points: 6, nrr: '+0.854', runsFor: 716, ballsFaced: 472, runsAgainst: 661, ballsBowled: 480 },
          { teamId: 't_bk', teamName: 'Bengaluru Kings', played: 3, won: 2, lost: 1, tied: 0, nr: 0, points: 4, nrr: '+0.412', runsFor: 548, ballsFaced: 356, runsAgainst: 528, ballsBowled: 360 },
          { teamId: 't_mt', teamName: 'Mumbai Titans', played: 4, won: 2, lost: 2, tied: 0, nr: 0, points: 4, nrr: '+0.115', runsFor: 704, ballsFaced: 480, runsAgainst: 697, ballsBowled: 472 },
          { teamId: 't_dr', teamName: 'Delhi Royals', played: 3, won: 0, lost: 3, tied: 0, nr: 0, points: 0, nrr: '-1.381', runsFor: 520, ballsFaced: 360, runsAgainst: 602, ballsBowled: 356 }
        ]
      }
    ];

    localStorage.setItem(STORAGE_KEYS.PLAYERS, JSON.stringify(players));
    localStorage.setItem(STORAGE_KEYS.TEAMS, JSON.stringify(teams));
    localStorage.setItem(STORAGE_KEYS.MATCHES, JSON.stringify(allMatches));
    localStorage.setItem(STORAGE_KEYS.ACTIVE_MATCH_ID, liveMatch.id);
    localStorage.setItem(STORAGE_KEYS.TOURNAMENTS, JSON.stringify(tournaments));
  }
}

// Global initialization
if (typeof window !== 'undefined') {
  window.StorageManager = StorageManager;
  StorageManager.init();
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = StorageManager;
}
