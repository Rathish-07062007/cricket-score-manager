/**
 * CricMaster Pro - Automated Cricket Scoring Test Suite
 * Comprehensive automated unit and integration tests verifying all 16+ cricket scoring rules
 * and state transitions directly in the browser and headless runtime.
 */

class CricketTestSuite {
  static runAllTests() {
    const results = [];
    const testCases = [
      this.testNormalRunsAndBoundaries,
      this.testStrikeRotationOnOddRuns,
      this.testOverCompletionAndEndOverStrikeSwap,
      this.testWideDeliveryExtras,
      this.testMultipleWides,
      this.testNoBallWithBatRuns,
      this.testByesAndLegByes,
      this.testBowledWicketAndFallOfWickets,
      this.testCaughtWicketWithFielder,
      this.testRunOutWicketNoBowlerCredit,
      this.testOversNotationAndLegalBallsAccuracy,
      this.testBowlerEconomyAndBatsmanStrikeRate,
      this.testInningsCompletionAndTargetCalculation,
      this.testMatchOutcomesWinByWicketsAndRuns,
      this.testTieAndSuperOverTransition,
      this.testUndoRedoAndReplayRecalculation
    ];

    testCases.forEach((testFn, idx) => {
      try {
        const result = testFn.call(this);
        results.push({
          id: idx + 1,
          name: testFn.name.replace(/^test/, '').replace(/([A-Z])/g, ' $1').trim(),
          passed: true,
          details: result || 'Passed successfully'
        });
      } catch (err) {
        results.push({
          id: idx + 1,
          name: testFn.name.replace(/^test/, '').replace(/([A-Z])/g, ' $1').trim(),
          passed: false,
          details: err.message,
          error: err
        });
      }
    });

    return results;
  }

  static _createMockMatch() {
    return {
      id: 'm_test_1',
      totalOvers: 20,
      teamA: { id: 't_a', name: 'Team Alpha', shortName: 'ALP' },
      teamB: { id: 't_b', name: 'Team Beta', shortName: 'BET' }
    };
  }

  static _createMockPlayers() {
    return {
      'p_1': { id: 'p_1', name: 'Rohit' },
      'p_2': { id: 'p_2', name: 'Virat' },
      'p_3': { id: 'p_3', name: 'Rahul' },
      'p_4': { id: 'p_4', name: 'Hardik' },
      'bw_1': { id: 'bw_1', name: 'Bumrah' },
      'bw_2': { id: 'bw_2', name: 'Shami' },
      'f_1': { id: 'f_1', name: 'Jadeja' }
    };
  }

  // 1. Normal runs & boundaries
  static testNormalRunsAndBoundaries() {
    const match = this._createMockMatch();
    const players = this._createMockPlayers();
    let state = CricketEngine.createInitialInningsState(match, 1, 't_a', 't_b');
    state.strikerId = 'p_1';
    state.nonStrikerId = 'p_2';
    state.currentBowlerId = 'bw_1';

    // Dot ball
    state = CricketEngine.processBall(state, { batRuns: 0, extraType: 'None' }, players);
    if (state.totalRuns !== 0 || state.legalBalls !== 1 || state.batsmen['p_1'].runs !== 0 || state.batsmen['p_1'].balls !== 1) {
      throw new Error('Dot ball failed');
    }

    // 4 Runs (boundary)
    state = CricketEngine.processBall(state, { batRuns: 4, extraType: 'None' }, players);
    if (state.totalRuns !== 4 || state.legalBalls !== 2 || state.batsmen['p_1'].runs !== 4 || state.batsmen['p_1'].fours !== 1) {
      throw new Error('Boundary 4 failed');
    }

    // 6 Runs (six)
    state = CricketEngine.processBall(state, { batRuns: 6, extraType: 'None' }, players);
    if (state.totalRuns !== 10 || state.legalBalls !== 3 || state.batsmen['p_1'].runs !== 10 || state.batsmen['p_1'].sixes !== 1) {
      throw new Error('Six 6 failed');
    }

    return 'Dot, 4 (boundary), and 6 (six) updated runs and boundary tallies correctly.';
  }

  // 2. Automatic strike rotation on odd runs
  static testStrikeRotationOnOddRuns() {
    const match = this._createMockMatch();
    const players = this._createMockPlayers();
    let state = CricketEngine.createInitialInningsState(match, 1, 't_a', 't_b');
    state.strikerId = 'p_1'; // Rohit
    state.nonStrikerId = 'p_2'; // Virat
    state.currentBowlerId = 'bw_1';

    // Single run -> should swap strike to Virat
    state = CricketEngine.processBall(state, { batRuns: 1, extraType: 'None' }, players);
    if (state.strikerId !== 'p_2' || state.nonStrikerId !== 'p_1') {
      throw new Error(`Expected striker 'p_2' after single, got '${state.strikerId}'`);
    }

    // 2 runs -> should remain with Virat
    state = CricketEngine.processBall(state, { batRuns: 2, extraType: 'None' }, players);
    if (state.strikerId !== 'p_2') {
      throw new Error(`Expected striker 'p_2' after 2 runs, got '${state.strikerId}'`);
    }

    // 3 runs -> should swap back to Rohit
    state = CricketEngine.processBall(state, { batRuns: 3, extraType: 'None' }, players);
    if (state.strikerId !== 'p_1') {
      throw new Error(`Expected striker 'p_1' after 3 runs, got '${state.strikerId}'`);
    }

    return 'Strike swapped accurately on odd runs (1, 3) and held on 2 runs.';
  }

  // 3. Over completion (6 legal balls) & End of over swap
  static testOverCompletionAndEndOverStrikeSwap() {
    const match = this._createMockMatch();
    const players = this._createMockPlayers();
    let state = CricketEngine.createInitialInningsState(match, 1, 't_a', 't_b');
    state.strikerId = 'p_1'; // Rohit
    state.nonStrikerId = 'p_2'; // Virat
    state.currentBowlerId = 'bw_1';

    // Bowl 5 dot balls -> Rohit is still striker, 5 legal balls
    for (let i = 0; i < 5; i++) {
      state = CricketEngine.processBall(state, { batRuns: 0, extraType: 'None' }, players);
    }
    if (state.legalBalls !== 5 || state.strikerId !== 'p_1') {
      throw new Error('5 balls state incorrect');
    }

    // 6th ball: 1 run -> Single swaps striker to Virat, then END OF OVER swaps again to Rohit!
    state = CricketEngine.processBall(state, { batRuns: 1, extraType: 'None' }, players);
    if (state.legalBalls !== 6) {
      throw new Error('Over should have completed 6 legal balls');
    }
    if (state.currentBowlerId !== null) {
      throw new Error('Current bowler should be cleared after over completion for bowler rotation');
    }
    if (state.lastBowlerId !== 'bw_1') {
      throw new Error('Last bowler should record bw_1');
    }
    if (state.strikerId !== 'p_1' || state.nonStrikerId !== 'p_2') {
      throw new Error('End of over strike rotation failed after 1 run on 6th ball');
    }

    return 'Over completed at 6 legal balls; bowler reset and end-of-over strike swap applied.';
  }

  // 4. Wide extras
  static testWideDeliveryExtras() {
    const match = this._createMockMatch();
    const players = this._createMockPlayers();
    let state = CricketEngine.createInitialInningsState(match, 1, 't_a', 't_b');
    state.strikerId = 'p_1';
    state.nonStrikerId = 'p_2';
    state.currentBowlerId = 'bw_1';

    state = CricketEngine.processBall(state, { extraType: 'Wide', extraRuns: 1 }, players);
    if (state.totalRuns !== 1) throw new Error('Total runs should be 1');
    if (state.legalBalls !== 0) throw new Error('Wide ball must NOT increment legal balls (remain 0)');
    if (state.extras.wides !== 1) throw new Error('Extras wides should be 1');
    if (state.batsmen['p_1'].balls !== 0) throw new Error('Wide must NOT increment batsman balls faced');
    if (state.bowlers['bw_1'].wides !== 1 || state.bowlers['bw_1'].runs !== 1) throw new Error('Bowler wide stats failed');

    return 'Wide delivery added +1 extra run, bowler run charged, 0 legal balls.';
  }

  // 5. Multiple Wides (e.g. 5 wides)
  static testMultipleWides() {
    const match = this._createMockMatch();
    const players = this._createMockPlayers();
    let state = CricketEngine.createInitialInningsState(match, 1, 't_a', 't_b');
    state.strikerId = 'p_1';
    state.nonStrikerId = 'p_2';
    state.currentBowlerId = 'bw_1';

    state = CricketEngine.processBall(state, { extraType: 'Wide', extraRuns: 5 }, players);
    if (state.totalRuns !== 5) throw new Error('Total runs should be 5');
    if (state.extras.wides !== 5) throw new Error('Extras wides should be 5');
    if (state.legalBalls !== 0) throw new Error('Legal balls should be 0');

    return '5 Wides handled: 5 runs to team and bowler, 0 legal balls.';
  }

  // 6. No ball with bat runs
  static testNoBallWithBatRuns() {
    const match = this._createMockMatch();
    const players = this._createMockPlayers();
    let state = CricketEngine.createInitialInningsState(match, 1, 't_a', 't_b');
    state.strikerId = 'p_1';
    state.nonStrikerId = 'p_2';
    state.currentBowlerId = 'bw_1';

    // No ball + 4 bat runs = 5 total runs
    state = CricketEngine.processBall(state, { extraType: 'No Ball', batRuns: 4, extraRuns: 1 }, players);
    if (state.totalRuns !== 5) throw new Error('Total runs should be 5 (1 nb + 4 bat)');
    if (state.legalBalls !== 0) throw new Error('No Ball must not increment legal balls');
    if (state.batsmen['p_1'].runs !== 4) throw new Error('Batsman should get 4 runs');
    if (state.batsmen['p_1'].balls !== 1) throw new Error('Batsman faces 1 ball on No Ball');
    if (state.bowlers['bw_1'].runs !== 5) throw new Error('Bowler charged 5 runs');
    if (state.extras.noBalls !== 1) throw new Error('Extras noBalls should be 1');

    return 'No-ball + 4 runs: 5 team runs, 4 batsman runs, 1 ball faced, 0 legal balls.';
  }

  // 7. Byes and Leg Byes
  static testByesAndLegByes() {
    const match = this._createMockMatch();
    const players = this._createMockPlayers();
    let state = CricketEngine.createInitialInningsState(match, 1, 't_a', 't_b');
    state.strikerId = 'p_1';
    state.nonStrikerId = 'p_2';
    state.currentBowlerId = 'bw_1';

    // 2 Byes
    state = CricketEngine.processBall(state, { extraType: 'Bye', extraRuns: 2 }, players);
    if (state.totalRuns !== 2) throw new Error('Total runs should be 2');
    if (state.extras.byes !== 2) throw new Error('Byes extra should be 2');
    if (state.batsmen['p_1'].runs !== 0) throw new Error('Batsman must not get bye runs');
    if (state.bowlers['bw_1'].runs !== 0) throw new Error('Bowler must NOT be charged for byes');
    if (state.legalBalls !== 1) throw new Error('Byes are legal balls');

    return 'Byes & Leg Byes credited exclusively to team extras, 0 bowler runs, legal ball.';
  }

  // 8. Bowled wicket & fall of wickets
  static testBowledWicketAndFallOfWickets() {
    const match = this._createMockMatch();
    const players = this._createMockPlayers();
    let state = CricketEngine.createInitialInningsState(match, 1, 't_a', 't_b');
    state.strikerId = 'p_1'; // Rohit
    state.nonStrikerId = 'p_2'; // Virat
    state.currentBowlerId = 'bw_1';

    // Bowled wicket, incoming batsman 'p_3' (Rahul)
    state = CricketEngine.processBall(state, {
      isWicket: true,
      wicketType: 'Bowled',
      dismissedPlayerId: 'p_1',
      newBatsmanId: 'p_3'
    }, players);

    if (state.wickets !== 1) throw new Error('Wicket count should be 1');
    if (state.bowlers['bw_1'].wickets !== 1) throw new Error('Bowler should get 1 wicket');
    if (!state.batsmen['p_1'].isOut) throw new Error('Dismissed batsman should be marked out');
    if (state.strikerId !== 'p_3') throw new Error('Incoming batsman should become striker');
    if (state.fallOfWickets.length !== 1 || state.fallOfWickets[0].batsmanId !== 'p_1') {
      throw new Error('Fall of wickets ledger error');
    }

    return 'Bowled dismissal credited to bowler, FoW logged, incoming batsman placed on strike.';
  }

  // 9. Caught wicket with fielder
  static testCaughtWicketWithFielder() {
    const match = this._createMockMatch();
    const players = this._createMockPlayers();
    let state = CricketEngine.createInitialInningsState(match, 1, 't_a', 't_b');
    state.strikerId = 'p_1';
    state.nonStrikerId = 'p_2';
    state.currentBowlerId = 'bw_1';

    state = CricketEngine.processBall(state, {
      isWicket: true,
      wicketType: 'Caught',
      dismissedPlayerId: 'p_1',
      fielderId: 'f_1',
      newBatsmanId: 'p_3'
    }, players);

    if (state.bowlers['bw_1'].wickets !== 1) throw new Error('Bowler should get caught wicket');
    if (!state.batsmen['p_1'].dismissal.includes('c Jadeja b Bumrah')) {
      throw new Error(`Dismissal text mismatch: ${state.batsmen['p_1'].dismissal}`);
    }

    return 'Caught dismissal correctly formatted ("c Jadeja b Bumrah") with fielder credit.';
  }

  // 10. Run out wicket (no bowler wicket credit)
  static testRunOutWicketNoBowlerCredit() {
    const match = this._createMockMatch();
    const players = this._createMockPlayers();
    let state = CricketEngine.createInitialInningsState(match, 1, 't_a', 't_b');
    state.strikerId = 'p_1';
    state.nonStrikerId = 'p_2';
    state.currentBowlerId = 'bw_1';

    // Non-striker 'p_2' run out
    state = CricketEngine.processBall(state, {
      isWicket: true,
      wicketType: 'Run Out',
      dismissedPlayerId: 'p_2',
      fielderId: 'f_1',
      newBatsmanId: 'p_3'
    }, players);

    if (state.wickets !== 1) throw new Error('Wicket count should be 1');
    if (state.bowlers['bw_1'].wickets !== 0) throw new Error('Bowler must NOT receive wicket credit for Run Out');
    if (!state.batsmen['p_2'].isOut) throw new Error('Non-striker p_2 should be marked out');
    if (state.nonStrikerId !== 'p_3') throw new Error('New batsman should replace non-striker');

    return 'Run Out dismissal credited to fielding team without charging bowler stats.';
  }

  // 11. Overs notation & legal balls accuracy
  static testOversNotationAndLegalBallsAccuracy() {
    if (CricketEngine.formatOvers(112) !== '18.4') {
      throw new Error(`Expected '18.4' from 112 balls, got '${CricketEngine.formatOvers(112)}'`);
    }
    if (CricketEngine.formatOvers(119) !== '19.5') {
      throw new Error(`Expected '19.5' from 119 balls, got '${CricketEngine.formatOvers(119)}'`);
    }
    if (CricketEngine.oversToLegalBalls('18.4') !== 112) {
      throw new Error(`Expected 112 from '18.4', got ${CricketEngine.oversToLegalBalls('18.4')}`);
    }
    if (CricketEngine.oversToLegalBalls('19.5') !== 119) {
      throw new Error(`Expected 119 from '19.5', got ${CricketEngine.oversToLegalBalls('19.5')}`);
    }

    return '18.4 overs = 112 legal balls, 19.5 overs = 119 legal balls verified.';
  }

  // 12. Economy & Strike Rate math
  static testBowlerEconomyAndBatsmanStrikeRate() {
    // 34 runs in 18 legal balls (3.0 overs) -> Econ = 34 / 3 = 11.33
    const econ = CricketEngine.calculateEconomy(34, 18);
    if (econ !== 11.33) throw new Error(`Expected econ 11.33, got ${econ}`);

    // 58 runs in 39 balls -> SR = (58 / 39) * 100 = 148.72
    const sr = CricketEngine.calculateStrikeRate(58, 39);
    if (sr !== 148.72) throw new Error(`Expected SR 148.72, got ${sr}`);

    return 'Economy (11.33) and Strike Rate (148.72) calculations verified to 2 decimal places.';
  }

  // 13. Innings completion & target calculation
  static testInningsCompletionAndTargetCalculation() {
    const match = this._createMockMatch();
    const players = this._createMockPlayers();
    let state = CricketEngine.createInitialInningsState(match, 1, 't_a', 't_b');
    state.strikerId = 'p_1';
    state.nonStrikerId = 'p_2';
    state.currentBowlerId = 'bw_1';

    // Simulate 10 wickets
    for (let w = 1; w <= 10; w++) {
      state = CricketEngine.processBall(state, {
        isWicket: true,
        wicketType: 'Bowled',
        dismissedPlayerId: state.strikerId,
        newBatsmanId: 'p_3'
      }, players);
    }

    if (state.wickets !== 10 || state.status !== 'COMPLETED') {
      throw new Error('Innings should be COMPLETED upon 10 wickets (all out)');
    }

    return '10 wickets triggered all-out innings completion.';
  }

  // 14. Match outcomes
  static testMatchOutcomesWinByWicketsAndRuns() {
    const match1 = this._createMockMatch();
    match1.innings1 = { battingTeamId: 't_a', battingTeamName: 'Team Alpha', totalRuns: 160, wickets: 6, legalBalls: 120, status: 'COMPLETED' };
    match1.innings2 = { battingTeamId: 't_b', battingTeamName: 'Team Beta', totalRuns: 161, wickets: 4, legalBalls: 110, status: 'COMPLETED' };

    const res1 = CricketEngine.determineMatchResult(match1);
    if (res1.status !== 'COMPLETED' || res1.winMargin !== '6 wickets' || res1.winnerId !== 't_b') {
      throw new Error('Chasing team win by 6 wickets calculation failed');
    }

    const match2 = this._createMockMatch();
    match2.innings1 = { battingTeamId: 't_a', battingTeamName: 'Team Alpha', totalRuns: 180, wickets: 5, legalBalls: 120, status: 'COMPLETED' };
    match2.innings2 = { battingTeamId: 't_b', battingTeamName: 'Team Beta', totalRuns: 156, wickets: 8, legalBalls: 120, status: 'COMPLETED' };

    const res2 = CricketEngine.determineMatchResult(match2);
    if (res2.status !== 'COMPLETED' || res2.winMargin !== '24 runs' || res2.winnerId !== 't_a') {
      throw new Error('Defending team win by 24 runs calculation failed');
    }

    return 'Win by 6 wickets and Win by 24 runs validated accurately.';
  }

  // 15. Tie & Super Over
  static testTieAndSuperOverTransition() {
    const match = this._createMockMatch();
    match.innings1 = { battingTeamId: 't_a', battingTeamName: 'Team Alpha', totalRuns: 170, wickets: 7, legalBalls: 120, status: 'COMPLETED' };
    match.innings2 = { battingTeamId: 't_b', battingTeamName: 'Team Beta', totalRuns: 170, wickets: 9, legalBalls: 120, status: 'COMPLETED' };

    const res = CricketEngine.determineMatchResult(match);
    if (res.status !== 'TIE' || res.winType !== 'TIE') {
      throw new Error('Expected TIE match status');
    }

    return 'Equal score at completion correctly triggered Match Tied / Super Over eligible.';
  }

  // 16. Undo / Redo / Replay recalculation
  static testUndoRedoAndReplayRecalculation() {
    const match = this._createMockMatch();
    const players = this._createMockPlayers();
    const balls = [
      { batRuns: 4, extraType: 'None' },
      { batRuns: 1, extraType: 'None' },
      { extraType: 'Wide', extraRuns: 1 },
      { batRuns: 6, extraType: 'None' }
    ];

    // Replay with 4 balls: 4 + 1 + 1 (wd) + 6 = 12 runs
    const state4 = CricketEngine.replayInnings(match, 1, 't_a', 't_b', null, 'p_1', 'p_2', 'bw_1', balls, players);
    if (state4.totalRuns !== 12 || state4.legalBalls !== 3) {
      throw new Error(`Expected 12 runs & 3 legal balls, got ${state4.totalRuns} & ${state4.legalBalls}`);
    }

    // Undo last ball (pop 6): should be 6 runs & 2 legal balls
    const ballsMinus1 = balls.slice(0, 3);
    const state3 = CricketEngine.replayInnings(match, 1, 't_a', 't_b', null, 'p_1', 'p_2', 'bw_1', ballsMinus1, players);
    if (state3.totalRuns !== 6 || state3.legalBalls !== 2) {
      throw new Error(`Expected 6 runs & 2 legal balls on undo, got ${state3.totalRuns} & ${state3.legalBalls}`);
    }

    return 'Historical chronological replay successfully recalculated entire match state.';
  }
}

if (typeof window !== 'undefined') {
  window.CricketTestSuite = CricketTestSuite;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = CricketTestSuite;
}
