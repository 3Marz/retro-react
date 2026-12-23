import { Suspense, useState } from 'react';
import { SallaAppsIcons } from '@salla.sa/twilight-components-react/apps-icons';
import { SallaContacts } from '@salla.sa/twilight-components-react/contacts';
import { SallaSocial } from '@salla.sa/twilight-components-react/social';
import { SallaMenu } from '@salla.sa/twilight-components-react/menu';
import { SallaTrustBadges } from '@salla.sa/twilight-components-react/trust-badges';
import { SallaPayments } from '@salla.sa/twilight-components-react/payments';
import { useQuery } from '@tanstack/react-query';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { HookSlot, useIsClient } from '@salla.sa/twilight-theme-engine/hooks';
import { Link, Image } from '@salla.sa/twilight-theme-engine/common';
import { ImageModal } from '@salla.sa/twilight-theme-engine/modal';
import { MadeWithSalla } from '@salla.sa/twilight-theme-engine/layout';
import { menu } from '@salla.sa/twilight-theme-engine/api/menu';
import { settingString } from '../../lib/settingValue';
import { openStoreSwitcher } from '../../lib/storeSwitchers';
import { LanguagesIcon } from '../icons';

/** Salla's value-added-tax badge icon (70×70, CDN-resized) — a platform
 *  asset shared by every store, not specific to any one theme. */
const TAX_ICON_URL =
  'https://cdn.salla.network/cdn-cgi/image/fit=scale-down,width=70,height=70,onerror=redirect,format=auto/images/tax.png?v=2.0.5';

/**
 * The store's value-added-tax registration: the tax number, plus the certificate as
 * the tax icon that opens the certificate image full size in a modal. Nothing shows
 * when the store has no tax number.
 */
function FooterTax() {
  const { store } = useTwilight();
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const number = store.settings?.tax?.number;
  const certificate = store.settings?.tax?.certificate;
  if (!number) return null;

  return (
    <div
      data-testid="store-footer-tax"
      className="store-footer__tax flex items-end gap-2 rtl:space-x-reverse"
    >
      {certificate && (
        <>
          <button
            type="button"
            data-testid="store-footer-tax-certificate"
            className="store-footer__tax-cert shrink-0"
            aria-label={t('common.elements.tax_certificate', 'Tax Certificate')}
            aria-haspopup="dialog"
            onClick={() => setOpen(true)}
          >
            <img
              src={TAX_ICON_URL}
              alt={t('common.elements.tax_certificate', 'Tax Certificate')}
              width={40}
              height={50}
              loading="lazy"
              decoding="async"
              className="w-10 rounded-sm transition-opacity hover:opacity-80"
            />
          </button>
          {/* Its own boundary: the modal's code loads lazily, and the footer must not wait for it
              to hydrate (see `ThemeLayout`). */}
          <Suspense fallback={null}>
            <ImageModal
              isOpen={open}
              onClose={() => setOpen(false)}
              src={certificate}
              alt={t('common.elements.tax_certificate', 'Tax Certificate')}
              title={t('common.elements.tax_certificate', 'Tax Certificate')}
            />
          </Suspense>
        </>
      )}
      <div>
        <p className="mb-1 text-sm opacity-70">
          {t('common.elements.tax_number', 'Tax Number')}
        </p>
        <b className="text-sm">{number}</b>
      </div>
    </div>
  );
}

/** Saudi Business Center (SBC) logo, CDN-versioned like the tax icon -- also a
 *  platform asset, not theme-specific. */
const SBC_ICON_URL = 'https://cdn.salla.network/images/sbc.png?v=2.0.5';

/**
 * The store's Saudi Business Center certificate: a "Trusted by Business Platform" badge that
 * opens the certificate's page on the SBC site so visitors can verify the merchant. Nothing
 * shows when the store has no certificate.
 */
function FooterSbc() {
  const { store } = useTwilight();
  const { t } = useTranslation();
  const id = store.settings?.certificate?.id;
  if (!id) return null;

  return (
    <a
      href={`https://eauthenticate.saudibusiness.gov.sa/certificate-details/${encodeURIComponent(id)}`}
      target="_blank"
      rel="noopener noreferrer"
      data-testid="store-footer-sbc"
      className="store-footer__sbc flex items-center gap-2.5 transition-opacity hover:opacity-75"
    >
      <img
        src={SBC_ICON_URL}
        alt={`SBC ${id}`}
        width={56}
        height={40}
        loading="lazy"
        decoding="async"
        className="h-10 w-14 rounded-sm"
      />
      <div>
        <p className="text-xs opacity-70">
          {t('blocks.footer.sbc_trusted_by', 'Trusted by')}
        </p>
        <b className="text-sm">{t('blocks.footer.sbc_platform', 'Business Platform')}</b>
      </div>
    </a>
  );
}

/** Trust badges, the tax registration and the SBC badge, side by side (wrapping on narrow columns). */
function FooterTrust({ dark, centered }: { dark: boolean; centered: boolean }) {
  return (
    <div
      data-testid="store-footer-trust"
      className={`store-footer__trust flex flex-wrap items-end gap-x-4 gap-y-3${centered ? ' justify-center' : ''}`}
    >
      <FooterTax />
      <FooterSbc />
      <SallaTrustBadges {...(dark ? { dark: true } : {})} />
    </div>
  );
}

/**
 * The footer's own menu of ("important") links -- skipped entirely when
 * `inSheet`, for a theme that opens it from somewhere else of its own (a
 * mobile account sheet, a dedicated links screen, …) instead; showing it
 * again down here would just be a redundant second copy. `heading` wraps it
 * in the grid layout's own `.store-footer__links` column; the centered
 * layout's inline row has none. Nothing shows once the footer menu comes back
 * empty.
 */
function FooterLinksMenu({
  inSheet,
  className,
  heading,
}: {
  inSheet: boolean;
  className: string;
  heading?: string;
}) {
  const { locale } = useTranslation();
  const { theme } = useTwilight();
  const settings = theme?.settings as Record<string, unknown> | undefined;
  // Loaded and empty: no column, so no heading over nothing. Shown while loading.
  const { data: items, isSuccess } = useQuery({
    queryKey: ['menus', 'footer', locale],
    queryFn: () => menu.footer(),
    staleTime: 5 * 60 * 1000,
    enabled: !inSheet,
  });
  // `disable_salla_menu` hides the platform's "important links" footer menu.
  if (inSheet || settings?.disable_salla_menu || (isSuccess && !items?.length)) return null;

  const links = <SallaMenu source="footer" className={className} suppressHydrationWarning />;
  if (!heading) return links;

  return (
    <div className="store-footer__links">
      <h3>{heading}</h3>
      {links}
    </div>
  );
}

/**
 * The language / currency trigger in the footer's bottom row (Twig's
 * `lang_button_bottom`). Opens the same localization modal the header drawer
 * uses, or the app's own sheet inside the Salla app. Rendered only when the
 * store actually has more than one language or currency.
 */
function FooterLocalization() {
  const { store, currency } = useTwilight();
  const { languageName } = useTranslation();
  if (!store?.settings?.is_multilingual && !store?.settings?.currencies_enabled) return null;

  const currencyLabel = currency?.symbol || currency?.code || '';

  return (
    <button
      type="button"
      className="store-footer__localization inline-flex items-center gap-1.5 text-sm"
      onClick={() => openStoreSwitcher('language')}
    >
      <LanguagesIcon className="h-4 w-4" aria-hidden="true" />
      <span>{languageName}</span>
      {currencyLabel && (
        <>
          <span aria-hidden="true">|</span>
          <span>{currencyLabel}</span>
        </>
      )}
    </button>
  );
}

/** App-store / Google-Play buttons. Nothing shows -- not even the wrapping
 *  div -- when the store has neither link set. */
function FooterApps({ className }: { className: string }) {
  const { store } = useTwilight();
  const { t } = useTranslation();
  // The web component fills its light DOM before React hydrates the footer, a hydration error.
  const isClient = useIsClient();
  if (!store.apps?.appstore && !store.apps?.googleplay) return null;

  return (
    <div data-testid="store-footer-apps" className={`store-footer__apps ${className}`}>
      {isClient && (
        <SallaAppsIcons
          apps={store.apps}
          appsTitle={t('blocks.footer.download_apps', 'Get our apps')}
        />
      )}
    </div>
  );
}

/** The logo link. The columns layout keeps master's logo frame, but places the
 *  store name beside the logo; the centered layout also keeps them on one line.
 *  `sub_logo_footer` replaces the store logo when set, and
 *  `show_store_name_footer` adds the store name. */
function FooterLogo({
  className = '',
  stacked = false,
}: {
  className?: string;
  stacked?: boolean;
}) {
  const { store, theme } = useTwilight();
  const settings = theme?.settings as Record<string, unknown> | undefined;
  const logo = settingString(settings?.sub_logo_footer) || store.logo;
  const showName = settings?.show_store_name_footer !== false;

  return (
    <Link
      to="/"
      className={[
        'store-footer__logo m-0',
        stacked
          ? 'flex flex-row items-center justify-center gap-3 text-center'
          : 'inline-flex items-center gap-3',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {stacked ? (
        <span className="store-footer__logo-mark">
          <Image
            src={logo}
            alt={store.name || 'Store'}
            width={112}
            height={112}
            objectFit="contain"
            className="h-full w-full"
          />
        </span>
      ) : (
        <Image
          src={logo}
          alt={store.name || 'Store'}
          width={150}
          height={44}
          objectFit="contain"
          className="h-11 w-auto max-w-[180px]"
        />
      )}
      {showName && store.name && <span className="store-footer__name">{store.name}</span>}
    </Link>
  );
}

/** Merchant-authored description HTML -- mirrors the Twig theme's
 *  `store.description|raw`. Renders nothing when the store has none set. */
function FooterDescription({ className }: { className: string }) {
  const { store } = useTwilight();
  if (!store.description) return null;
  return (
    <div
      className={`store-footer__desc ${className}`}
      dangerouslySetInnerHTML={{ __html: store.description }}
    />
  );
}

/** The store's phone and email as one "Contact us: …" row under the description
 *  (`<salla-contacts>`'s compact `isHeader` layout, which shows only those two).
 *  Renders nothing when the store has neither. */
function FooterContacts({ className }: { className: string }) {
  const { store } = useTwilight();
  const { t } = useTranslation();
  // The web component fills its light DOM before React hydrates the footer, a hydration error.
  const isClient = useIsClient();
  if (!store.contacts?.phone && !store.contacts?.email) return null;
  return (
    <div className={`store-footer__contacts ${className}`}>
      {isClient && (
        <SallaContacts
          contacts={store.contacts}
          contactsTitle={t('blocks.footer.social', 'Contact us')}
          isHeader
        />
      )}
    </div>
  );
}

/** The store's contacts (WhatsApp, mobile, phone, email, Telegram) as their own
 *  labeled column, one row per channel, as in Twig Raed's footer. Renders nothing
 *  when the store has none, or in the account sheet, which lists them itself. */
function FooterContactsColumn({ inSheet }: { inSheet: boolean }) {
  const { store } = useTwilight();
  const { t } = useTranslation();
  // See FooterContacts: the web component would fill its light DOM before hydration.
  const isClient = useIsClient();
  const contacts = store.contacts;
  const hasAny = Object.values(contacts ?? {}).some(Boolean);
  if (inSheet || !hasAny) return null;

  return (
    <div className="store-footer__contact-list">
      <h3>{t('blocks.footer.social', 'Contact us')}</h3>
      {isClient && <SallaContacts contacts={contacts} hideTitle />}
    </div>
  );
}

/** Centered layout: logo, description, contacts, social, footer menu, trust
 *  badges and app buttons stacked as one centered column. */
function FooterCenteredBody({ inSheet, isDark }: { inSheet: boolean; isDark: boolean }) {
  return (
    <div className="container mx-auto flex max-w-2xl flex-col items-center gap-6 text-center">
      <FooterLogo className="" />
      <FooterDescription className="" />
      <FooterContacts className="" />
      <SallaSocial />

      <FooterLinksMenu
        inSheet={inSheet}
        className="store-footer__menu store-footer__menu--inline"
      />

      <FooterTrust dark={isDark} centered />

      <FooterApps className="flex flex-col items-center gap-3" />
    </div>
  );
}

/** Columns layout, as master's `footer.twig`: a six-column grid with the brand
 *  (centered logo / name / description / social / trust) over two shares, the
 *  footer menu, the store's contacts, and the app buttons over the last two. */
function FooterColumnsBody({ inSheet, isDark }: { inSheet: boolean; isDark: boolean }) {
  const { t } = useTranslation();

  return (
    <div className="container grid grid-cols-1 gap-8 lg:grid-cols-6 lg:gap-6">
      <div className="store-footer__brand lg:col-span-2 rtl:lg:pl-20 ltr:lg:pr-20 gap-2 text-center flex flex-col justify-center items-center">
        <FooterLogo stacked />
        <FooterDescription className="max-w-sm leading-6" />
        <div className="store-footer__social hidden lg:block mt-4">
          <SallaSocial className="mb-6" />
        </div>
        <FooterTrust dark={isDark} centered />
      </div>

      <FooterLinksMenu
        inSheet={inSheet}
        className="store-footer__menu store-footer__menu--stacked"
        heading={t('blocks.footer.important_links', 'Important links')}
      />

      <FooterContactsColumn inSheet={inSheet} />

      <FooterApps className="lg:col-span-2 rtl:lg:pr-20 ltr:lg:pl-20" />
    </div>
  );
}

export interface FooterProps {
  /**
   * Renders as a plain `<div>` (no second `<footer>` landmark) with the
   * `footer:start` / `footer:end` hook slots skipped -- for a theme that
   * repeats these widgets somewhere other than the page's own footer (a
   * mobile sheet, for example) rather than rendering the real page footer a
   * second time.
   */
  inSheet?: boolean;
}

/**
 * Storefront footer.
 *
 * Fork of the engine `Footer` -- same data, but the columns layout follows
 * master's Twig footer: a six-column grid with the centered brand (logo / name /
 * description / desktop social / trust) over two shares, the footer menu, the
 * store's contacts, and the app buttons over the last two. The skin lives in
 * `04-components/footer.scss` (primary-dark band, base-50 light variant, master's
 * link/social/payment treatments). The store's contacts get their own "Contact
 * us" column instead of a lone phone / email row under the description, and the
 * "Important links" column hides when the footer menu is empty. Upgrade notes:
 * `FORKS.md`.
 *
 * Two layouts, chosen by the `footer_layout` theme setting:
 *  - **columns** (default): logo / description / social / trust badges, the
 *    footer menu ("important links"), and app-store buttons, side by side.
 *  - **centered**: the same pieces stacked as one centered column, with the
 *    footer menu laid out as an inline, pipe-separated row.
 *
 * Styling for the handful of pieces rendered by web components this owns no
 * markup for (`<salla-social>`'s `.social-link` icons, `<salla-menu>`'s
 * `.s-menu-footer-item` rows, `<salla-payments>`'s `.s-payments-list-item`
 * icons) is the consuming theme's own responsibility, the same way
 * `inSheet`'s own presentation is -- this component owns structure and data,
 * not every pixel.
 */
export function Footer({ inSheet = false }: FooterProps = {}) {
  const { store, theme } = useTwilight();
  const { t } = useTranslation();
  const year = new Date().getFullYear();
  const settings = theme.settings as Record<string, unknown> | undefined;
  const isCentered = settings?.footer_layout === 'centered';
  const isDark = !!settings?.footer_is_dark;

  const Root = inSheet ? 'div' : 'footer';

  return (
    <Root
      className={`store-footer store-footer--${isCentered ? 'centered' : 'columns'}${
        inSheet ? ' store-footer--sheet' : ''
      }`}
      suppressHydrationWarning
    >
      {!inSheet && <HookSlot name="footer:start" />}

      <div aria-label="footer" className="store-footer__inner">
        {isCentered ? (
          <FooterCenteredBody inSheet={inSheet} isDark={isDark} />
        ) : (
          <FooterColumnsBody inSheet={inSheet} isDark={isDark} />
        )}
      </div>

      <div className="store-footer__bottom container flex flex-col md:flex-row items-center justify-between gap-6 py-4 text-center">
        {settings?.lang_button_bottom !== false && <FooterLocalization />}

        <SallaPayments />

        <span className="copyright-text text-xs md:text-sm">
          <HookSlot
            name="copyright"
            context={{ storeName: store.name }}
            fallback={
              <>
                {t('blocks.footer.copyright', 'All rights reserved')}{' '}
                <Link to="/">{store.name}</Link> © {year}
                <MadeWithSalla className="ms-2" />
              </>
            }
          />
        </span>
      </div>

      {!inSheet && <HookSlot name="footer:end" />}
    </Root>
  );
}
