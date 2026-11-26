import * as xb from 'xrblocks';
import { StabilizingEditor } from '../stabilizer/StabilizingEditor.ts';

export class StabilizingEditorCard {
  public card: xb.UICard;
  private editor: StabilizingEditor;

  // Live value text displays
  private stabilityMeterText!: xb.UIText;
  private gravityText!: xb.UIText;
  private linearDampText!: xb.UIText;
  private angularDampText!: xb.UIText;
  private railLockText!: xb.UIText;
  private cameraSmoothText!: xb.UIText;

  constructor(editor: StabilizingEditor) {
    this.editor = editor;
    this.card = this.buildCard();
  }

  private buildCard(): xb.UICard {
    // 1. Header
    const header = new xb.UIPanel({
      style: {
        width: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 10,
        backgroundColor: 'rgba(2, 6, 23, 0.95)',
        borderRadius: 12,
        borderColor: '#06b6d4',
        borderWidth: 1.5,
      },
      children: [
        new xb.UIPanel({
          style: { flexDirection: 'row', alignItems: 'center', gap: 8 },
          children: [
            new xb.UIIcon({ icon: 'tune', style: { width: 28, height: 28, color: '#06b6d4' } }),
            new xb.UIPanel({
              style: { flexDirection: 'column' },
              children: [
                new xb.UIText({
                  text: '3D STABILIZING EDITOR & PHYSICS TUNER',
                  style: { fontSize: 15, fontWeight: 'bold', color: '#ffffff' },
                }),
                new xb.UIText({
                  text: 'CANNON.JS SUB-STEPPING & ZERO-JITTER STABILIZATION',
                  style: { fontSize: 11, color: '#38bdf8' },
                }),
              ],
            }),
          ],
        }),
        (this.stabilityMeterText = new xb.UIText({
          text: 'STABILITY: 99.8%',
          style: {
            fontSize: 12,
            fontWeight: 'bold',
            color: '#22c55e',
            padding: 4,
            backgroundColor: 'rgba(34, 197, 94, 0.15)',
            borderRadius: 6,
            borderColor: '#22c55e',
            borderWidth: 1,
          },
        })),
      ],
    });

    // 2. Auto-Stabilize Hero Button
    const autoStabilizeBtn = new xb.UIButton({
      label: '⚡ RUN AUTO-STABILIZATION (OPTIMAL EQUILIBRIUM)',
      icon: 'auto_fix_high',
      ariaLabel: 'Run automatic physics and jitter stabilization',
      style: {
        width: '100%',
        height: 40,
        backgroundColor: '#0284c7',
        fontSize: 12,
        fontWeight: 'bold',
        borderColor: '#38bdf8',
        borderWidth: 1.5,
        borderRadius: 8,
      },
      onClick: () => {
        this.editor.autoStabilize();
        this.refreshTextDisplays();
      },
    });

    // 3. Preset Buttons Row
    const presetBtn = (label: string, preset: 'TOURNAMENT' | 'ARCADE' | 'HEAVY_STREET' | 'FLOATY', ariaLabel: string, bg = '#1e293b') => {
      return new xb.UIButton({
        label,
        ariaLabel,
        style: { flexGrow: 1, height: 32, fontSize: 11, backgroundColor: bg },
        onClick: () => {
          this.editor.applyPreset(preset);
          this.refreshTextDisplays();
        },
      });
    };

    const presetsRow = new xb.UIPanel({
      style: { width: '100%', flexDirection: 'row', gap: 6 },
      children: [
        presetBtn('TOURNAMENT PRO', 'TOURNAMENT', 'Apply tournament certified physics settings', '#047857'),
        presetBtn('ARCADE ASSIST', 'ARCADE', 'Apply forgiving arcade physics with high rail lock', '#1d4ed8'),
        presetBtn('HEAVY STREET', 'HEAVY_STREET', 'Apply realistic heavy gravity street skating physics', '#b45309'),
        presetBtn('FLOATY PARK', 'FLOATY', 'Apply low gravity floaty physics for big air tricks', '#7c2d12'),
      ],
    });

    // 4. Parameter Controls
    const makeParamRow = (title: string, valueDisplay: xb.UIText, onMinus: () => void, onPlus: () => void, minusAria: string, plusAria: string) => {
      const minusBtn = new xb.UIButton({
        label: '-',
        ariaLabel: minusAria,
        style: { width: 34, height: 32, backgroundColor: '#334155', fontSize: 14, fontWeight: 'bold' },
        onClick: () => {
          onMinus();
          this.refreshTextDisplays();
        },
      });
      const plusBtn = new xb.UIButton({
        label: '+',
        ariaLabel: plusAria,
        style: { width: 34, height: 32, backgroundColor: '#334155', fontSize: 14, fontWeight: 'bold' },
        onClick: () => {
          onPlus();
          this.refreshTextDisplays();
        },
      });

      return new xb.UIPanel({
        style: {
          width: '100%',
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: 6,
          backgroundColor: 'rgba(15, 23, 42, 0.75)',
          borderRadius: 8,
        },
        children: [
          new xb.UIText({ text: title, style: { fontSize: 12, color: '#e2e8f0', fontWeight: 'bold' } }),
          new xb.UIPanel({
            style: { flexDirection: 'row', alignItems: 'center', gap: 8 },
            children: [valueDisplay, minusBtn, plusBtn],
          }),
        ],
      });
    };

    this.gravityText = new xb.UIText({
      text: `${this.editor.config.gravityY.toFixed(1)} m/s²`,
      style: { fontSize: 12, color: '#38bdf8', minWidth: 65, textAlign: 'right' },
    });
    const gravityRow = makeParamRow(
      'GRAVITY ACCELERATION',
      this.gravityText,
      () => this.editor.setGravity(this.editor.config.gravityY - 0.5),
      () => this.editor.setGravity(this.editor.config.gravityY + 0.5),
      'Decrease gravity',
      'Increase gravity'
    );

    this.linearDampText = new xb.UIText({
      text: `${this.editor.config.linearDamping.toFixed(2)}`,
      style: { fontSize: 12, color: '#38bdf8', minWidth: 65, textAlign: 'right' },
    });
    const linearDampRow = makeParamRow(
      'LINEAR AIR DAMPING',
      this.linearDampText,
      () => this.editor.setLinearDamping(this.editor.config.linearDamping - 0.02),
      () => this.editor.setLinearDamping(this.editor.config.linearDamping + 0.02),
      'Decrease linear air damping',
      'Increase linear air damping'
    );

    this.angularDampText = new xb.UIText({
      text: `${this.editor.config.angularDamping.toFixed(2)}`,
      style: { fontSize: 12, color: '#38bdf8', minWidth: 65, textAlign: 'right' },
    });
    const angularDampRow = makeParamRow(
      'ANGULAR SPIN DAMPING',
      this.angularDampText,
      () => this.editor.setAngularDamping(this.editor.config.angularDamping - 0.02),
      () => this.editor.setAngularDamping(this.editor.config.angularDamping + 0.02),
      'Decrease angular spin damping',
      'Increase angular spin damping'
    );

    this.railLockText = new xb.UIText({
      text: `${this.editor.config.railLockTolerance.toFixed(2)} m`,
      style: { fontSize: 12, color: '#38bdf8', minWidth: 65, textAlign: 'right' },
    });
    const railLockRow = makeParamRow(
      'GRIND RAIL LOCK TOLERANCE',
      this.railLockText,
      () => this.editor.setRailLockTolerance(this.editor.config.railLockTolerance - 0.02),
      () => this.editor.setRailLockTolerance(this.editor.config.railLockTolerance + 0.02),
      'Tighter grind rail snap tolerance',
      'Wider grind rail snap tolerance'
    );

    this.cameraSmoothText = new xb.UIText({
      text: `${this.editor.config.cameraSmoothing.toFixed(1)} k`,
      style: { fontSize: 12, color: '#38bdf8', minWidth: 65, textAlign: 'right' },
    });
    const cameraSmoothRow = makeParamRow(
      'CAMERA SMOOTHING FILTER',
      this.cameraSmoothText,
      () => this.editor.setCameraSmoothing(this.editor.config.cameraSmoothing - 0.5),
      () => this.editor.setCameraSmoothing(this.editor.config.cameraSmoothing + 0.5),
      'Looser camera follow',
      'Stiffer camera follow'
    );

    const card = new xb.UICard({
      size: { width: 0.68, height: 'auto' },
      manipulation: true,
      edge: true,
      style: {
        flexDirection: 'column',
        gap: 8,
        padding: 14,
        backgroundColor: 'rgba(10, 15, 30, 0.94)',
        borderRadius: 18,
        borderColor: '#06b6d4',
        borderWidth: 1.5,
      },
      children: [
        new xb.UIExitButton(),
        header,
        autoStabilizeBtn,
        new xb.UIText({
          text: 'PHYSICS EQUILIBRIUM PRESETS',
          style: { fontSize: 11, fontWeight: 'bold', color: '#94a3b8' },
        }),
        presetsRow,
        new xb.UIText({
          text: 'MICRO-STABILIZATION PARAMETERS',
          style: { fontSize: 11, fontWeight: 'bold', color: '#94a3b8' },
        }),
        gravityRow,
        linearDampRow,
        angularDampRow,
        railLockRow,
        cameraSmoothRow,
      ],
    });

    card.position.set(-1.45, 1.45, -1.8);
    card.rotation.y = 0.45;
    return card;
  }

  private refreshTextDisplays(): void {
    this.gravityText.text = `${this.editor.config.gravityY.toFixed(1)} m/s²`;
    this.linearDampText.text = `${this.editor.config.linearDamping.toFixed(2)}`;
    this.angularDampText.text = `${this.editor.config.angularDamping.toFixed(2)}`;
    this.railLockText.text = `${this.editor.config.railLockTolerance.toFixed(2)} m`;
    this.cameraSmoothText.text = `${this.editor.config.cameraSmoothing.toFixed(1)} k`;
  }

  public update(): void {
    this.stabilityMeterText.text = `STABILITY: ${this.editor.stabilityIndex.toFixed(1)}%`;
    this.stabilityMeterText.style.color = this.editor.stabilityIndex > 95 ? '#22c55e' : '#f59e0b';
  }
}
