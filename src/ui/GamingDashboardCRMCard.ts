import * as xb from 'xrblocks';

interface PlayerAccount {
  id: string;
  gamertag: string;
  badge: string;
  level: number;
  skillRating: number;
  setup: string;
  lifetimeScore: number;
  status: string;
  region: string;
}

export class GamingDashboardCRMCard {
  public card: xb.UICard;

  // KPI text views
  private totalSoldText!: xb.UIText;
  private revenueText!: xb.UIText;
  private activeCcuText!: xb.UIText;

  // Player roster container
  private playerListContainer!: xb.UIPanel;
  private players: PlayerAccount[] = [];
  private currentFilter = 'ALL';

  constructor() {
    this.card = this.buildCard();
    this.loadData();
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
        backgroundColor: 'rgba(2, 6, 23, 0.96)',
        borderRadius: 12,
        borderColor: '#f59e0b',
        borderWidth: 1.5,
      },
      children: [
        new xb.UIPanel({
          style: { flexDirection: 'row', alignItems: 'center', gap: 8 },
          children: [
            new xb.UIIcon({ icon: 'analytics', style: { width: 28, height: 28, color: '#f59e0b' } }),
            new xb.UIPanel({
              style: { flexDirection: 'column' },
              children: [
                new xb.UIText({
                  text: 'GAMING DASHBOARD & PLAYER CRM',
                  style: { fontSize: 15, fontWeight: 'bold', color: '#ffffff' },
                }),
                new xb.UIText({
                  text: 'GLOBAL COMMERCE, CONCURRENT PLAYERS & ACCOUNTS CRM',
                  style: { fontSize: 11, color: '#fbbf24' },
                }),
              ],
            }),
          ],
        }),
        new xb.UIText({
          text: 'SEASON 1 ACTIVE',
          style: {
            fontSize: 11,
            fontWeight: 'bold',
            color: '#f59e0b',
            padding: 4,
            backgroundColor: 'rgba(245, 158, 11, 0.15)',
            borderRadius: 6,
            borderColor: '#f59e0b',
            borderWidth: 1,
          },
        }),
      ],
    });

    // 2. High-Impact Sales & Commercial KPIs Banner
    this.totalSoldText = new xb.UIText({
      text: '142,850 UNITS',
      style: { fontSize: 15, fontWeight: 'bold', color: '#ffffff' },
    });

    this.revenueText = new xb.UIText({
      text: '$2,857,000 USD',
      style: { fontSize: 15, fontWeight: 'bold', color: '#22c55e' },
    });

    this.activeCcuText = new xb.UIText({
      text: '4,820 CCU ONLINE',
      style: { fontSize: 15, fontWeight: 'bold', color: '#38bdf8' },
    });

    const kpiBlock = (title: string, valueEl: xb.UIText, subtext: string) => {
      return new xb.UIPanel({
        style: {
          flexGrow: 1,
          flexDirection: 'column',
          padding: 8,
          backgroundColor: 'rgba(15, 23, 42, 0.9)',
          borderRadius: 8,
          borderColor: '#334155',
          borderWidth: 1,
        },
        children: [
          new xb.UIText({ text: title, style: { fontSize: 10, color: '#94a3b8', fontWeight: 'bold' } }),
          valueEl,
          new xb.UIText({ text: subtext, style: { fontSize: 10, color: '#64748b' } }),
        ],
      });
    };

    const kpiRow = new xb.UIPanel({
      style: { width: '100%', flexDirection: 'row', gap: 6 },
      children: [
        kpiBlock('TOTAL GAMES SOLD', this.totalSoldText, '+14.2% this week'),
        kpiBlock('GROSS REVENUE', this.revenueText, 'Margin: 82.4% Net'),
        kpiBlock('CONCURRENT SKATERS', this.activeCcuText, '4 Global Clusters'),
      ],
    });

    // 3. Filter Controls
    const filterBtn = (label: string, filterVal: string, ariaLabel: string) => {
      return new xb.UIButton({
        label,
        ariaLabel,
        style: { flexGrow: 1, height: 30, fontSize: 11, backgroundColor: '#334155' },
        onClick: () => {
          this.currentFilter = filterVal;
          this.renderPlayersList();
        },
      });
    };

    const filterRow = new xb.UIPanel({
      style: { width: '100%', flexDirection: 'row', gap: 6, alignItems: 'center' },
      children: [
        new xb.UIText({ text: 'CRM FILTER:', style: { fontSize: 11, color: '#94a3b8', fontWeight: 'bold' } }),
        filterBtn('ALL (7)', 'ALL', 'Show all player accounts'),
        filterBtn('ONLINE', 'ONLINE', 'Show currently online players'),
        filterBtn('IN CONTEST', 'IN CONTEST', 'Show players in active competition'),
      ],
    });

    // 4. Scrollable / Stacked Player Accounts CRM Roster
    this.playerListContainer = new xb.UIPanel({
      style: {
        width: '100%',
        flexDirection: 'column',
        gap: 6,
        padding: 4,
        maxHeight: 220,
      },
    });

    // 5. Card Assembly
    const card = new xb.UICard({
      size: { width: 0.76, height: 'auto' },
      manipulation: true,
      edge: true,
      style: {
        flexDirection: 'column',
        gap: 9,
        padding: 14,
        backgroundColor: 'rgba(10, 15, 30, 0.94)',
        borderRadius: 18,
        borderColor: '#f59e0b',
        borderWidth: 1.5,
      },
      children: [
        new xb.UIExitButton(),
        header,
        kpiRow,
        filterRow,
        new xb.UIText({
          text: 'REGISTERED PLAYER ACCOUNTS CRM DIRECTORY',
          style: { fontSize: 11, fontWeight: 'bold', color: '#94a3b8' },
        }),
        this.playerListContainer,
      ],
    });

    card.position.set(1.45, 1.45, -1.8);
    card.rotation.y = -0.45;
    return card;
  }

  private async loadData(): Promise<void> {
    try {
      const statsRes = await fetch('/api/crm/stats');
      const statsData = await statsRes.json();
      if (statsData.success) {
        this.totalSoldText.text = `${statsData.totalCopiesSold.toLocaleString()} UNITS`;
        this.revenueText.text = `$${statsData.grossRevenueUsd.toLocaleString()} USD`;
        this.activeCcuText.text = `${statsData.activeCcu.toLocaleString()} CCU ONLINE`;
      }

      const playersRes = await fetch('/api/crm/players');
      const playersData = await playersRes.json();
      if (playersData.success && Array.isArray(playersData.players)) {
        this.players = playersData.players;
        this.renderPlayersList();
      }
    } catch {
      // Fallback in-memory data
      this.players = [
        { id: 'usr_001', gamertag: 'Cody Davis', badge: 'PRO', level: 99, skillRating: 2850, setup: '8.25" Maple / Indys / 52mm 99A', lifetimeScore: 1485200, status: 'IN CONTEST', region: 'US-East' },
        { id: 'usr_002', gamertag: 'MinneapolisRipper', badge: 'VIP', level: 84, skillRating: 2410, setup: '8.0" Maple / Thunders / 53mm', lifetimeScore: 942300, status: 'ONLINE', region: 'US-Central' },
        { id: 'usr_003', gamertag: 'TampaProHunter', badge: 'CONTESTANT', level: 78, skillRating: 2280, setup: '8.38" Maple / Ventures / 52mm', lifetimeScore: 812900, status: 'FREE SKATE', region: 'US-East' },
        { id: 'usr_004', gamertag: 'HubbaMaster_3rdLair', badge: 'AM', level: 65, skillRating: 1980, setup: '8.25" Maple / Indys / 54mm', lifetimeScore: 654100, status: 'ONLINE', region: 'US-Central' },
      ];
      this.renderPlayersList();
    }
  }

  private renderPlayersList(): void {
    // Clear existing rows
    const filtered = this.players.filter(p => {
      if (this.currentFilter === 'ALL') return true;
      if (this.currentFilter === 'ONLINE') return p.status === 'ONLINE' || p.status === 'IN CONTEST';
      if (this.currentFilter === 'IN CONTEST') return p.status === 'IN CONTEST';
      return true;
    });

    const newChildren: xb.UIPanel[] = filtered.slice(0, 5).map(player => {
      const isPro = player.badge === 'PRO';
      const badgeColor = isPro ? '#f59e0b' : player.badge === 'VIP' ? '#a855f7' : '#38bdf8';

      const grantBtn = new xb.UIButton({
        label: '+XP',
        ariaLabel: `Grant experience points to ${player.gamertag}`,
        style: { height: 26, paddingLeft: 6, paddingRight: 6, fontSize: 10, backgroundColor: '#059669' },
        onClick: async () => {
          try {
            await fetch('/api/crm/players/action', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ playerId: player.id, action: 'GRANT_XP' }),
            });
            player.level += 1;
            player.skillRating += 50;
            this.renderPlayersList();
          } catch {
            player.level += 1;
            this.renderPlayersList();
          }
        },
      });

      return new xb.UIPanel({
        style: {
          width: '100%',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: 6,
          backgroundColor: 'rgba(15, 23, 42, 0.85)',
          borderRadius: 8,
          borderColor: isPro ? '#f59e0b' : '#334155',
          borderWidth: 1,
        },
        children: [
          new xb.UIPanel({
            style: { flexDirection: 'row', alignItems: 'center', gap: 6 },
            children: [
              new xb.UIText({
                text: `[${player.badge}]`,
                style: { fontSize: 11, fontWeight: 'bold', color: badgeColor },
              }),
              new xb.UIPanel({
                style: { flexDirection: 'column' },
                children: [
                  new xb.UIText({
                    text: `${player.gamertag} (Lv.${player.level})`,
                    style: { fontSize: 12, fontWeight: 'bold', color: '#ffffff' },
                  }),
                  new xb.UIText({
                    text: `${player.setup} • ${player.region}`,
                    style: { fontSize: 10, color: '#94a3b8' },
                  }),
                ],
              }),
            ],
          }),
          new xb.UIPanel({
            style: { flexDirection: 'row', alignItems: 'center', gap: 6 },
            children: [
              new xb.UIText({
                text: player.status,
                style: {
                  fontSize: 10,
                  fontWeight: 'bold',
                  color: player.status === 'IN CONTEST' ? '#ef4444' : '#22c55e',
                },
              }),
              grantBtn,
            ],
          }),
        ],
      });
    });

    // Replace children in container
    while (this.playerListContainer.children.length > 0) {
      this.playerListContainer.remove(this.playerListContainer.children[0]);
    }
    for (const child of newChildren) {
      this.playerListContainer.add(child);
    }
  }

  public update(): void {
    // Periodically update CCU
  }
}
