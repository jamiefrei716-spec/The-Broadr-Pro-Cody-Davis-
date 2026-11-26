import * as xb from 'xrblocks';
import { ImageResizeOptimizer } from './ImageResizeOptimizer.ts';

export interface PhotoEntry {
  title: string;
  imageSrc: string;
  category: string;
  event: string;
  year: string;
  trick: string;
  description: string;
}

export const CAREER_PHOTOS: PhotoEntry[] = [
  {
    title: 'Damn Am Minneapolis Champion',
    imageSrc: '/photos/cody_damnam_win.jpg',
    category: 'The Boardr Contest Victory',
    event: 'The Boardr Damn Am Minneapolis Finals',
    year: '2014',
    trick: '1st Place Overall Champion Trophy',
    description: 'Cody Davis on the 1st place podium hoist surrounded by the Twin Cities skate community after landing an untouchable final run.',
  },
  {
    title: 'Signature 360 Flip over 4-Stair',
    imageSrc: '/photos/cody_360_flip.jpg',
    category: 'Signature Technical Street',
    event: 'Street Plaza Jam & Video Filming',
    year: '2017',
    trick: '360 Flip (Tre Flip) Clean Catch',
    description: 'Cody Davis floating his trademark 360 flip with perfect concave catch and textbook bolts landing down the stairs.',
  },
  {
    title: 'Crooked Grind on Street Handrail',
    imageSrc: '/photos/cody_rail_grind.jpg',
    category: 'Heavy Rail Street Video Part',
    event: 'Minnesota Moment / Trog Lock Filming',
    year: '2017',
    trick: 'Crooked Grind (Sparks Flying)',
    description: 'Pinched front truck locked into an aggressive crooked grind down a heavy street kink rail with night floodlights and crowd.',
  },
  {
    title: 'adidas Skate Copa at The Berrics',
    imageSrc: '/photos/cody_skate_copa.jpg',
    category: 'Pro Team Competition',
    event: 'adidas Skate Copa Championship Finals',
    year: '2016',
    trick: '3rd Lair Team Standout',
    description: 'Representing Minneapolis skate shop 3rd Lair in the nationwide finals at The Berrics, taking individual 1st place in qualifiers.',
  },
];

export class CareerGalleryCard {
  public card: xb.UICard;
  private currentPhotoIndex = 0;
  private imageOptimizer = new ImageResizeOptimizer();
  private isExpanded = false;

  // UI elements to update
  private mainImage!: xb.UIImage;
  private titleText!: xb.UIText;
  private categoryText!: xb.UIText;
  private eventText!: xb.UIText;
  private trickText!: xb.UIText;
  private descText!: xb.UIText;
  private counterText!: xb.UIText;
  private expandButton!: xb.UIButton;

  constructor() {
    this.card = this.buildCard();
    this.preloadAllPhotos();
  }

  private async preloadAllPhotos(): Promise<void> {
    for (const p of CAREER_PHOTOS) {
      try {
        await this.imageOptimizer.loadOptimizedImage(p.imageSrc);
      } catch (e) {
        console.warn('Could not preload photo:', p.imageSrc, e);
      }
    }
  }

  private buildCard(): xb.UICard {
    const photo = CAREER_PHOTOS[0];

    // 1. Header
    const header = new xb.UIPanel({
      style: {
        width: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingBottom: 8,
        borderWidth: 0,
        borderColor: 'rgba(255, 255, 255, 0.15)',
      },
      children: [
        new xb.UIPanel({
          style: { flexDirection: 'row', alignItems: 'center', gap: 10 },
          children: [
            new xb.UIIcon({ icon: 'photo_camera', style: { width: 28, height: 28, color: '#f59e0b' } }),
            new xb.UIPanel({
              style: { flexDirection: 'column' },
              children: [
                new xb.UIText({
                  text: 'CODY DAVIS CAREER GALLERY',
                  style: { fontSize: 20, fontWeight: 'bold', color: '#ffffff' },
                }),
                new xb.UIText({
                  text: 'THE BOARDR & PRO VIDEO ARCHIVES',
                  style: { fontSize: 13, color: '#38bdf8' },
                }),
              ],
            }),
          ],
        }),
        (this.counterText = new xb.UIText({
          text: `1 / ${CAREER_PHOTOS.length}`,
          style: { fontSize: 14, fontWeight: 'bold', color: '#94a3b8' },
        })),
      ],
    });

    // 2. Main Photo Image Viewer with smooth resizing and transition support
    this.mainImage = new xb.UIImage({
      src: photo.imageSrc,
      ariaLabel: photo.title,
      style: {
        width: '100%',
        height: 220,
        borderRadius: 14,
        objectFit: 'cover',
        borderColor: '#38bdf8',
        borderWidth: 1.5,
        opacity: 1.0,
      },
    });

    // 3. Photo Meta Information
    this.categoryText = new xb.UIText({
      text: photo.category.toUpperCase(),
      style: { fontSize: 12, fontWeight: 'bold', color: '#f59e0b' },
    });

    this.titleText = new xb.UIText({
      text: photo.title,
      style: { fontSize: 22, fontWeight: 'bold', color: '#ffffff' },
    });

    this.eventText = new xb.UIText({
      text: `★ EVENT: ${photo.event} (${photo.year})`,
      style: { fontSize: 13, color: '#38bdf8' },
    });

    this.trickText = new xb.UIText({
      text: `★ KEY MOVE: ${photo.trick}`,
      style: { fontSize: 13, color: '#f87171', fontWeight: 'bold' },
    });

    this.descText = new xb.UIText({
      text: photo.description,
      style: { fontSize: 13, lineHeight: 1.35, color: '#cbd5e1' },
    });

    const infoPanel = new xb.UIPanel({
      style: {
        width: '100%',
        flexDirection: 'column',
        gap: 6,
        padding: 12,
        backgroundColor: 'rgba(30, 41, 59, 0.75)',
        borderRadius: 12,
      },
      children: [
        this.categoryText,
        this.titleText,
        this.eventText,
        this.trickText,
        this.descText,
      ],
    });

    // 4. Photo Navigation Buttons & Zoom Expand Button
    const prevBtn = new xb.UIButton({
      label: 'PREVIOUS',
      icon: 'arrow_back',
      ariaLabel: 'View previous career photo',
      style: { flexGrow: 1, height: 38, backgroundColor: '#334155' },
      onClick: () => this.previousPhoto(),
    });

    const nextBtn = new xb.UIButton({
      label: 'NEXT PHOTO',
      icon: 'arrow_forward',
      ariaLabel: 'View next career photo',
      style: { flexGrow: 1, height: 38, backgroundColor: '#0284c7' },
      onClick: () => this.nextPhoto(),
    });

    this.expandButton = new xb.UIButton({
      label: 'EXPAND VIEW',
      icon: 'zoom_out_map',
      ariaLabel: 'Toggle full-scale image zoom expansion',
      style: { width: 140, height: 38, backgroundColor: '#8b5cf6' },
      onClick: () => this.toggleExpand(),
    });

    const navRow = new xb.UIPanel({
      style: { width: '100%', flexDirection: 'row', gap: 10 },
      children: [prevBtn, this.expandButton, nextBtn],
    });

    // 5. Published Music & Video Part Credits Footer
    const soundtrackInfo = new xb.UIPanel({
      style: {
        width: '100%',
        flexDirection: 'column',
        gap: 4,
        padding: 10,
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        borderRadius: 10,
        borderColor: '#e11d48',
        borderWidth: 1,
      },
      children: [
        new xb.UIText({
          text: 'PUBLISHED SOUNDTRACK DISCOGRAPHY',
          style: { fontSize: 12, fontWeight: 'bold', color: '#e11d48' },
        }),
        new xb.UIText({
          text: '1. "Oh Mandy" by The Spinto Band (Minnesota Moment, 2008)\n2. "Treat Me Right" by Eddie Finley (Trog Lock, 2017)\n3. The Boardr Live Tampa Pro Skatepunk Jams',
          style: { fontSize: 11, lineHeight: 1.3, color: '#94a3b8' },
        }),
      ],
    });

    // Main Card Frame
    const card = new xb.UICard({
      size: { width: 0.64, height: 'auto' },
      manipulation: true,
      edge: true,
      style: {
        flexDirection: 'column',
        gap: 12,
        padding: 16,
        backgroundColor: 'rgba(10, 15, 30, 0.92)',
        borderRadius: 18,
        borderColor: '#38bdf8',
        borderWidth: 1.5,
      },
      children: [
        new xb.UIExitButton(),
        header,
        this.mainImage,
        infoPanel,
        navRow,
        soundtrackInfo,
      ],
    });

    // Position floating in the park near the plaza rail
    card.position.set(-1.8, 1.45, -0.6);
    card.rotation.y = 0.55;
    return card;
  }

  public toggleExpand(): void {
    this.isExpanded = !this.isExpanded;
    if (this.isExpanded) {
      this.card.size = { width: 1.05, height: 'auto' };
      this.mainImage.style.height = 360;
      this.expandButton.label = 'COMPACT VIEW';
      this.expandButton.icon = 'zoom_in_map';
      this.card.position.set(-1.4, 1.55, -0.9);
    } else {
      this.card.size = { width: 0.64, height: 'auto' };
      this.mainImage.style.height = 220;
      this.expandButton.label = 'EXPAND VIEW';
      this.expandButton.icon = 'zoom_out_map';
      this.card.position.set(-1.8, 1.45, -0.6);
    }
  }

  public nextPhoto(): void {
    this.currentPhotoIndex = (this.currentPhotoIndex + 1) % CAREER_PHOTOS.length;
    this.updateDisplayWithSmoothTransition();
  }

  public previousPhoto(): void {
    this.currentPhotoIndex = (this.currentPhotoIndex - 1 + CAREER_PHOTOS.length) % CAREER_PHOTOS.length;
    this.updateDisplayWithSmoothTransition();
  }

  private updateDisplayWithSmoothTransition(): void {
    const photo = CAREER_PHOTOS[this.currentPhotoIndex];
    this.counterText.text = `${this.currentPhotoIndex + 1} / ${CAREER_PHOTOS.length}`;
    this.categoryText.text = photo.category.toUpperCase();
    this.titleText.text = photo.title;
    this.eventText.text = `★ EVENT: ${photo.event} (${photo.year})`;
    this.trickText.text = `★ KEY MOVE: ${photo.trick}`;
    this.descText.text = photo.description;

    // Use ImageResizeOptimizer for smooth cross-fade and dynamic aspect matching
    const baseWidth = this.isExpanded ? 1.05 : 0.64;
    this.imageOptimizer.startCrossFade(
      this.mainImage,
      this.card,
      photo.imageSrc,
      baseWidth
    );
  }
}
