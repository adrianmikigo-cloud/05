/* =====================================================================
 * UNIVERSAL WEBSITE MODIFIER — live preview
 * Renders a schematic representation of the configured layout.
 * It updates immediately on every config change. It is a PROPOSED
 * layout diagram, NOT a live rendering of the GitHub project (unless
 * that project was actually loaded — which this tool never does).
 * ===================================================================== */
(function (global) {
  'use strict';

  const UWM = (global.UWM = global.UWM || {});
  const DEVICE_WIDTH = { desktop: '100%', tablet: '760px', mobile: '380px' };

  let device = 'desktop';

  function render(container) {
    const c = UWM.config;
    const theme = UWM.getTheme(c.design.colorTheme);

    // theme palette -> CSS vars
    const vars = [
      '--pv-bg:' + theme.bg,
      '--pv-surface:' + theme.surface,
      '--pv-surface2:' + theme.surface2,
      '--pv-text:' + theme.text,
      '--pv-muted:' + theme.muted,
      '--pv-accent:' + theme.accent,
      '--pv-border:' + theme.border,
    ].join(';');

    const ml = c.mainLayout;
    // per-breakpoint column count driven by the active device
    const colsByDevice = { desktop: ml.columns, tablet: ml.columnsTablet, mobile: ml.columnsMobile };
    const cols = Math.max(1, Math.min(12, colsByDevice[device] || ml.columns));
    // column ratio -> grid template
    const ratioGrid = (() => {
      const r = ml.columnRatio || 'equal';
      if (r === 'equal' || r === 'sidebar') return `repeat(${cols}, 1fr)`;
      const [a, b] = r.split('-').map(Number);
      return `repeat(${a}, ${100 / (a + b)}%) repeat(${b}, ${100 * b / (a + b)}%)`;
    })();
    const layout = UWM.getLayout(c.design.layoutVariant);
    const showLeft = c.sidebars.left.enabled && (ml.sidebarPosition !== 'none' && ml.sidebarPosition !== 'right' || ml.sidebarPosition === 'both')
      || (layout.structure === 'leftSidebar' || layout.structure === 'dualSidebar');
    const showRight = c.sidebars.right.enabled && (ml.sidebarPosition !== 'none' && ml.sidebarPosition !== 'left' || ml.sidebarPosition === 'both')
      || (layout.structure === 'rightSidebar' || layout.structure === 'dualSidebar');

    // header
    const header = c.header;
    const headerBg = UWM.resolveBackground(header.background) === 'transparent' && header.transparent ? 'transparent' : UWM.resolveBackground(header.background);

    let headerHtml = '';
    if (header.mainNav || header.searchBar || header.userMenu) {
      const navItems = c.menus.topHorizontal.enabled ? Array.from({ length: Math.min(c.menus.topHorizontal.items, 5) }, (_, i) => `<span class="pv-nav-item">${'Menu ' + (i + 1)}</span>`).join('') : '';
      const logoSide = header.logoPosition === 'center' ? 'center' : (header.logoPosition === 'right' ? 'end' : 'start');
      let right = '';
      if (header.searchBar) right += `<span class="pv-search">⌕ Search</span>`;
      if (header.userMenu) right += `<span class="pv-user">◉ Account</span>`;
      let left = '';
      if (header.logoPosition !== 'center') left += `<span class="pv-logo">LOGO</span>`;
      let center = header.logoPosition === 'center' ? `<span class="pv-logo">LOGO</span>` : navItems;
      let nav = header.logoPosition === 'center' ? navItems : '';
      headerHtml = `<div class="pv-header" style="height:${header.height}px;background:${headerBg}">
        <div class="pv-header-row" style="justify-content:${logoSide}">
          <div style="display:flex;align-items:center;gap:12px">${left}${center}</div>
          <div style="display:flex;align-items:center;gap:12px">${nav}${right}</div>
        </div>
      </div>`;
      if (header.logoPosition === 'center' && navItems) {
        headerHtml += `<div class="pv-header-nav" style="background:${headerBg}">${navItems}</div>`;
      }
    }

    // mobile menu bar
    let mobileBar = '';
    if (c.menus.mobile.enabled && device !== 'desktop') {
      mobileBar = `<div class="pv-mobilebar" style="height:${c.menus.mobile.height}px;background:${UWM.resolveBackground(c.menus.mobile.bgColor)}">☰ <span style="color:${c.menus.mobile.textColor}">Mobile menu</span></div>`;
    }

    // sidebars — respect display mode, collapsible, slide-out
    function sidebarHtml(side) {
      const s = c.sidebars[side];
      const bg = UWM.resolveBackground(s.background);
      const showLabel = s.display !== 'icons';
      const showIcon = s.display !== 'full';
      const collapsed = s.collapsible && device !== 'desktop';
      const slideOut = s.slideOut && device !== 'desktop';
      const secs = Array.from({ length: Math.min(s.sections, 6) }, (_, i) => {
        const icon = showIcon ? `<span class="pv-ico">◆</span>` : '';
        const lbl = showLabel ? `<span class="pv-slabel">${'Item ' + (i + 1)}</span>` : '';
        return `<div class="pv-side-sec ${collapsed ? 'pv-collapsed' : ''}">${icon}${lbl}</div>`;
      }).join('');
      const width = collapsed ? Math.min(s.width, 56) : s.width;
      const style = `width:${width}px;background:${bg}${slideOut ? ';position:absolute;top:0;' + (side === 'left' ? 'left:-' + width + 'px;' : 'right:-' + width + 'px;') : ''}`;
      const hint = slideOut ? `<div class="pv-slide-hint">‹ slide out ›</div>` : '';
      return `<aside class="pv-sidebar pv-sidebar-${side} ${slideOut ? 'pv-slideout' : ''}" style="${style}">${secs || '<div class="pv-side-sec">Empty</div>'}${hint}</aside>`;
    }

    // main content grid
    const colWidth = `${100 / cols}%`;
    let gridCells = '';
    const cellCount = cols <= 6 ? 6 : 12;
    for (let i = 0; i < cellCount; i++) {
      gridCells += `<div class="pv-cell" style="background:${UWM.resolveBackground(c.backgrounds.card)}"></div>`;
    }

    const mainBg = UWM.resolveBackground(c.backgrounds.main);
    const contentBg = UWM.resolveBackground(c.backgrounds.content);
    const maxW = ml.mainContentWidth === 'full' ? 'none' : (ml.mainContentWidth === 'wide' ? ml.maxContentWidth * 1.25 + 'px' : ml.maxContentWidth + 'px');

    let mainInner = '';
    const variant = layout.structure;
    const cardBg = UWM.resolveBackground(c.backgrounds.card);
    const secBg = UWM.resolveBackground(c.backgrounds.section);
    if (variant === 'wideContent') {
      mainInner = `<div class="pv-hero" style="background:${secBg}">Full-width hero band</div>` +
        `<div class="pv-grid" style="grid-template-columns:${ratioGrid};gap:${ml.columnGap}px">${gridCells}</div>`;
    } else if (variant === 'dashboard') {
      mainInner = `<div class="pv-stats">3 stat cards</div>` +
        `<div class="pv-grid" style="grid-template-columns:${ratioGrid};gap:${ml.columnGap}px">${gridCells}</div>`;
    } else if (variant === 'magazine') {
      mainInner = `<div class="pv-magazine"><div class="pv-mag-main" style="background:${secBg}">Featured article</div><div class="pv-mag-side">${gridCells.slice(0, 4)}</div></div>`;
    } else if (variant === 'minimal') {
      mainInner = `<div class="pv-minimal">${gridCells.slice(0, Math.min(cols, 3))}</div>`;
    } else {
      // classic, leftSidebar, rightSidebar, dualSidebar — standard content grid
      mainInner = `<div class="pv-grid" style="grid-template-columns:${ratioGrid};gap:${ml.columnGap}px">${gridCells}</div>`;
    }

    const main = `<main class="pv-main" style="background:${contentBg}">
      <div class="pv-main-inner" style="max-width:${maxW}">${mainInner}</div>
    </main>`;

    // secondary menu
    let secMenu = '';
    if (c.menus.secondary.enabled) {
      secMenu = `<div class="pv-secmenu" style="height:${c.menus.secondary.height}px;background:${UWM.resolveBackground(c.menus.secondary.bgColor)};color:${c.menus.secondary.textColor}">Secondary menu · ${c.menus.secondary.items} items</div>`;
    }

    // footer
    let footerHtml = '';
    if (c.footer.enabled) {
      const fcols = Math.max(1, Math.min(8, c.footer.columns));
      const fcells = Array.from({ length: fcols }, () => `<div class="pv-foot-col">Column</div>`).join('');
      footerHtml = `<footer class="pv-footer" style="height:${c.footer.height}px;background:${UWM.resolveBackground(c.footer.background)};color:${c.footer.textColor}">
        <div class="pv-foot-grid" style="grid-template-columns:repeat(${fcols},1fr)">${fcells}</div>
        ${c.footer.copyright ? `<div class="pv-foot-copy">© Copyright · ${c.footer.sections} sections · social: ${c.footer.socialLinks ? 'on' : 'off'}</div>` : ''}
      </footer>`;
    }

    const layoutCols = showLeft && showRight ? 'flex' : 'flex';
    container.innerHTML = `<div class="pv-stage" style="--vars;${vars};width:${DEVICE_WIDTH[device]}" data-device="${device}">
      <div class="pv-frame" style="background:${mainBg}">
        ${mobileBar}
        ${headerHtml}
        ${secMenu}
        <div class="pv-body" style="display:flex;gap:${ml.containerSpacing}px;padding:${ml.externalSpacing}px">
          ${showLeft ? sidebarHtml('left') : ''}
          <div class="pv-content-wrap" style="flex:1;display:flex;flex-direction:column;gap:${ml.internalSpacing}px">${main}</div>
          ${showRight ? sidebarHtml('right') : ''}
        </div>
        ${footerHtml}
      </div>
    </div>
    <div class="pv-note">Schematic preview of the proposed layout — not a live render of the GitHub project.</div>`;
  }

  function setDevice(d) {
    device = d;
    render(document.getElementById('previewStage'));
  }

  UWM.preview = { render, setDevice };
})(window);
