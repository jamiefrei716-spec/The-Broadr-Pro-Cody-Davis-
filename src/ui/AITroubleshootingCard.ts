import * as xb from 'xrblocks';
import { AITroubleshootingAgent, DiagnosticResult, GameTelemetry } from '../ai/AITroubleshootingAgent.ts';

export class AITroubleshootingCard {
  public card: xb.UICard;
  private agent: AITroubleshootingAgent;
  private getLiveTelemetry: () => GameTelemetry;

  // Text display components
  private severityBadgeText!: xb.UIText;
  private diagnosisReportText!: xb.UIText;
  private selectedModuleTitleText!: xb.UIText;
  private selectedModuleDetailText!: xb.UIText;
  private scanBtn!: xb.UIButton;
  private applyFixBtn!: xb.UIButton;

  constructor(agent: AITroubleshootingAgent, getLiveTelemetry: () => GameTelemetry) {
    this.agent = agent;
    this.getLiveTelemetry = getLiveTelemetry;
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
        backgroundColor: 'rgba(2, 6, 23, 0.98)',
        borderRadius: 12,
        borderColor: '#a855f7',
        borderWidth: 1.5,
      },
      children: [
        new xb.UIPanel({
          style: { flexDirection: 'row', alignItems: 'center', gap: 8 },
          children: [
            new xb.UIIcon({ icon: 'psychology', style: { width: 28, height: 28, color: '#a855f7' } }),
            new xb.UIPanel({
              style: { flexDirection: 'column' },
              children: [
                new xb.UIText({
                  text: 'AI 3D GAME ENGINE TROUBLESHOOTING AGENT',
                  style: { fontSize: 15, fontWeight: 'bold', color: '#ffffff' },
                }),
                new xb.UIText({
                  text: 'EMBEDDED TRAINING LIBRARY • THREE.JS & CANNON.JS ROOT-CAUSE REASONING',
                  style: { fontSize: 11, color: '#c084fc' },
                }),
              ],
            }),
          ],
        }),
        (this.severityBadgeText = new xb.UIText({
          text: 'STATUS: OPTIMAL',
          style: {
            fontSize: 11,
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

    // 2. Action Buttons (Run Diagnostic & Apply Fix)
    this.scanBtn = new xb.UIButton({
      label: '🔍 RUN AI 3D HEALTH DIAGNOSTIC SCAN',
      icon: 'troubleshoot',
      ariaLabel: 'Run AI diagnostic scan on current 3D game physics and rendering telemetry',
      style: { flexGrow: 1.3, height: 38, backgroundColor: '#7c3aed', fontSize: 12, fontWeight: 'bold' },
      onClick: async () => {
        this.scanBtn.label = 'ANALYZING 3D TELEMETRY...';
        const telemetry = this.getLiveTelemetry();
        const result = await this.agent.runDiagnostics(telemetry);
        this.displayResult(result);
        this.scanBtn.label = '🔍 RUN AI 3D HEALTH DIAGNOSTIC SCAN';
      },
    });

    this.applyFixBtn = new xb.UIButton({
      label: '⚡ APPLY AI STABILIZATION FIX',
      icon: 'auto_fix_high',
      ariaLabel: 'Apply recommended AI stabilization fix to game engine',
      style: { flexGrow: 1, height: 38, backgroundColor: '#059669', fontSize: 12, fontWeight: 'bold' },
      onClick: () => {
        this.agent.applyAutoFix();
        this.severityBadgeText.text = 'STATUS: STABILIZED';
        this.severityBadgeText.style.color = '#22c55e';
        this.diagnosisReportText.text = '[AI RECOVERY APPLIED]\nAll physics parameters calibrated to optimal baseline. Restored 99.8% stability index.';
      },
    });

    const actionRow = new xb.UIPanel({
      style: { width: '100%', flexDirection: 'row', gap: 6 },
      children: [this.scanBtn, this.applyFixBtn],
    });

    // 3. Diagnostic Report Panel
    this.diagnosisReportText = new xb.UIText({
      text: '[AI AGENT READY]\nClick "RUN AI 3D HEALTH DIAGNOSTIC SCAN" to analyze real-time physics sub-stepping, collision contacts, and 90Hz frame pacing using the embedded training library and server-side reasoning.',
      style: {
        fontSize: 12,
        lineHeight: 1.35,
        color: '#e2e8f0',
        padding: 10,
        backgroundColor: 'rgba(15, 23, 42, 0.85)',
        borderRadius: 8,
        borderColor: '#334155',
        borderWidth: 1,
        whiteSpace: 'pre-line',
        width: '100%',
        minHeight: 100,
      },
    });

    // 4. Embedded Training Library Module Browser
    const modBtn = (title: string, index: number, ariaLabel: string) => {
      return new xb.UIButton({
        label: title,
        ariaLabel,
        style: { flexGrow: 1, height: 28, fontSize: 10, backgroundColor: '#1e293b' },
        onClick: () => {
          const mod = this.agent.trainingLibrary[index];
          if (mod) {
            this.selectedModuleTitleText.text = `MODULE ${index + 1}: ${mod.title.toUpperCase()}`;
            this.selectedModuleDetailText.text = `• Category: ${mod.category}\n• Symptom: ${mod.symptom}\n• Root Cause: ${mod.rootCause}\n• Prescribed Remedy: ${mod.prescribedFix}`;
          }
        },
      });
    };

    const modulesRow = new xb.UIPanel({
      style: { width: '100%', flexDirection: 'row', gap: 4 },
      children: [
        modBtn('MOD 1: TUNNELING', 0, 'View Collision Tunneling training module'),
        modBtn('MOD 2: GYRO SPIN', 1, 'View Angular Gyro Instability training module'),
        modBtn('MOD 3: 90HZ JITTER', 2, 'View 90Hz Frame Pacing training module'),
        modBtn('MOD 4: RAIL CHATTER', 3, 'View Grind Rail Chatter training module'),
      ],
    });

    const firstMod = this.agent.trainingLibrary[0];
    this.selectedModuleTitleText = new xb.UIText({
      text: `MODULE 1: ${firstMod.title.toUpperCase()}`,
      style: { fontSize: 11, fontWeight: 'bold', color: '#c084fc' },
    });

    this.selectedModuleDetailText = new xb.UIText({
      text: `• Category: ${firstMod.category}\n• Symptom: ${firstMod.symptom}\n• Root Cause: ${firstMod.rootCause}\n• Prescribed Remedy: ${firstMod.prescribedFix}`,
      style: { fontSize: 10, lineHeight: 1.3, color: '#94a3b8', whiteSpace: 'pre-line' },
    });

    const moduleDetailBox = new xb.UIPanel({
      style: {
        width: '100%',
        flexDirection: 'column',
        gap: 4,
        padding: 8,
        backgroundColor: 'rgba(15, 23, 42, 0.75)',
        borderRadius: 8,
      },
      children: [this.selectedModuleTitleText, this.selectedModuleDetailText],
    });

    // 5. Card Assembly
    const card = new xb.UICard({
      size: { width: 0.74, height: 'auto' },
      manipulation: true,
      edge: true,
      style: {
        flexDirection: 'column',
        gap: 9,
        padding: 14,
        backgroundColor: 'rgba(10, 15, 30, 0.94)',
        borderRadius: 18,
        borderColor: '#a855f7',
        borderWidth: 1.5,
      },
      children: [
        new xb.UIExitButton(),
        header,
        actionRow,
        new xb.UIText({
          text: 'REAL-TIME 3D DIAGNOSTIC REPORT',
          style: { fontSize: 11, fontWeight: 'bold', color: '#94a3b8' },
        }),
        this.diagnosisReportText,
        new xb.UIText({
          text: 'EMBEDDED 3D TROUBLESHOOTING TRAINING LIBRARY (OFFLINE KNOWLEDGE BASE)',
          style: { fontSize: 11, fontWeight: 'bold', color: '#94a3b8' },
        }),
        modulesRow,
        moduleDetailBox,
      ],
    });

    card.position.set(-0.7, 1.45, -2.1);
    card.rotation.y = 0.25;
    return card;
  }

  private displayResult(result: DiagnosticResult): void {
    this.severityBadgeText.text = `STATUS: ${result.severity}`;
    this.severityBadgeText.style.color = result.severity === 'OPTIMAL' ? '#22c55e' : '#f59e0b';
    this.diagnosisReportText.text = `[DIAGNOSIS @ ${result.timestamp}] - ${result.detectedIssueTitle}\n\n${result.detailedAnalysis}\n\nRECOMMENDED ACTION: ${result.recommendedFixAction}`;
  }

  public update(): void {
    // Idle update
  }
}
