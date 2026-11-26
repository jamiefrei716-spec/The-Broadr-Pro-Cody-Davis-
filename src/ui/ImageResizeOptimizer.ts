import * as THREE from 'three';
import * as xb from 'xrblocks';

/**
 * ImageResizeOptimizer
 * Manages image preloading, texture caching with mipmapping and SRGB color space,
 * intrinsic aspect ratio calculation for seamless card/panel resizing,
 * and smooth cross-fade transitions when switching photos.
 */
export class ImageResizeOptimizer {
  private textureCache = new Map<string, THREE.Texture>();
  private aspectCache = new Map<string, number>();
  private isTransitioning = false;
  private fadeProgress = 1.0;
  private fadeDuration = 0.28; // seconds
  private fadeCallback?: () => void;

  /**
   * Preloads an image, computes its intrinsic aspect ratio, and prepares an optimized texture.
   */
  public async loadOptimizedImage(src: string): Promise<{ texture: THREE.Texture; aspectRatio: number }> {
    if (this.textureCache.has(src) && this.aspectCache.has(src)) {
      return {
        texture: this.textureCache.get(src)!,
        aspectRatio: this.aspectCache.get(src)!,
      };
    }

    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const aspectRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
        const texture = new THREE.Texture(img);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.generateMipmaps = true;
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.needsUpdate = true;

        this.textureCache.set(src, texture);
        this.aspectCache.set(src, aspectRatio);

        resolve({ texture, aspectRatio });
      };
      img.onerror = (err) => reject(err);
      img.src = src;
    });
  }

  /**
   * Triggers a smooth opacity cross-fade transition on a target UI image element.
   */
  public startCrossFade(
    targetImage: xb.UIImage,
    targetCard: xb.UICard,
    newSrc: string,
    baseWidth: number,
    onComplete?: () => void
  ): void {
    if (this.isTransitioning) return;
    this.isTransitioning = true;
    this.fadeProgress = 0;

    // Step 1: Smoothly fade down
    let elapsed = 0;
    const fadeOutInterval = setInterval(() => {
      elapsed += 0.03;
      const t = elapsed / (this.fadeDuration / 2);
      targetImage.style.opacity = Math.max(0.05, 1.0 - t);

      if (elapsed >= this.fadeDuration / 2) {
        clearInterval(fadeOutInterval);

        // Step 2: Swap source and adjust card aspect ratio smoothly
        targetImage.src = newSrc;
        const cachedAspect = this.aspectCache.get(newSrc) || 16 / 9;

        // Maintain width and adapt height to prevent image cropping
        const targetHeight = Math.round(baseWidth / cachedAspect * 320);
        targetImage.style.height = targetHeight;

        // Step 3: Fade in
        let inElapsed = 0;
        const fadeInInterval = setInterval(() => {
          inElapsed += 0.03;
          const inT = inElapsed / (this.fadeDuration / 2);
          targetImage.style.opacity = Math.min(1.0, 0.05 + inT * 0.95);

          if (inElapsed >= this.fadeDuration / 2) {
            clearInterval(fadeInInterval);
            targetImage.style.opacity = 1.0;
            this.isTransitioning = false;
            onComplete?.();
          }
        }, 30);
      }
    }, 30);
  }

  public getAspectRatio(src: string): number {
    return this.aspectCache.get(src) || 16 / 9;
  }
}
