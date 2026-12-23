import { useEffect, useRef, useState } from 'react';
import { useRouterState } from '@tanstack/react-router';
import { SallaSearch } from '@salla.sa/twilight-components-react/search';
import { SallaSocial } from '@salla.sa/twilight-components-react/social';
import { SallaUserMenu } from '@salla.sa/twilight-components-react/user-menu';
import { SallaCartSummary } from '@salla.sa/twilight-components-react/cart-summary';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { HookSlot } from '@salla.sa/twilight-theme-engine/hooks';
import { Image } from '@salla.sa/twilight-theme-engine/common';
import { color } from '@salla.sa/twilight-theme-engine/utils';
import { MapPinIcon, SearchIcon, ShoppingBagIcon } from '../icons';
import { useAppSafeAreaTop } from '../../hooks/useAppSafeAreaTop';
import { useNavHasContent } from '../../hooks/useNavHasContent';
import { HOME_ROUTE_ID, PRODUCT_ROUTE_ID } from '../../lib/routeIds';
import { settingString } from '../../lib/settingValue';
import { HeaderMainMenu } from './HeaderMainMenu';
import { HeaderNav } from './HeaderNav';
import { HeaderTopnav } from './HeaderTopnav';
import { PageAdvertisements } from './PageAdvertisements';

/** Opens the Salla search modal (the `<SallaSearch />` at the end of the header). */
const openSearch = () => window.salla?.event?.dispatch('search::open');

const openScopes = () => window.salla?.event?.dispatch('scopes::open');

// What the component will render: <salla-social> skips WhatsApp.
const hasSocialLinks = (social?: object) =>
  Object.entries(social ?? {}).some(([key, value]) => Boolean(value) && key !== 'whatsapp');

const HEADER_HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

/**
 * The header's foreground follows its background: dark backgrounds get white
 * text/icons, light ones keep the theme's dark text. `header_bg_color` defaults
 * to black, so an unset or invalid value stays white-on-dark.
 */
function headerIsOnDark(value: string): boolean {
  if (!HEADER_HEX.test(value)) return true;
  const hex =
    value.length === 4
      ? `#${value[1]}${value[1]}${value[2]}${value[2]}${value[3]}${value[3]}`
      : value;
  return color(hex).isDark;
}

/** Search trigger — opens the Salla search modal via the `search::open` event. */
function SearchButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      className="header-action site-header__search"
      aria-label={label}
      onClick={openSearch}
    >
      <SearchIcon aria-hidden="true" />
    </button>
  );
}

/** Branch / scope trigger — opens `<SallaScopes>` (mounted in `ThemeLayout`) via the
 * `scopes::open` event. Icon-only; the current scope name is the accessible label. */
function ScopeButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      data-testid="store-header-scope-btn"
      className="header-action site-header__scope"
      aria-label={label}
      aria-haspopup="dialog"
      title={label}
      onClick={openScopes}
    >
      <MapPinIcon aria-hidden="true" />
    </button>
  );
}

/** Store name, description and social links, under the main bar. The store's
 *  phone and email are in the footer, under its description. */
function HeaderIntro({ isHomePage }: { isHomePage: boolean }) {
  const { store } = useTwilight();
  // The page's `<h1>` on home. `isHomePage` is the route match, which the server
  // and the client agree on (unlike `useIsHome()`, e.g. on a 404), so the `<h1>`
  // is in the SSR HTML without a hydration mismatch.
  const Title = isHomePage ? 'h1' : 'p';
  const hasSocial = hasSocialLinks(store?.social);

  return (
    <div className="site-header__intro">
      <div className="container site-header__intro-inner">
        <Title className="site-header__intro-title">{store?.name}</Title>
        {store?.description && (
          <div
            className="site-header__intro-text"
            // Merchant-authored HTML, mirrors the Twig theme's `store.description|raw`.
            dangerouslySetInnerHTML={{ __html: store.description }}
          />
        )}
        {/* The slot reserves the loaded row's space in the SSR HTML (header.scss). */}
        <div className={`site-header__social-slot${hasSocial ? ' has-links' : ''}`}>
          <SallaSocial className="site-header__social" />
        </div>
      </div>
    </div>
  );
}

/**
 * Rebuilt storefront header — swapped in via `<TwilightProvider layout={ThemeLayout}>`.
 *
 * Two layouts, chosen by the `header_layout` theme setting:
 *  - **lite** (default): centered logo, a menu button that opens the slide-in
 *    drawer, action icons, then a store-name / description / social row.
 *  - **default**: a `lg+` top bar ({@link HeaderTopnav}) with the footer menu +
 *    language / branch / currency switchers, then a row of logo · horizontal
 *    mega-menu (`HeaderMainMenu`) · action icons. Below `lg` it collapses to the
 *    same mobile bar as lite (burger + drawer + icons).
 *
 * The menu opens a slide-in drawer at every breakpoint ({@link HeaderNav}); the
 * search icon opens the Salla search modal through the `search::open` event
 * (the `<SallaSearch />` instance mounted at the end of this header). Styling
 * lives in `styles/04-components/header.scss`. The `header:start` / `header:end`
 * hook slots are kept for installed apps.
 *
 * The drawer's open state can be lifted: pass `navOpen` + `onNavOpenChange` and
 * the header renders controlled (ThemeLayout does this so the mobile bottom bar
 * shares the same drawer). Left unset, the header owns the state itself.
 */
interface HeaderProps {
  navOpen?: boolean;
  onNavOpenChange?: (open: boolean) => void;
}

export function Header({ navOpen: navOpenProp, onNavOpenChange }: HeaderProps = {}) {
  const { store, theme } = useTwilight();
  const { t } = useTranslation();
  const isDefaultLayout = theme?.settings?.header_layout === 'default';
  const stickyEnabled = theme?.settings?.header_is_sticky === true;
  const settings = theme?.settings as Record<string, unknown> | undefined;
  const headerBg = settingString(settings?.header_bg_color) || '#000000';
  // Foreground is derived from the merchant's background, replacing the old
  // `header_is_dark` switch. Set on the header itself so SSR paints it.
  const headerOnDark = headerIsOnDark(headerBg);
  const showTopnav = settings?.header_show_topnav !== false;
  // Twig's `sub_logo_header`: an alternate logo, falling back to the store logo.
  const headerLogo = settingString(settings?.sub_logo_header) || store?.logo;
  const navHasContent = useNavHasContent();
  const [navOpenState, setNavOpenState] = useState(false);
  const navOpen = navOpenProp ?? navOpenState;
  const setNavOpen = (open: boolean) => {
    if (navOpenProp === undefined) setNavOpenState(open);
    onNavOpenChange?.(open);
  };
  const [scrolled, setScrolled] = useState(false);
  // Route match, not the `body` route class (`ROUTE_CLASS_MAP`, set from a
  // client effect) — during a pending client-side navigation *into* the
  // product page the body class can still read the *previous* route for a
  // moment (e.g. `.index`), leaving the mobile header visible until the
  // navigation settles. This is correct from the first tick of the
  // transition, matching `MobilePageTitleBar`'s product-page check.
  const isProductPage = useRouterState({
    select: (state) => state.matches.some((match) => match.routeId === PRODUCT_ROUTE_ID),
  });
  // Same for home: `body.index` only exists after hydration, so the SSR home
  // page painted with the mobile header collapsed and then grew (CLS 0.38).
  const isHomePage = useRouterState({
    select: (state) => state.matches.some((match) => match.routeId === HOME_ROUTE_ID),
  });
  // Store name, description, social and contacts under the logo: lite layout only,
  // when `header_show_store_info` is explicitly on (missing counts as off), and
  // on the home page alone unless `header_store_info_home_only` is turned off.
  const introSettings = theme?.settings as
    | { header_show_store_info?: boolean; header_store_info_home_only?: boolean }
    | undefined;
  const showIntro =
    !isDefaultLayout &&
    introSettings?.header_show_store_info === true &&
    (introSettings?.header_store_info_home_only === false || isHomePage);
  const BrandName = isHomePage && !showIntro ? 'h1' : 'span';
  // The bar's reserved box stays in the flow while the bar itself is fixed, so
  // its position is the reliable pin/unpin signal for both layouts.
  const barOuterRef = useRef<HTMLDivElement>(null);
  // Inside the Salla app the pinned bar sits below the status bar, so it must
  // pin when the reserved box reaches that line, not the screen's top edge.
  const safeTop = useAppSafeAreaTop();

  // Pin the main bar on scroll. The reserved box's top reaches the viewport top
  // once everything above the bar (ad + top bar, in either layout) has scrolled
  // away; because the box stays in flow, its top also unpins the bar at the
  // top. A scroll listener is used (not a zero-height sentinel) because the
  // sentinel's zero area did not reliably report intersections.
  useEffect(() => {
    if (!stickyEnabled) {
      setScrolled(false);
      return;
    }

    const outer = barOuterRef.current;
    if (!outer) return;
    const threshold = safeTop + 1;
    // `scrollY > 0` keeps the bar un-pinned at the very top when nothing sits
    // above it (the lite layout with no ad / delivery tag starts at 0).
    const onScroll = () =>
      setScrolled(window.scrollY > 0 && outer.getBoundingClientRect().top <= threshold);

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [stickyEnabled, safeTop]);

  const searchLabel = t('blocks.header.search', 'Search');

  return (
    <header
      className={`site-header site-header--${isDefaultLayout ? 'default' : 'lite'} ${
        headerOnDark ? 'site-header--on-dark' : 'site-header--on-light'
      }${isProductPage ? ' site-header--product' : ''}${
        isHomePage ? ' site-header--home' : ''
      }`}
      suppressHydrationWarning
    >
      {/* The status bar's height inside the Salla app; nothing in a browser (header.scss). */}
      <div className="site-header__safe-area" aria-hidden="true" />
      <HookSlot name="header:start" />

      <div className="site-header__ad">
        <PageAdvertisements />
      </div>

      {/* "Delivering to …" tag (bullet delivery). Phones get it above the bars; on
          desktop it sits in the top nav (default layout) or its own slim row (lite).
          The element renders nothing when the store / market has no bullet delivery. */}
      <div className="site-header__bullet lg:hidden">
        <salla-bullet-delivery-tag data-testid="store-header-bullet-delivery-mobile" />
      </div>
      {isDefaultLayout && showTopnav ? (
        <HeaderTopnav />
      ) : (
        <div className="site-header__bullet site-header__bullet--desktop hidden lg:block">
          <div className="container">
            <salla-bullet-delivery-tag data-testid="store-header-bullet-delivery-desktop" />
          </div>
        </div>
      )}

      <div ref={barOuterRef} className="site-header__bar-outer">
        <div className={`site-header__bar${scrolled ? ' is-scrolled' : ''}`}>
          <div className="container site-header__bar-inner">
            {/* The cell stays when the button goes, so the logo keeps its place. */}
            <div className="site-header__nav-toggle">
              {navHasContent && (
                <button
                  type="button"
                  className="header-action"
                  aria-label={t('blocks.header.main_menu', 'Menu')}
                  aria-expanded={navOpen}
                  onClick={() => setNavOpen(true)}
                >
                  {/* CSS burger — staggered bars that even out on hover/focus
                      (styles: header.scss `.site-header__burger`). */}
                  <span className="site-header__burger" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </span>
                </button>
              )}
            </div>

            <a className="site-header__brand" href={store?.url || '/'}>
              <Image src={headerLogo} alt="" priority width={140} height={48} />
              {/* With no intro row, the home page's only `<h1>` is the store name here,
                  as in the engine Header. */}
              <BrandName className="sr-only">{store?.name || 'Store'}</BrandName>
            </a>

            <div className="site-header__actions">
              <SallaUserMenu avatarOnly showHeader relativeDropdown className="header-action" />
              {store?.scope && (
                <ScopeButton label={store.scope.name || t('blocks.header.branches', 'Branches')} />
              )}
              <SallaCartSummary className="header-action">
                <ShoppingBagIcon slot="icon" aria-hidden="true" />
              </SallaCartSummary>
              <SearchButton label={searchLabel} />
            </div>
          </div>

          {/* Master's default header puts the main menu on its own row under
              the logo, not beside it (`custom-main-menu` after the row). It
              lives inside the bar so the pinned header keeps both rows. */}
          {isDefaultLayout && (
            <div className="site-header__mainmenu-row">
              <div className="container">
                <nav
                  className="site-header__mainmenu"
                  aria-label={t('blocks.header.main_menu', 'Menu')}
                >
                  <HeaderMainMenu />
                </nav>
              </div>
            </div>
          )}
        </div>
      </div>

      {showIntro && <HeaderIntro isHomePage={isHomePage} />}

      <HeaderNav
        open={navOpen}
        onClose={() => setNavOpen(false)}
        logo={headerLogo}
        lite={!isDefaultLayout}
        onDark={headerOnDark}
      />

      <SallaSearch suppressHydrationWarning />

      <HookSlot name="header:end" />
    </header>
  );
}
