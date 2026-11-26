import * as xb from 'xrblocks';
import { TheBoardrScoring } from '../scoring/TheBoardrScoring.ts';
import { SkatePhysicsEngine, TrickType } from '../physics/SkatePhysicsEngine.ts';
import { SkateboardModel } from '../board/SkateboardModel.ts';
import { SkateAudioSynthesizer } from '../audio/SkateAudioSynthesizer.ts';
import { SkateMusicPlayer, TrackInfo } from '../audio/SkateMusicPlayer.ts';

export class BoardrSpatialUI {
  public uiCard: xb.UICard;
  public profileCard: xb.UICard;

  private scoring: TheBoardrScoring;
  private physics: SkatePhysicsEngine;
  private boardModel: SkateboardModel;
  private audio: SkateAudioSynthesizer;
  private musicPlayer: SkateMusicPlayer;

  // Text Elements to update
  private timerText!: xb.UIText;
  private scoreText!: xb.UIText;
  private bestScoreText!: xb.UIText;
  private comboText!: xb.UIText;
  private multiplierText!: xb.UIText;
  private speedText!: xb.UIText;
  private judgesText!: xb.UIText;
  private recentTrickText!: xb.UIText;
  private modeButton!: xb.UIButton;
  private cameraButton!: xb.UIButton;
  private feetButton!: xb.UIButton;
  private muteButton!: xb.UIButton;

  // Music Player UI elements
  private musicTitleText!: xb.UIText;
  private musicVideoPartText!: xb.UIText;
  private musicPlayBtn!: xb.UIButton;
  private musicTimeText!: xb.UIText;
  private eqBars: xb.UIPanel[] = [];

  public onCameraToggle?: () => void;
  public onResetDropIn?: () => void;
  public onToggleGallery?: () => void;
  public onToggleFullParkView?: () => void;
  public onZoomChange?: (delta: number) => void;
  public onToggleVideoProduction?: () => void;
  public onToggleBackendTerminal?: () => void;
  public onToggleStabilizingEditor?: () => void;
  public onToggleGamingCRM?: () => void;
  public onToggleAITroubleshooting?: () => void;

  constructor(
    scoring: TheBoardrScoring,
    physics: SkatePhysicsEngine,
    boardModel: SkateboardModel,
    audio: SkateAudioSynthesizer,
    musicPlayer: SkateMusicPlayer
  ) {
    this.scoring = scoring;
    this.physics = physics;
    this.boardModel = boardModel;
    this.audio = audio;
    this.musicPlayer = musicPlayer;

    this.uiCard = this.buildMainControlCard();
    this.profileCard = this.buildProfileCard();

    this.musicPlayer.onTrackChange = () => this.updateMusicDisplay();
    this.musicPlayer.onStateChange = (isPlaying) => {
      this.musicPlayBtn.label = isPlaying ? 'PAUSE' : 'PLAY';
      this.musicPlayBtn.icon = isPlaying ? 'pause' : 'play_arrow';
      this.musicPlayBtn.style.backgroundColor = isPlaying ? '#dc2626' : '#059669';
    };
  }

  private buildMainControlCard(): xb.UICard {
    // 1. Header with Boardr branding
    const header = new xb.UIPanel({
      style: {
        width: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 12,
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        borderRadius: 14,
        borderColor: '#e11d48',
        borderWidth: 2,
      },
      children: [
        new xb.UIPanel({
          style: { flexDirection: 'row', alignItems: 'center', gap: 10 },
          children: [
            new xb.UIIcon({
              icon: 'sports_score',
              style: { width: 32, height: 32, color: '#f59e0b' },
            }),
            new xb.UIPanel({
              style: { flexDirection: 'column' },
              children: [
                new xb.UIText({
                  text: 'THE BOARDR LIVE',
                  style: { fontSize: 20, fontWeight: 'bold', color: '#ffffff' },
                }),
                new xb.UIText({
                  text: 'CODY DAVIS PRO SERIES',
                  style: { fontSize: 13, color: '#f87171' },
                }),
              ],
            }),
          ],
        }),
        new xb.UIPanel({
          style: {
            backgroundColor: '#ef4444',
            padding: 6,
            borderRadius: 8,
          },
          children: [
            new xb.UIText({
              text: 'LIVE HEAT',
              style: { fontSize: 13, fontWeight: 'bold', color: '#ffffff' },
            }),
          ],
        }),
      ],
    });

    // 2. Scoreboard Numbers
    this.timerText = new xb.UIText({
      text: '01:00',
      style: { fontSize: 28, fontWeight: 'bold', color: '#38bdf8' },
    });

    this.scoreText = new xb.UIText({
      text: '87.50',
      style: { fontSize: 32, fontWeight: 'bold', color: '#f59e0b' },
    });

    this.bestScoreText = new xb.UIText({
      text: 'BEST: 88.50',
      style: { fontSize: 13, color: '#94a3b8' },
    });

    this.speedText = new xb.UIText({
      text: '0.0 km/h',
      style: { fontSize: 18, color: '#e2e8f0' },
    });

    const statsRow = new xb.UIPanel({
      style: {
        width: '100%',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 10,
        backgroundColor: 'rgba(30, 41, 59, 0.85)',
        borderRadius: 12,
      },
      children: [
        new xb.UIPanel({
          style: { flexDirection: 'column', alignItems: 'center' },
          children: [
            new xb.UIText({ text: 'CLOCK', style: { fontSize: 12, color: '#94a3b8' } }),
            this.timerText,
          ],
        }),
        new xb.UIPanel({
          style: { flexDirection: 'column', alignItems: 'center' },
          children: [
            new xb.UIText({ text: 'RUN SCORE', style: { fontSize: 12, color: '#f59e0b' } }),
            this.scoreText,
            this.bestScoreText,
          ],
        }),
        new xb.UIPanel({
          style: { flexDirection: 'column', alignItems: 'center' },
          children: [
            new xb.UIText({ text: 'SPEED', style: { fontSize: 12, color: '#94a3b8' } }),
            this.speedText,
          ],
        }),
      ],
    });

    // 3. Active Combo Banner
    this.comboText = new xb.UIText({
      text: 'Ready for Drop-in',
      style: { fontSize: 16, fontWeight: 'bold', color: '#ffffff', textAlign: 'center' },
    });

    this.multiplierText = new xb.UIText({
      text: '1.0x',
      style: { fontSize: 18, fontWeight: 'bold', color: '#f59e0b' },
    });

    const comboRow = new xb.UIPanel({
      style: {
        width: '100%',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 10,
        backgroundColor: 'rgba(15, 23, 42, 0.9)',
        borderRadius: 10,
        borderColor: '#38bdf8',
        borderWidth: 1,
      },
      children: [
        new xb.UIPanel({
          style: { flexDirection: 'row', alignItems: 'center', gap: 6 },
          children: [
            new xb.UIIcon({ icon: 'bolt', style: { width: 22, height: 22, color: '#f59e0b' } }),
            this.comboText,
          ],
        }),
        this.multiplierText,
      ],
    });

    // 4. Judges Breakdown & Trick Feed
    this.judgesText = new xb.UIText({
      text: 'J1: 85.0  |  J2: 90.0  |  J3: 87.5',
      style: { fontSize: 13, color: '#cbd5e1', textAlign: 'center', width: '100%' },
    });

    this.recentTrickText = new xb.UIText({
      text: 'Recent: 360 Flip down 4-Stair',
      style: { fontSize: 13, color: '#38bdf8', textAlign: 'center', width: '100%' },
    });

    // 5. Published Music Soundtrack Player Dock!
    const track = this.musicPlayer.getCurrentTrack();
    this.musicTitleText = new xb.UIText({
      text: `🎵 "${track.title}" - ${track.artist}`,
      style: { fontSize: 13, fontWeight: 'bold', color: '#f59e0b' },
    });

    this.musicVideoPartText = new xb.UIText({
      text: `Part: ${track.videoPart} (${track.year})`,
      style: { fontSize: 11, color: '#94a3b8' },
    });

    this.musicTimeText = new xb.UIText({
      text: '00:00',
      style: { fontSize: 12, color: '#cbd5e1' },
    });

    this.musicPlayBtn = new xb.UIButton({
      label: 'PLAY',
      icon: 'play_arrow',
      ariaLabel: 'Play or pause skate soundtrack',
      style: { height: 32, paddingLeft: 10, paddingRight: 10, backgroundColor: '#059669', fontSize: 12 },
      onClick: () => {
        this.musicPlayer.togglePlay();
      },
    });

    const skipBtn = new xb.UIButton({
      label: 'SKIP',
      icon: 'skip_next',
      ariaLabel: 'Next published skate soundtrack track',
      style: { height: 32, paddingLeft: 8, paddingRight: 8, backgroundColor: '#334155', fontSize: 12 },
      onClick: () => {
        this.musicPlayer.nextTrack();
      },
    });

    // Animated EQ bars
    this.eqBars = [];
    for (let b = 0; b < 5; b++) {
      const bar = new xb.UIPanel({
        style: {
          width: 4,
          height: 12,
          backgroundColor: '#38bdf8',
          borderRadius: 2,
        },
      });
      this.eqBars.push(bar);
    }

    const eqContainer = new xb.UIPanel({
      style: { flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 16 },
      children: this.eqBars,
    });

    const musicDock = new xb.UIPanel({
      style: {
        width: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 8,
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        borderRadius: 10,
        borderColor: '#f59e0b',
        borderWidth: 1,
      },
      children: [
        new xb.UIPanel({
          style: { flexDirection: 'row', alignItems: 'center', gap: 8 },
          children: [
            eqContainer,
            new xb.UIPanel({
              style: { flexDirection: 'column' },
              children: [this.musicTitleText, this.musicVideoPartText],
            }),
          ],
        }),
        new xb.UIPanel({
          style: { flexDirection: 'row', alignItems: 'center', gap: 6 },
          children: [this.musicTimeText, this.musicPlayBtn, skipBtn],
        }),
      ],
    });

    // 6. Trick Buttons Panel
    const trickButton = (label: string, trick: TrickType, isSignature = false) => {
      return new xb.UIButton({
        label,
        ariaLabel: `Execute ${trick} trick`,
        style: {
          flexGrow: 1,
          height: 38,
          fontSize: 13,
          fontWeight: isSignature ? 'bold' : 'normal',
          backgroundColor: isSignature ? '#dc2626' : 'rgba(51, 65, 85, 0.9)',
          borderColor: isSignature ? '#f59e0b' : '#64748b',
          borderWidth: isSignature ? 1.5 : 1,
          borderRadius: 8,
        },
        onClick: () => {
          this.physics.triggerTrick(trick);
        },
      });
    };

    const trickRow1 = new xb.UIPanel({
      style: { width: '100%', flexDirection: 'row', gap: 8 },
      children: [
        trickButton('360 FLIP ★', '360 Flip', true),
        trickButton('KICKFLIP', 'Kickflip'),
        trickButton('OLLIE', 'Ollie'),
      ],
    });

    const trickRow2 = new xb.UIPanel({
      style: { width: '100%', flexDirection: 'row', gap: 8 },
      children: [
        trickButton('HEELFLIP', 'Heelflip'),
        trickButton('SHOVE-IT', 'Pop Shove-it'),
        trickButton('HARDFLIP', 'Hardflip'),
      ],
    });

    // 7. Action Controls
    const pushBtn = new xb.UIButton({
      label: 'PUSH',
      icon: 'fast_forward',
      ariaLabel: 'Push skateboard forward',
      style: { flexGrow: 1, height: 38, backgroundColor: '#0284c7' },
      onClick: () => {
        this.physics.push(4.5);
      },
    });

    const dropInBtn = new xb.UIButton({
      label: 'DROP IN',
      icon: 'restart_alt',
      ariaLabel: 'Drop in from quarterpipe ramp',
      style: { flexGrow: 1, height: 38, backgroundColor: '#475569' },
      onClick: () => {
        this.onResetDropIn?.();
      },
    });

    this.modeButton = new xb.UIButton({
      label: 'CONTEST',
      icon: 'timer',
      ariaLabel: 'Toggle contest or free skate mode',
      style: { flexGrow: 1, height: 38, backgroundColor: '#e11d48' },
      onClick: () => {
        const nextMode = !this.scoring.isContestMode;
        this.scoring.setMode(nextMode);
        this.modeButton.label = nextMode ? 'CONTEST' : 'FREE SKATE';
      },
    });

    const actionsRow = new xb.UIPanel({
      style: { width: '100%', flexDirection: 'row', gap: 8 },
      children: [pushBtn, dropInBtn, this.modeButton],
    });

    // 8. Utility Controls: Camera, Shoes, Sound, Gallery Photos
    this.cameraButton = new xb.UIButton({
      label: 'CAMERA',
      icon: 'videocam',
      ariaLabel: 'Cycle camera angle',
      style: { flexGrow: 1, height: 36, backgroundColor: '#334155' },
      onClick: () => {
        this.onCameraToggle?.();
      },
    });

    this.feetButton = new xb.UIButton({
      label: 'SHOES ON',
      icon: 'footprint',
      ariaLabel: 'Toggle rider shoes visibility',
      style: { flexGrow: 1, height: 36, backgroundColor: '#334155' },
      onClick: () => {
        const hasFeet = this.boardModel.toggleRiderFeet();
        this.feetButton.label = hasFeet ? 'SHOES ON' : 'CLEAN DECK';
      },
    });

    this.muteButton = new xb.UIButton({
      label: 'SFX ON',
      icon: 'volume_up',
      ariaLabel: 'Toggle sound effects mute',
      style: { flexGrow: 1, height: 36, backgroundColor: '#334155' },
      onClick: () => {
        const muted = this.audio.toggleMute();
        this.muteButton.label = muted ? 'MUTED' : 'SFX ON';
        this.muteButton.icon = muted ? 'volume_off' : 'volume_up';
      },
    });

    const galleryBtn = new xb.UIButton({
      label: 'PHOTOS',
      icon: 'photo_camera',
      ariaLabel: 'Toggle Cody Davis career photo gallery',
      style: { flexGrow: 1, height: 36, backgroundColor: '#8b5cf6' },
      onClick: () => {
        this.onToggleGallery?.();
      },
    });

    const utilRow = new xb.UIPanel({
      style: { width: '100%', flexDirection: 'row', gap: 8 },
      children: [this.cameraButton, this.feetButton, this.muteButton, galleryBtn],
    });

    // 9. Camera Zoom & Full Park View Controls
    const videoSuiteBtn = new xb.UIButton({
      label: '🎬 VIDEO RIG',
      icon: 'videocam',
      ariaLabel: 'Toggle Video Production gaming camera rig and replay suite',
      style: { flexGrow: 1.2, height: 36, backgroundColor: '#e11d48', fontSize: 11, fontWeight: 'bold' },
      onClick: () => {
        this.onToggleVideoProduction?.();
      },
    });

    const fullParkBtn = new xb.UIButton({
      label: 'PARK VIEW',
      icon: 'stadium',
      ariaLabel: 'Zoom out to view the entire skate park experience',
      style: { flexGrow: 1.1, height: 36, backgroundColor: '#d97706', fontSize: 11 },
      onClick: () => {
        this.onToggleFullParkView?.();
      },
    });

    const zoomOutBtn = new xb.UIButton({
      label: 'ZOOM (-)',
      icon: 'zoom_out',
      ariaLabel: 'Zoom camera out to see wider perspective',
      style: { flexGrow: 0.9, height: 36, backgroundColor: '#334155', fontSize: 11 },
      onClick: () => {
        this.onZoomChange?.(0.35);
      },
    });

    const zoomInBtn = new xb.UIButton({
      label: 'ZOOM (+)',
      icon: 'zoom_in',
      ariaLabel: 'Zoom camera in closer to skateboard',
      style: { flexGrow: 0.9, height: 36, backgroundColor: '#334155', fontSize: 11 },
      onClick: () => {
        this.onZoomChange?.(-0.35);
      },
    });

    const zoomRow = new xb.UIPanel({
      style: { width: '100%', flexDirection: 'row', gap: 6 },
      children: [videoSuiteBtn, fullParkBtn, zoomOutBtn, zoomInBtn],
    });

    // 10. Pro Engineering, CRM & AI Agent HUD Row
    const terminalBtn = new xb.UIButton({
      label: '💻 TERMINAL',
      ariaLabel: 'Open live backend terminal dashboard',
      style: { flexGrow: 1, height: 34, fontSize: 10, fontWeight: 'bold', backgroundColor: '#065f46' },
      onClick: () => {
        this.onToggleBackendTerminal?.();
      },
    });

    const stabilizerBtn = new xb.UIButton({
      label: '⚖️ STABILIZER',
      ariaLabel: 'Open 3D physics stabilizing editor',
      style: { flexGrow: 1, height: 34, fontSize: 10, fontWeight: 'bold', backgroundColor: '#0e7490' },
      onClick: () => {
        this.onToggleStabilizingEditor?.();
      },
    });

    const crmBtn = new xb.UIButton({
      label: '📊 CRM & SALES',
      ariaLabel: 'Open gaming dashboard and players accounts CRM',
      style: { flexGrow: 1.1, height: 34, fontSize: 10, fontWeight: 'bold', backgroundColor: '#b45309' },
      onClick: () => {
        this.onToggleGamingCRM?.();
      },
    });

    const aiTroubleshootBtn = new xb.UIButton({
      label: '🤖 AI AGENT',
      ariaLabel: 'Open embedded AI 3D game engine troubleshooting agent',
      style: { flexGrow: 1, height: 34, fontSize: 10, fontWeight: 'bold', backgroundColor: '#6d28d9' },
      onClick: () => {
        this.onToggleAITroubleshooting?.();
      },
    });

    const proToolsRow = new xb.UIPanel({
      style: { width: '100%', flexDirection: 'row', gap: 6 },
      children: [terminalBtn, stabilizerBtn, crmBtn, aiTroubleshootBtn],
    });

    // Create Main Card
    const card = new xb.UICard({
      size: { width: 0.72, height: 'auto' },
      manipulation: true,
      edge: true,
      style: {
        flexDirection: 'column',
        gap: 9,
        padding: 15,
        backgroundColor: 'rgba(10, 15, 30, 0.9)',
        borderRadius: 18,
      },
      children: [
        new xb.UIExitButton(),
        header,
        statsRow,
        comboRow,
        this.judgesText,
        this.recentTrickText,
        musicDock,
        trickRow1,
        trickRow2,
        actionsRow,
        utilRow,
        zoomRow,
        proToolsRow,
      ],
    });

    card.position.set(-0.95, 1.35, -1.25);
    card.rotation.y = 0.35;
    return card;
  }

  private buildProfileCard(): xb.UICard {
    const card = new xb.UICard({
      size: { width: 0.54, height: 'auto' },
      manipulation: true,
      edge: true,
      style: {
        flexDirection: 'column',
        gap: 10,
        padding: 16,
        backgroundColor: 'rgba(15, 23, 42, 0.94)',
        borderRadius: 18,
        borderColor: '#f59e0b',
        borderWidth: 1.5,
      },
      children: [
        new xb.UIPanel({
          style: { flexDirection: 'row', alignItems: 'center', gap: 10 },
          children: [
            new xb.UIIcon({ icon: 'verified', style: { width: 32, height: 32, color: '#38bdf8' } }),
            new xb.UIPanel({
              style: { flexDirection: 'column' },
              children: [
                new xb.UIText({
                  text: 'CODY DAVIS',
                  style: { fontSize: 24, fontWeight: 'bold', color: '#ffffff' },
                }),
                new xb.UIText({
                  text: 'THE BOARDR PRO PROFILE & CAREER',
                  style: { fontSize: 13, color: '#f59e0b', fontWeight: 'bold' },
                }),
              ],
            }),
          ],
        }),
        new xb.UIPanel({
          style: {
            width: '100%',
            flexDirection: 'column',
            gap: 5,
            padding: 10,
            backgroundColor: 'rgba(30, 41, 59, 0.8)',
            borderRadius: 10,
          },
          children: [
            new xb.UIText({ text: 'HOMETOWN: Ramsey / Minneapolis, MN', style: { fontSize: 13, color: '#ffffff' } }),
            new xb.UIText({ text: 'CAREER VICTORY: 1st Place Damn Am Minneapolis Champion', style: { fontSize: 13, color: '#38bdf8', fontWeight: 'bold' } }),
            new xb.UIText({ text: 'TEAM: 3rd Lair • adidas Skate Copa Champion', style: { fontSize: 13, color: '#ffffff' } }),
            new xb.UIText({ text: 'STANCE: Regular (Left Foot Forward)', style: { fontSize: 13 } }),
            new xb.UIText({ text: 'BOARD: 8.25" Maple High-Concave • 52mm 99A Wheels', style: { fontSize: 13 } }),
          ],
        }),
        new xb.UIText({
          text: '★ PUBLISHED SKATE VIDEO SOUNDTRACKS ★',
          style: { fontSize: 13, fontWeight: 'bold', color: '#f87171', textAlign: 'center' },
        }),
        new xb.UIText({
          text: '• "Oh Mandy" by The Spinto Band (Minnesota Moment, 2008)\n• "Treat Me Right" by Eddie Finley (Trog Lock, 2017)\n• World Industries "It\'s Your World" (2011)',
          style: { fontSize: 12, lineHeight: 1.35, color: '#cbd5e1' },
        }),
        new xb.UIText({
          text: 'CONTROLS: Keyboard (W/A/S/D + Space/J/K/L), XR Hand Gestures, or touch UI buttons.',
          style: { fontSize: 11, opacity: 0.75, textAlign: 'center' },
        }),
      ],
    });

    card.position.set(0.95, 1.35, -1.25);
    card.rotation.y = -0.35;
    return card;
  }

  public updateMusicDisplay(): void {
    const track = this.musicPlayer.getCurrentTrack();
    this.musicTitleText.text = `🎵 "${track.title}" - ${track.artist}`;
    this.musicVideoPartText.text = `Part: ${track.videoPart} (${track.year})`;
  }

  public update(): void {
    // 1. Timer
    if (this.scoring.isContestMode) {
      const minutes = Math.floor(this.scoring.runTimeRemaining / 60);
      const seconds = Math.floor(this.scoring.runTimeRemaining % 60);
      this.timerText.text = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    } else {
      this.timerText.text = 'FREE';
    }

    // 2. Score & Judges
    this.scoreText.text = this.scoring.currentJudges.finalScore.toFixed(2);
    this.bestScoreText.text = `BEST: ${this.scoring.bestRunScore.toFixed(2)}`;
    this.judgesText.text = `J1: ${this.scoring.currentJudges.judge1.toFixed(1)}  |  J2: ${this.scoring.currentJudges.judge2.toFixed(1)}  |  J3: ${this.scoring.currentJudges.judge3.toFixed(1)}`;

    // 3. Speedometer
    const speedKmh = (this.physics.getState().speed * 3.6).toFixed(1);
    this.speedText.text = `${speedKmh} km/h`;

    // 4. Combo Text & Multiplier
    const combo = this.scoring.getComboText();
    const state = this.physics.getState();
    if (state.isGrinding && state.activeGrind) {
      this.comboText.text = `GRINDING: ${state.activeGrind}!`;
      this.comboText.style.color = '#ef4444';
    } else if (combo) {
      this.comboText.text = combo;
      this.comboText.style.color = '#38bdf8';
    } else {
      this.comboText.text = state.isInAir ? 'In the Air...' : 'Rolling Smooth';
      this.comboText.style.color = '#94a3b8';
    }
    this.multiplierText.text = `${this.scoring.comboMultiplier.toFixed(1)}x`;

    // 5. Recent trick feed
    if (this.scoring.recentTricks.length > 0) {
      this.recentTrickText.text = `Last: ${this.scoring.recentTricks[0]}`;
    }

    // 6. Music Player Time & EQ animation
    this.musicTimeText.text = this.musicPlayer.getPlaybackTimeString();
    if (this.musicPlayer.getIsPlaying()) {
      for (let i = 0; i < this.eqBars.length; i++) {
        const height = Math.max(4, Math.round(this.musicPlayer.visualizerLevels[i] * 18));
        this.eqBars[i].style.height = height;
      }
    } else {
      for (let i = 0; i < this.eqBars.length; i++) {
        this.eqBars[i].style.height = 4;
      }
    }
  }
}
