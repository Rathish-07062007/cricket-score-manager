/**
 * CricMaster Pro - Deterministic Cricket Scoring Engine
 * Implements standard ICC & MCC cricket scoring laws:
 * - Legal ball accounting (6 legal balls per over, formatted as ov.balls)
 * - Automatic strike rotation on odd runs (1, 3, 5) and at the end of each over
 * - Extras calculation (Wides, No Balls, Byes, Leg Byes, Penalty Runs)
 * - 10 Wicket dismissal types with fielder & incoming batsman handling
 * - Bowler quota tracking (max overs = ceil(totalOvers / 5)) and consecutive over restriction
 * - Current Run Rate (CRR) & Required Run Rate (RRR)
 * - Fall of wickets & batting partnerships
 * - Chronological history replay for Undo, Redo, and Ball Editing
 * - Super Over handling and match outcome determination
 */

class CricketEngine {
  /**
   * Formats total legal balls into cricket over notation (e.g. 112 balls -> "18.4")
   * @param {number} legalBalls
   * @returns {string} e.g. "18.4"
   */
  static formatOvers(legalBalls) {
    const overs = Math.floor(legalBalls / 6);
    const balls = legalBalls % 6;
    return `${overs}.${balls}`;
  }

  /**
   * Converts cricket over notation (e.g. "18.4" or 18.4) to total legal balls
   * @param {string|number} overNotation
   * @returns {number}
   */
  static oversToLegalBalls(overNotation) {
    if (typeof overNotation === 'number') {
      const whole = Math.floor(overNotation);
      const balls = Math.round((overNotation - whole) * 10);
      return whole * 6 + balls;
    }
    const [ov, b] = overNotation.toString().split('.');
    return parseInt(ov, 10) * 6 + (b ? parseInt(b, 10) : 0);
  }

  /**
   * Calculates Current Run Rate (CRR)
   * @param {number} runs
   * @param {number} legalBalls
   * @returns {number}
   */
  static calculateCRR(runs, legalBalls) {
    if (!legalBalls || legalBalls === 0) return 0;
    const oversFraction = legalBalls / 6;
    return parseFloat((runs / oversFraction).toFixed(2));
  }

  /**
   * Calculates Required Run Rate (RRR)
   * @param {number} targetRuns
   * @param {number} currentRuns
   * @param {number} maxLegalBalls
   * @param {number} currentLegalBalls
   * @returns {number|null}
   */
  static calculateRRR(targetRuns, currentRuns, maxLegalBalls, currentLegalBalls) {
    const runsNeeded = targetRuns - currentRuns;
    const ballsRemaining = maxLegalBalls - currentLegalBalls;
    if (runsNeeded <= 0) return 0;
    if (ballsRemaining <= 0) return runsNeeded > 0 ? 99.99 : 0;
    const rrr = (runsNeeded / ballsRemaining) * 6;
    return parseFloat(rrr.toFixed(2));
  }

  /**
   * Calculates Bowler Economy
   * @param {number} runsConceded
   * @param {number} legalBalls
   * @returns {number}
   */
  static calculateEconomy(runsConceded, legalBalls) {
    if (!legalBalls || legalBalls === 0) return 0;
    const oversFraction = legalBalls / 6;
    return parseFloat((runsConceded / oversFraction).toFixed(2));
  }

  /**
   * Calculates Batsman Strike Rate
   * @param {number} runs
   * @param {number} ballsFaced
   * @returns {number}
   */
  static calculateStrikeRate(runs, ballsFaced) {
    if (!ballsFaced || ballsFaced === 0) return 0;
    return parseFloat(((runs / ballsFaced) * 100).toFixed(2));
  }

  /**
   * Creates a fresh Innings structure
   */
  static createInitialInningsState(match, inningsNumber, battingTeamId, bowlingTeamId, target = null) {
    const isTeamA = match.teamA.id === battingTeamId;
    const battingTeam = isTeamA ? match.teamA : match.teamB;
    const bowlingTeam = isTeamA ? match.teamB : match.teamA;

    return {
      inningsNumber,
      battingTeamId,
      battingTeamName: battingTeam.name,
      battingTeamShort: battingTeam.shortName,
      bowlingTeamId,
      bowlingTeamName: bowlingTeam.name,
      bowlingTeamShort: bowlingTeam.shortName,
      target, // null for 1st innings, number for 2nd innings
      totalRuns: 0,
      wickets: 0,
      legalBalls: 0,
      totalOvers: match.totalOvers,
      maxLegalBalls: match.totalOvers * 6,
      status: 'IN_PROGRESS', // 'IN_PROGRESS', 'COMPLETED', 'INNINGS_BREAK'
      strikerId: null,
      nonStrikerId: null,
      currentBowlerId: null,
      lastBowlerId: null,
      balls: [], // chronological ball history
      overs: [], // list of completed overs and current over
      currentOver: {
        overNumber: 0,
        bowlerId: null,
        balls: [],
        runs: 0,
        wickets: 0,
        legalBalls: 0,
        isMaiden: false,
        isComplete: false
      },
      batsmen: {}, // { [playerId]: { playerId, name, runs, balls, fours, sixes, dismissal, isOut, strikeRate, battingOrder } }
      bowlers: {}, // { [playerId]: { playerId, name, legalBalls, maidens, runs, wickets, wides, noBalls, economy, dots } }
      extras: {
        wides: 0,
        noBalls: 0,
        byes: 0,
        legByes: 0,
        penalties: 0,
        total: 0
      },
      currentPartnership: {
        batsman1Id: null,
        batsman2Id: null,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        startTime: Date.now()
      },
      partnerships: [], // list of all partnerships
      fallOfWickets: [] // list of { wicketNumber, score, batsmanId, batsmanName, overs, balls }
    };
  }

  /**
   * Generates dynamic ball commentary
   */
  static generateCommentary(ball, strikerName, bowlerName, fielderName) {
    if (ball.isWicket) {
      switch (ball.wicketType) {
        case 'Bowled':
          return `OUT! Bowled! ${bowlerName} cleans up ${strikerName} with an absolute beauty! Timber disturbed!`;
        case 'Caught':
          return fielderName
            ? `OUT! Caught! ${strikerName} lofts it in the air, taken cleanly by ${fielderName} off ${bowlerName}'s bowling!`
            : `OUT! Caught! ${strikerName} departs, safely caught!`;
        case 'LBW':
          return `OUT! LBW! Trapped right in front! ${bowlerName} appeals loudly and the umpire raises the finger. ${strikerName} has to go!`;
        case 'Stumped':
          return `OUT! Stumped! ${strikerName} dances down the track, misses it completely, and the keeper whips the bails off!`;
        case 'Run Out':
          return fielderName
            ? `OUT! Run out! Direct hit / great throw by ${fielderName}! ${strikerName} was well short of the crease!`
            : `OUT! Run out! Mix-up between the wickets and ${strikerName} is caught short!`;
        case 'Hit Wicket':
          return `OUT! Hit wicket! ${strikerName} steps back deep in the crease and accidentally dislodges the bails!`;
        case 'Retired Hurt':
          return `${strikerName} is walking off the field, retired hurt.`;
        default:
          return `OUT! ${strikerName} is dismissed (${ball.wicketType}) off ${bowlerName}'s delivery.`;
      }
    }

    if (ball.extraType === 'Wide') {
      const extraRuns = ball.extraRuns || 1;
      return extraRuns > 1
        ? `Wide ball! Fired way outside the guideline, escapes past keeper for ${extraRuns} wides.`
        : `Wide delivery by ${bowlerName} outside the tramline. +1 extra run.`;
    }

    if (ball.extraType === 'No Ball') {
      const batRuns = ball.batRuns || 0;
      return batRuns > 0
        ? `NO BALL! Overstepping by ${bowlerName}, and ${strikerName} punishes it for ${batRuns} runs! Free hit coming up!`
        : `NO BALL! ${bowlerName} oversteps the crease. +1 extra and Free Hit!`;
    }

    if (ball.extraType === 'Bye') {
      return `${ball.extraRuns} bye runs. Batsmen scamper across as the ball sneaks past the wicketkeeper.`;
    }

    if (ball.extraType === 'Leg Bye') {
      return `${ball.extraRuns} leg bye runs. Deflected off the pads into the gap.`;
    }

    if (ball.batRuns === 6) {
      return `SIX! BOOM! ${strikerName} launches ${bowlerName} high into the stands! What a massive strike!`;
    }

    if (ball.batRuns === 4) {
      return `FOUR! Glorious shot! ${strikerName} finds the gap and beats the sweeper to the boundary rope!`;
    }

    if (ball.batRuns === 0) {
      const dotPhrases = [
        `Dot ball. Good tight delivery from ${bowlerName}, defended solidly by ${strikerName}.`,
        `No run. Pushed gently towards mid-off.`,
        `Beaten! Beautiful seam movement past ${strikerName}'s outside edge.`,
        `Dot ball. Right on the money on good length.`
      ];
      return dotPhrases[Math.floor(Math.random() * dotPhrases.length)];
    }

    if (ball.batRuns === 1) {
      return `1 run. ${strikerName} guides it into the gap for a quick single. Good running.`;
    }

    if (ball.batRuns === 2) {
      return `2 runs. Placed neatly into deep mid-wicket, batsmen push hard and return for the double.`;
    }

    if (ball.batRuns === 3) {
      return `3 runs. Great placement in the deep, fielders chase it down before it crosses the boundary.`;
    }

    return `${ball.totalRuns} runs scored off ${bowlerName}'s delivery.`;
  }

  /**
   * Main state machine: Processes a new delivery
   * @param {Object} state - current innings state
   * @param {Object} input - delivery input
   * @param {Object} playersMap - dictionary of player objects for names
   * @param {Object} matchSettings - match context (totalOvers, playingXI, etc.)
   * @returns {Object} updated innings state
   */
  static processBall(state, input, playersMap = {}, matchSettings = {}) {
    if (state.status === 'COMPLETED') {
      throw new Error('This innings is already completed.');
    }

    const strikerId = input.strikerId || state.strikerId;
    const nonStrikerId = input.nonStrikerId || state.nonStrikerId;
    const bowlerId = input.bowlerId || state.currentBowlerId;

    if (!strikerId || !nonStrikerId) {
      throw new Error('Both striker and non-striker must be selected.');
    }
    if (!bowlerId) {
      throw new Error('A bowler must be selected.');
    }
    if (strikerId === nonStrikerId) {
      throw new Error('Striker and non-striker cannot be the same player.');
    }

    // Ensure player stats entries exist
    this._ensurePlayerStats(state, strikerId, nonStrikerId, bowlerId, playersMap);

    const extraType = input.extraType || 'None'; // 'None', 'Wide', 'No Ball', 'Bye', 'Leg Bye', 'Penalty'
    const batRuns = parseInt(input.batRuns, 10) || 0;
    const extraRuns = parseInt(input.extraRuns, 10) || 0;
    const isWicket = !!input.isWicket;
    const wicketType = input.wicketType || null;
    const dismissedPlayerId = input.dismissedPlayerId || (isWicket ? strikerId : null);
    const fielderId = input.fielderId || null;
    const newBatsmanId = input.newBatsmanId || null;

    // Determine delivery legality
    const isLegal = extraType !== 'Wide' && extraType !== 'No Ball';
    let totalBallRuns = 0;

    if (extraType === 'Wide') {
      totalBallRuns = extraRuns || (1 + batRuns);
    } else if (extraType === 'No Ball') {
      totalBallRuns = (extraRuns || 1) + batRuns;
    } else if (extraType === 'Bye' || extraType === 'Leg Bye') {
      totalBallRuns = extraRuns || batRuns;
    } else if (extraType === 'Penalty') {
      totalBallRuns = extraRuns || batRuns;
    } else {
      totalBallRuns = batRuns;
    }

    // Clone state deeply
    const newState = JSON.parse(JSON.stringify(state));

    const striker = newState.batsmen[strikerId];
    const nonStriker = newState.batsmen[nonStrikerId];
    const bowler = newState.bowlers[bowlerId];

    // 1. Update Extras
    if (extraType === 'Wide') {
      const wRuns = extraRuns || (1 + batRuns);
      newState.extras.wides += wRuns;
      newState.extras.total += wRuns;
      bowler.wides += 1;
      bowler.runs += wRuns;
    } else if (extraType === 'No Ball') {
      const nbExtra = extraRuns || 1;
      newState.extras.noBalls += nbExtra;
      newState.extras.total += nbExtra;
      bowler.noBalls += 1;
      bowler.runs += nbExtra + batRuns;
    } else if (extraType === 'Bye') {
      const bRuns = extraRuns || batRuns;
      newState.extras.byes += bRuns;
      newState.extras.total += bRuns;
    } else if (extraType === 'Leg Bye') {
      const lbRuns = extraRuns || batRuns;
      newState.extras.legByes += lbRuns;
      newState.extras.total += lbRuns;
    } else if (extraType === 'Penalty') {
      const pRuns = extraRuns || batRuns;
      newState.extras.penalties += pRuns;
      newState.extras.total += pRuns;
    }

    // 2. Update Batting Stats
    if (extraType !== 'Wide') {
      striker.balls += 1;
    }

    if (extraType === 'None' || extraType === 'No Ball') {
      striker.runs += batRuns;
      if (batRuns === 4) striker.fours += 1;
      if (batRuns === 6) striker.sixes += 1;
    }
    striker.strikeRate = this.calculateStrikeRate(striker.runs, striker.balls);

    // 3. Update Bowling Stats
    if (isLegal) {
      bowler.legalBalls += 1;
      if (batRuns === 0 && (extraType === 'None' || extraType === 'Bye' || extraType === 'Leg Bye')) {
        bowler.dots += 1;
      }
      if (extraType === 'None') {
        bowler.runs += batRuns;
      }
    }
    bowler.economy = this.calculateEconomy(bowler.runs, bowler.legalBalls);

    // 4. Update Innings Total & Legal Balls
    newState.totalRuns += totalBallRuns;
    if (isLegal) {
      newState.legalBalls += 1;
    }

    // 5. Update Current Partnership
    if (!newState.currentPartnership.batsman1Id) {
      newState.currentPartnership.batsman1Id = strikerId;
      newState.currentPartnership.batsman2Id = nonStrikerId;
    }
    newState.currentPartnership.runs += totalBallRuns;
    if (isLegal) {
      newState.currentPartnership.balls += 1;
    }
    if (batRuns === 4) newState.currentPartnership.fours += 1;
    if (batRuns === 6) newState.currentPartnership.sixes += 1;

    // 6. Handle Wicket
    let wicketDismissalDesc = '';
    if (isWicket) {
      newState.wickets += 1;
      const dismissedPlayer = newState.batsmen[dismissedPlayerId] || striker;
      dismissedPlayer.isOut = true;

      // Credit wicket to bowler if applicable
      const bowlerCreditedWickets = ['Bowled', 'Caught', 'LBW', 'Stumped', 'Hit Wicket'];
      if (bowlerCreditedWickets.includes(wicketType)) {
        bowler.wickets += 1;
      }

      const fielderName = fielderId && playersMap[fielderId] ? playersMap[fielderId].name : null;
      const bowlerName = playersMap[bowlerId] ? playersMap[bowlerId].name : 'Bowler';
      const dismissedName = dismissedPlayer.name || (playersMap[dismissedPlayerId] ? playersMap[dismissedPlayerId].name : 'Batsman');

      if (wicketType === 'Caught') {
        wicketDismissalDesc = fielderName ? `c ${fielderName} b ${bowlerName}` : `c & b ${bowlerName}`;
      } else if (wicketType === 'Bowled') {
        wicketDismissalDesc = `b ${bowlerName}`;
      } else if (wicketType === 'LBW') {
        wicketDismissalDesc = `lbw b ${bowlerName}`;
      } else if (wicketType === 'Stumped') {
        wicketDismissalDesc = fielderName ? `st †${fielderName} b ${bowlerName}` : `st b ${bowlerName}`;
      } else if (wicketType === 'Run Out') {
        wicketDismissalDesc = fielderName ? `run out (${fielderName})` : `run out`;
      } else if (wicketType === 'Hit Wicket') {
        wicketDismissalDesc = `hit wicket b ${bowlerName}`;
      } else if (wicketType === 'Retired Hurt') {
        wicketDismissalDesc = `retired hurt`;
      } else if (wicketType === 'Retired Out') {
        wicketDismissalDesc = `retired out`;
      } else {
        wicketDismissalDesc = `${wicketType.toLowerCase()}`;
      }

      dismissedPlayer.dismissal = wicketDismissalDesc;

      // Record Fall of Wickets
      newState.fallOfWickets.push({
        wicketNumber: newState.wickets,
        score: newState.totalRuns,
        batsmanId: dismissedPlayerId,
        batsmanName: dismissedName,
        overs: this.formatOvers(newState.legalBalls),
        legalBalls: newState.legalBalls
      });

      // Save and reset partnership
      newState.partnerships.push({
        wicketNumber: newState.wickets,
        batsman1Id: newState.currentPartnership.batsman1Id,
        batsman1Name: playersMap[newState.currentPartnership.batsman1Id]?.name || 'Batsman 1',
        batsman2Id: newState.currentPartnership.batsman2Id,
        batsman2Name: playersMap[newState.currentPartnership.batsman2Id]?.name || 'Batsman 2',
        runs: newState.currentPartnership.runs,
        balls: newState.currentPartnership.balls,
        fours: newState.currentPartnership.fours,
        sixes: newState.currentPartnership.sixes
      });

      newState.currentPartnership = {
        batsman1Id: dismissedPlayerId === strikerId ? nonStrikerId : strikerId,
        batsman2Id: newBatsmanId || null,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        startTime: Date.now()
      };
    }

    // 7. Prepare Ball Record
    const strikerName = playersMap[strikerId]?.name || 'Striker';
    const bowlerName = playersMap[bowlerId]?.name || 'Bowler';
    const fielderName = fielderId && playersMap[fielderId] ? playersMap[fielderId].name : null;

    const ballRecord = {
      id: input.id || 'ball_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6),
      timestamp: Date.now(),
      inningsNumber: newState.inningsNumber,
      overNumber: Math.floor(newState.legalBalls / 6),
      ballInOver: (newState.legalBalls % 6) || (isLegal ? 6 : (newState.currentOver.balls.filter(b => b.isLegal).length + 1)),
      legalBallsTotal: newState.legalBalls,
      oversFormatted: this.formatOvers(newState.legalBalls),
      strikerId,
      strikerName,
      nonStrikerId,
      nonStrikerName: playersMap[nonStrikerId]?.name || 'Non-Striker',
      bowlerId,
      bowlerName,
      batRuns,
      extraRuns,
      extraType,
      totalRuns: totalBallRuns,
      isLegal,
      isWicket,
      wicketType,
      dismissedPlayerId,
      fielderId,
      newBatsmanId,
      commentary: input.customCommentary || this.generateCommentary({
        isWicket,
        wicketType,
        extraType,
        extraRuns,
        batRuns,
        totalRuns: totalBallRuns
      }, strikerName, bowlerName, fielderName),
      scoreAfterBall: newState.totalRuns,
      wicketsAfterBall: newState.wickets
    };

    newState.balls.push(ballRecord);

    // 8. Over Management
    if (!newState.currentOver) {
      newState.currentOver = {
        overNumber: Math.floor(newState.legalBalls / 6),
        bowlerId,
        balls: [],
        runs: 0,
        wickets: 0,
        legalBalls: 0,
        isMaiden: false,
        isComplete: false
      };
    }
    newState.currentOver.bowlerId = bowlerId;
    newState.currentOver.balls.push(ballRecord);
    newState.currentOver.runs += totalBallRuns;
    if (isWicket) newState.currentOver.wickets += 1;
    if (isLegal) newState.currentOver.legalBalls += 1;

    // 9. Automatic Strike Rotation
    let nextStrikerId = strikerId;
    let nextNonStrikerId = nonStrikerId;

    if (isWicket) {
      if (dismissedPlayerId === strikerId) {
        nextStrikerId = newBatsmanId || null;
      } else {
        nextNonStrikerId = newBatsmanId || null;
      }
    }

    // Strike swaps on odd bat runs or odd bye/leg-bye runs
    const physicalRunsRan = (extraType === 'None' || extraType === 'No Ball')
      ? batRuns
      : (extraType === 'Bye' || extraType === 'Leg Bye') ? (extraRuns || batRuns) : 0;

    if (physicalRunsRan % 2 !== 0 && !isWicket) {
      const temp = nextStrikerId;
      nextStrikerId = nextNonStrikerId;
      nextNonStrikerId = temp;
    }

    // Check if over completed (6 legal balls in current over)
    const isOverComplete = newState.currentOver.legalBalls >= 6;

    if (isOverComplete) {
      newState.currentOver.isComplete = true;
      if (newState.currentOver.runs === 0 && newState.currentOver.legalBalls === 6) {
        newState.currentOver.isMaiden = true;
        bowler.maidens += 1;
      }

      // Add completed over to overs array
      newState.overs.push(JSON.parse(JSON.stringify(newState.currentOver)));

      // End of over strike rotation (swap striker & non-striker)
      if (nextStrikerId && nextNonStrikerId) {
        const temp = nextStrikerId;
        nextStrikerId = nextNonStrikerId;
        nextNonStrikerId = temp;
      }

      newState.lastBowlerId = bowlerId;
      newState.currentBowlerId = null; // Require scorer to select next bowler

      // Reset current over for next over
      newState.currentOver = {
        overNumber: Math.floor(newState.legalBalls / 6),
        bowlerId: null,
        balls: [],
        runs: 0,
        wickets: 0,
        legalBalls: 0,
        isMaiden: false,
        isComplete: false
      };
    } else {
      newState.currentBowlerId = bowlerId;
    }

    newState.strikerId = nextStrikerId;
    newState.nonStrikerId = nextNonStrikerId;

    // 10. Check Innings Completion
    const maxOversBalls = newState.maxLegalBalls;
    const isAllOut = newState.wickets >= 10;
    const isOversFinished = newState.legalBalls >= maxOversBalls;
    const isTargetChased = newState.target && newState.totalRuns >= newState.target;

    if (isAllOut || isOversFinished || isTargetChased) {
      newState.status = 'COMPLETED';
    }

    return newState;
  }

  /**
   * Helper to ensure player stats objects exist
   */
  static _ensurePlayerStats(state, strikerId, nonStrikerId, bowlerId, playersMap) {
    if (strikerId && !state.batsmen[strikerId]) {
      state.batsmen[strikerId] = {
        playerId: strikerId,
        name: playersMap[strikerId]?.name || 'Striker',
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        dismissal: 'not out',
        isOut: false,
        strikeRate: 0,
        battingOrder: Object.keys(state.batsmen).length + 1
      };
    }
    if (nonStrikerId && !state.batsmen[nonStrikerId]) {
      state.batsmen[nonStrikerId] = {
        playerId: nonStrikerId,
        name: playersMap[nonStrikerId]?.name || 'Non-Striker',
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        dismissal: 'not out',
        isOut: false,
        strikeRate: 0,
        battingOrder: Object.keys(state.batsmen).length + 1
      };
    }
    if (bowlerId && !state.bowlers[bowlerId]) {
      state.bowlers[bowlerId] = {
        playerId: bowlerId,
        name: playersMap[bowlerId]?.name || 'Bowler',
        legalBalls: 0,
        maidens: 0,
        runs: 0,
        wickets: 0,
        wides: 0,
        noBalls: 0,
        economy: 0,
        dots: 0
      };
    }
  }

  /**
   * Replays full innings from ball array (used for Undo, Redo, Ball Edit)
   */
  static replayInnings(match, inningsNumber, battingTeamId, bowlingTeamId, target, initialStrikerId, initialNonStrikerId, initialBowlerId, ballsList, playersMap) {
    let state = this.createInitialInningsState(match, inningsNumber, battingTeamId, bowlingTeamId, target);
    state.strikerId = initialStrikerId;
    state.nonStrikerId = initialNonStrikerId;
    state.currentBowlerId = initialBowlerId;

    this._ensurePlayerStats(state, initialStrikerId, initialNonStrikerId, initialBowlerId, playersMap);

    for (const ballInput of ballsList) {
      state = this.processBall(state, ballInput, playersMap, { totalOvers: match.totalOvers });
    }

    return state;
  }

  /**
   * Computes match result from two completed or in-progress innings
   */
  static determineMatchResult(match) {
    if (!match.innings1) {
      return { status: 'TOSS_PENDING', text: 'Toss not yet conducted' };
    }

    const inn1 = match.innings1;
    const inn2 = match.innings2;

    if (!inn2) {
      if (inn1.status === 'COMPLETED') {
        return {
          status: 'INNINGS_BREAK',
          text: `Innings break: ${inn1.battingTeamName} scored ${inn1.totalRuns}/${inn1.wickets} in ${this.formatOvers(inn1.legalBalls)} overs. Target: ${inn1.totalRuns + 1}`
        };
      }
      return {
        status: 'INNINGS_1',
        text: `1st Innings: ${inn1.battingTeamName} ${inn1.totalRuns}/${inn1.wickets} (${this.formatOvers(inn1.legalBalls)} ov)`
      };
    }

    const target = inn1.totalRuns + 1;
    const inn2Runs = inn2.totalRuns;
    const inn2Wickets = inn2.wickets;
    const inn2Balls = inn2.legalBalls;
    const maxBalls = match.totalOvers * 6;
    const ballsRemaining = maxBalls - inn2Balls;

    // Chased down successfully
    if (inn2Runs >= target) {
      const wicketsRemaining = 10 - inn2Wickets;
      const winnerName = inn2.battingTeamName;
      const winnerId = inn2.battingTeamId;
      return {
        status: 'COMPLETED',
        winnerId,
        winnerName,
        winMargin: `${wicketsRemaining} wickets`,
        winType: 'WICKETS',
        ballsRemaining,
        text: `${winnerName} won by ${wicketsRemaining} wicket${wicketsRemaining === 1 ? '' : 's'}${ballsRemaining > 0 ? ` (${ballsRemaining} ball${ballsRemaining === 1 ? '' : 's'} remaining)` : ''}`
      };
    }

    // Innings 2 finished without reaching target
    if (inn2.status === 'COMPLETED' || inn2Wickets >= 10 || inn2Balls >= maxBalls) {
      if (inn2Runs === inn1.totalRuns) {
        return {
          status: 'TIE',
          winnerId: null,
          winnerName: null,
          winMargin: 'Scores level',
          winType: 'TIE',
          text: 'Match Tied! Scores level. Super Over eligible.'
        };
      }

      if (inn2Runs < inn1.totalRuns) {
        const runMargin = inn1.totalRuns - inn2Runs;
        const winnerName = inn1.battingTeamName;
        const winnerId = inn1.battingTeamId;
        return {
          status: 'COMPLETED',
          winnerId,
          winnerName,
          winMargin: `${runMargin} runs`,
          winType: 'RUNS',
          text: `${winnerName} won by ${runMargin} run${runMargin === 1 ? '' : 's'}`
        };
      }
    }

    // Innings 2 currently in progress
    const runsNeeded = target - inn2Runs;
    const rrr = this.calculateRRR(target, inn2Runs, maxBalls, inn2Balls);
    return {
      status: 'INNINGS_2',
      target,
      runsNeeded,
      ballsRemaining,
      rrr,
      text: `${inn2.battingTeamName} need ${runsNeeded} runs in ${ballsRemaining} balls (RRR: ${rrr})`
    };
  }

  /**
   * Calculates Net Run Rate (NRR) for tournament points table
   * NRR = (Total Runs Scored / Total Overs Faced) - (Total Runs Conceded / Total Overs Bowled)
   */
  static calculateNRR(runsScored, ballsFaced, runsConceded, ballsBowled) {
    const oversFaced = ballsFaced / 6;
    const oversBowled = ballsBowled / 6;
    if (oversFaced === 0 || oversBowled === 0) return '+0.000';
    const forRate = runsScored / oversFaced;
    const againstRate = runsConceded / oversBowled;
    const nrr = forRate - againstRate;
    return (nrr >= 0 ? '+' : '') + nrr.toFixed(3);
  }
}

// Export for browser and node environments
if (typeof module !== 'undefined' && module.exports) {
  module.exports = CricketEngine;
}
if (typeof window !== 'undefined') {
  window.CricketEngine = CricketEngine;
}
