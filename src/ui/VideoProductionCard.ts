import * as xb from 'xrblocks';
import { VideoProductionSystem, LensMode, ColorGradeMode } from '../production/VideoProductionSystem.ts';

export class VideoProductionCard {
  public card: xb.UICard;
  private production: VideoProductionSystem;

  // Active status labels
  private lensStatusText!: xb.UIText;
  private gradeStatusText!: xb.UIText;
  private speedStatusText!: xb.UIText;
  private timecodeText!: xb.UIText;

  constructor(production: VideoProductionSystem) {
    this.production = production;
    this.card = this.buildCard();
  }

  private buildCard(): xb.UICard {
    // 1. Header with Video Production Branding
    const header = new xb.UIPanel({
      style: {
        width: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 10,
        backgroundColor: 'rgba(2, 6, 23, 0.95)',
        borderRadius: 12,
        borderColor: '#e11d48',
        borderWidth: 1.5,
      },
      children: [
        new xb.UIPanel({
          style: { flexDirection: 'row', alignItems: 'center', gap: 8 },
          children: [
            new xb.UIIcon({ icon: 'videocam', style: { width: 28, height: 28, color: '#e11d48' } }),
            new xb.UIPanel({
              style: { flexDirection: 'column' },
              children: [
                new xb.UIText({
                  text: 'THE BOARDR VIDEO PRODUCTION SUITE',
                  style: { fontSize: 16, fontWeight: 'bold', color: '#ffffff' },
                }),
                new xb.UIText({
                  text: 'STATE-OF-THE-ART GAMING CAMERA RIG & POST-FX',
                  style: { fontSize: 11, color: '#38bdf8' },
                }),
              ],
            }),
          ],
        }),
        (this.timecodeText = new xb.UIText({
          text: '00:00:00',
          style: {
            fontSize: 12,
            color: '#38bdf8',
            fontWeight: 'bold',
            padding: 4,
            backgroundColor: 'rgba(15, 23, 42, 0.8)',
            borderRadius: 6,
          },
        })),
      ],
    });

    // 2. Status Banner
    this.lensStatusText = new xb.UIText({
      text: 'LENS: STANDARD BROADCAST',
      style: { fontSize: 12, color: '#f59e0b', fontWeight: 'bold' },
    });

    this.gradeStatusText = new xb.UIText({
      text: 'GRADE: BROADCAST CLEAN',
      style: { fontSize: 12, color: '#38bdf8' },
    });

    this.speedStatusText = new xb.UIText({
      text: 'SPEED: 1.0X REALTIME',
      style: { fontSize: 12, color: '#22c55e', fontWeight: 'bold' },
    });

    const statusPanel = new xb.UIPanel({
      style: {
        width: '100%',
        flexDirection: 'row',
        justifyContent: 'space-between',
        padding: 8,
        backgroundColor: 'rgba(30, 41, 59, 0.75)',
        borderRadius: 8,
      },
      children: [this.lensStatusText, this.gradeStatusText, this.speedStatusText],
    });

    // 3. Lens Selection Buttons (Fisheye VX1000, Anamorphic, Wide)
    const lensSectionTitle = new xb.UIText({
      text: '🎬 CAMERA LENS PRESET',
      style: { fontSize: 12, fontWeight: 'bold', color: '#ffffff' },
    });

    const lensBtn = (label: string, mode: LensMode, ariaLabel: string, bg = '#334155') => {
      return new xb.UIButton({
        label,
        ariaLabel,
        style: { flexGrow: 1, height: 34, fontSize: 12, backgroundColor: bg },
        onClick: () => {
          this.production.setLensMode(mode);
          this.lensStatusText.text = `LENS: ${mode.replace('_', ' ')}`;
        },
      });
    };

    const lensRow = new xb.UIPanel({
      style: { width: '100%', flexDirection: 'row', gap: 6 },
      children: [
        lensBtn('VX1000 FISHEYE ★', 'VX1000_FISHEYE', 'Set iconic skate video fisheye lens', '#dc2626'),
        lensBtn('ANAMORPHIC', 'CINEMATIC_ANAMORPHIC', 'Set cinematic anamorphic wide lens'),
        lensBtn('BROADCAST HD', 'STANDARD', 'Set standard broadcast camera'),
      ],
    });

    // 4. Color Grade / Film Look Presets
    const gradeSectionTitle = new xb.UIText({
      text: '🎞 FILM GRADE & COLOR PROFILE',
      style: { fontSize: 12, fontWeight: 'bold', color: '#ffffff' },
    });

    const gradeBtn = (label: string, grade: ColorGradeMode, ariaLabel: string) => {
      return new xb.UIButton({
        label,
        ariaLabel,
        style: { flexGrow: 1, height: 34, fontSize: 11, backgroundColor: '#334155' },
        onClick: () => {
          this.production.setColorGrade(grade);
          this.gradeStatusText.text = `GRADE: ${grade.replace('_', ' ')}`;
        },
      });
    };

    const gradeRow = new xb.UIPanel({
      style: { width: '100%', flexDirection: 'row', gap: 6 },
      children: [
        gradeBtn('90s SKATE TAPE', 'SKATE_90S_GRAIN', 'Apply 90s skate video grain and contrast'),
        gradeBtn('GOLDEN HOUR', 'GOLDEN_HOUR', 'Apply warm sunset golden hour lighting'),
        gradeBtn('NIGHT LIGHTS', 'NIGHT_CONTEST', 'Apply dramatic night stadium lights contrast'),
        gradeBtn('CLEAN RAW', 'BROADCAST_CLEAN', 'Reset to clean ungrade broadcast'),
      ],
    });

    // 5. Time Dilation & Slo-Mo Playback
    const speedSectionTitle = new xb.UIText({
      text: '⏱ GAME TIME DILATION & REPLAY SPEED',
      style: { fontSize: 12, fontWeight: 'bold', color: '#ffffff' },
    });

    const speedBtn = (label: string, scale: number, ariaLabel: string, bg = '#334155') => {
      return new xb.UIButton({
        label,
        ariaLabel,
        style: { flexGrow: 1, height: 34, fontSize: 12, backgroundColor: bg },
        onClick: () => {
          this.production.setTimeScale(scale);
          this.speedStatusText.text = `SPEED: ${scale}X`;
          this.speedStatusText.style.color = scale < 1.0 ? '#f59e0b' : '#22c55e';
        },
      });
    };

    const speedRow = new xb.UIPanel({
      style: { width: '100%', flexDirection: 'row', gap: 6 },
      children: [
        speedBtn('1.0X REALTIME', 1.0, 'Set normal realtime 1.0x playback speed', '#047857'),
        speedBtn('0.5X SLO-MO', 0.5, 'Slow down gameplay to 0.5x speed', '#b45309'),
        speedBtn('0.25X MATRIX', 0.25, 'Super slow motion 0.25x playback', '#7c2d12'),
      ],
    });

    // 6. Snapshot Capture Button
    const captureBtn = new xb.UIButton({
      label: 'CAPTURE 4K PRO-RES STILL FRAME 📸',
      icon: 'camera_alt',
      ariaLabel: 'Capture high-resolution photo still of current skateboarding trick',
      style: { width: '100%', height: 38, backgroundColor: '#e11d48', fontWeight: 'bold', fontSize: 13 },
      onClick: () => {
        this.production.captureSnapshot();
      },
    });

    const card = new xb.UICard({
      size: { width: 0.68, height: 'auto' },
      manipulation: true,
      edge: true,
      style: {
        flexDirection: 'column',
        gap: 9,
        padding: 14,
        backgroundColor: 'rgba(10, 15, 30, 0.94)',
        borderRadius: 18,
        borderColor: '#e11d48',
        borderWidth: 1.5,
      },
      children: [
        new xb.UIExitButton(),
        header,
        statusPanel,
        lensSectionTitle,
        lensRow,
        gradeSectionTitle,
        gradeRow,
        speedSectionTitle,
        speedRow,
        captureBtn,
      ],
    });

    // Position floating in the park
    card.position.set(0.0, 1.45, -2.1);
    card.rotation.x = -0.05;
    return card;
  }

  public update(): void {
    this.timecodeText.text = this.production.timecodeString;
  }
}
