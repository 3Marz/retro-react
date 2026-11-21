import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { settingString } from '../../lib/settingValue';

/**
 * The provider's `skeleton` slot, shown until the store settings are ready.
 *
 * Ports the Twig theme's `.loader-init`: the merchant's `sub_loading_image`, or
 * the store logo, centred on the theme's base background. Styling:
 * `04-components/loading-screen.scss`.
 */
export function ThemeLoadingScreen() {
  const { store, theme } = useTwilight();
  const settings = theme?.settings as Record<string, unknown> | undefined;
  const image = settingString(settings?.sub_loading_image) || store?.logo;

  return (
    <div className="theme-loading-screen" role="status" aria-live="polite">
      {image ? <img src={image} alt={store?.name || ''} width={150} height={150} /> : null}
    </div>
  );
}
