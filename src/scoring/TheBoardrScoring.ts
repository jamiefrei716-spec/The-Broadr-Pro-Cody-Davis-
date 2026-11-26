import { LandingReport, GrindType } from '../physics/SkatePhysicsEngine.ts';

export interface SkaterProfile {
  name: string;
  stance: 'Regular' | 'Goofy';
  hometown: string;
  boardrRank: string;
  boardSpec: string;
  signatureMoves: string[];
}

export interface JudgeScores {
  judge1: number; // Style & Flow
  judge2: number; // Technical Difficulty
  judge3: number; // Consistency & Spot Selection
  finalScore: number;
}

export interface ComboItem {
  name: string;
  points: number;
}

export class TheBoardrScoring {
  public profile: SkaterProfile = {
    name: 'Cody Davis',
    stance: 'Regular',
    hometown: 'Los Angeles, CA',
    boardrRank: '#1 Street Tech Specialist',
    boardSpec: '8.25" The Boardr Pro • 149 Hollow • 52mm 99A',
    signatureMoves: [
      '360 Flip to Crooked Grind',
      'Hardflip Backside 50-50',
      'Nollie Inward Heelflip',
      'Kickflip to Boardslide 270 Out',
    ],
  };

  public isContestMode = true;
  public runDuration = 60; // 60 seconds standard Boardr run
  public runTimeRemaining = 60;
  public isRunActive = false;

  // Real-time run stats
  public currentPoints = 0;
  public bestRunScore = 88.5;
  public currentCombo: ComboItem[] = [];
  public comboMultiplier = 1.0;
  public comboTimer = 0;
  private readonly COMBO_TIMEOUT = 2.4;

  // Judges evaluation
  public currentJudges: JudgeScores = {
    judge1: 85.0,
    judge2: 90.0,
    judge3: 87.5,
    finalScore: 87.5,
  };

  // Recent tricks feed
  public recentTricks: string[] = ['Kickflip into Manual', '360 Flip down 4-Stair'];

  // Event callbacks
  public onTrickScored?: (trickString: string, points: number, comboMult: number) => void;
  public onRunFinished?: (finalScore: number) => void;

  constructor() {
    this.startRun();
  }

  public startRun(): void {
    this.runTimeRemaining = this.runDuration;
    this.currentPoints = 0;
    this.currentCombo = [];
    this.comboMultiplier = 1.0;
    this.isRunActive = true;
  }

  public setMode(contest: boolean): void {
    this.isContestMode = contest;
    if (contest) {
      this.startRun();
    } else {
      this.isRunActive = false;
    }
  }

  public update(dt: number, isManualing = false): void {
    // 1. Contest Timer
    if (this.isContestMode && this.isRunActive) {
      this.runTimeRemaining -= dt;
      if (this.runTimeRemaining <= 0) {
        this.runTimeRemaining = 0;
        this.isRunActive = false;
        this.finishRun();
      }
    }

    // 2. Combo expiration (manual keeps combo alive!)
    if (this.currentCombo.length > 0) {
      if (isManualing) {
        // Active manual maintains the combo chain!
        this.comboTimer = this.COMBO_TIMEOUT;
      } else {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0) {
          this.finalizeCombo();
        }
      }
    }
  }

  public registerLanding(report: LandingReport): void {
    if (report.isBail) {
      this.currentCombo = [];
      this.comboMultiplier = 1.0;
      this.recentTricks.unshift('BAIL! ✕');
      if (this.recentTricks.length > 5) this.recentTricks.pop();
      return;
    }

    // Calculate score
    let baseScore = report.scoreBase;
    if (report.grindName) {
      baseScore += 650;
    }
    if (report.isClean) {
      baseScore = Math.round(baseScore * 1.15); // Clean bonus!
    }

    let trickLabel = report.trickName;
    if (report.grindName) {
      trickLabel = `${report.trickName} to ${report.grindName}`;
    }

    this.currentCombo.push({
      name: trickLabel,
      points: baseScore,
    });

    this.comboMultiplier = Math.min(1.0 + (this.currentCombo.length - 1) * 0.45, 4.0);
    this.comboTimer = this.COMBO_TIMEOUT;

    const awarded = Math.round(baseScore * this.comboMultiplier);
    this.currentPoints += awarded;

    this.recentTricks.unshift(`${trickLabel} (+${awarded})`);
    if (this.recentTricks.length > 5) this.recentTricks.pop();

    this.updateJudges();
    this.onTrickScored?.(trickLabel, awarded, this.comboMultiplier);
  }

  public registerGrind(grind: GrindType, duration: number): void {
    const grindPoints = Math.round(duration * 800 + 400);
    this.currentCombo.push({
      name: grind,
      points: grindPoints,
    });
    this.comboMultiplier = Math.min(1.0 + (this.currentCombo.length - 1) * 0.45, 4.0);
    this.comboTimer = this.COMBO_TIMEOUT;
    this.currentPoints += Math.round(grindPoints * this.comboMultiplier);
    this.updateJudges();
  }

  private finalizeCombo(): void {
    this.currentCombo = [];
    this.comboMultiplier = 1.0;
  }

  private updateJudges(): void {
    // Normalizes points into official The Boardr 0.0 - 100.0 score scale
    const baseScale = Math.min(this.currentPoints / 8500, 1.0);
    const scoreVal = Math.min(65.0 + baseScale * 33.5, 99.4);

    this.currentJudges.judge1 = +(scoreVal + (Math.random() - 0.5) * 1.8).toFixed(1);
    this.currentJudges.judge2 = +(scoreVal + (Math.random() - 0.5) * 1.5).toFixed(1);
    this.currentJudges.judge3 = +(scoreVal + (Math.random() - 0.5) * 2.0).toFixed(1);
    this.currentJudges.finalScore = +(
      (this.currentJudges.judge1 + this.currentJudges.judge2 + this.currentJudges.judge3) /
      3
    ).toFixed(2);
  }

  private finishRun(): void {
    if (this.currentJudges.finalScore > this.bestRunScore) {
      this.bestRunScore = this.currentJudges.finalScore;
    }
    this.onRunFinished?.(this.currentJudges.finalScore);
  }

  public getComboText(): string {
    if (this.currentCombo.length === 0) return '';
    return this.currentCombo.map((c) => c.name).join('  +  ');
  }
}
